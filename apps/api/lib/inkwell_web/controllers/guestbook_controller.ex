defmodule InkwellWeb.GuestbookController do
  use InkwellWeb, :controller

  alias Inkwell.{Guestbook, Accounts, Social}

  # GET /api/users/:username/guestbook — list entries (public)
  def index(conn, %{"username" => username} = params) do
    case Accounts.get_user_by_username(username) do
      nil ->
        conn |> put_status(:not_found) |> json(%{error: "User not found"})

      user ->
        viewer = conn.assigns[:current_user]
        limit = params |> int_param("limit", 20) |> max(1) |> min(50)
        offset = params |> int_param("offset", 0) |> max(0)
        entries = Guestbook.list_entries(user.id, limit: limit, offset: offset)
        count = Guestbook.count_entries(user.id)

        # Post-filter guestbook entries from blocked users
        blocked_ids = if viewer, do: Social.get_blocked_user_ids(viewer.id), else: []
        entries = if blocked_ids != [], do: Enum.reject(entries, fn e -> e.author_id in blocked_ids end), else: entries
        entries = Inkwell.Federation.RemoteAuthors.with_current_avatars(entries, refresh: not InkwellWeb.Helpers.Crawler.visit?(conn))

        json(conn, %{
          data: Enum.map(entries, &render_entry/1),
          meta: %{total: count}
        })
    end
  end

  # POST /api/users/:username/guestbook — sign guestbook (authenticated)
  def create(conn, %{"username" => username, "body" => body}) do
    current_user = conn.assigns.current_user

    case Accounts.get_user_by_username(username) do
      nil ->
        conn |> put_status(:not_found) |> json(%{error: "User not found"})

      profile_user ->
        if Social.is_blocked_between?(current_user.id, profile_user.id) do
          conn |> put_status(:forbidden) |> json(%{error: "Cannot sign this guestbook"})
        else
          stationery = conn.params["stationery"]

          case Guestbook.create_entry(%{
            "body" => body,
            "profile_user_id" => profile_user.id,
            "author_id" => current_user.id,
            # Unknown papers fall back to cream rather than refusing the signature.
            "stationery" => if(stationery in Inkwell.Guestbook.GuestbookEntry.stationery_options(), do: stationery)
          }) do
            {:ok, entry} ->
              entry = Inkwell.Repo.preload(entry, :author)

              # Tell the owner someone signed. Until 2026-09-24 only fediverse
              # signatures did, so members never knew their guestbook was used.
              if profile_user.id != current_user.id do
                Accounts.create_notification(%{
                  user_id: profile_user.id,
                  actor_id: current_user.id,
                  type: :guestbook,
                  data: %{profile_username: profile_user.username, excerpt: String.slice(entry.body, 0, 140)}
                })
              end

              conn |> put_status(:created) |> json(%{data: render_entry(entry)})

            {:error, changeset} ->
              errors = Ecto.Changeset.traverse_errors(changeset, fn {msg, _opts} -> msg end)
              conn |> put_status(:unprocessable_entity) |> json(%{errors: errors})
          end
        end
    end
  end

  def create(conn, _params) do
    conn |> put_status(:unprocessable_entity) |> json(%{error: "Missing body parameter"})
  end

  # DELETE /api/guestbook/:id — delete entry (author or profile owner)
  def delete(conn, %{"id" => id}) do
    current_user = conn.assigns.current_user

    case Guestbook.delete_entry(id, current_user.id) do
      {:ok, entry} ->
        # The owner took down a fediverse signature: tell the signer's server
        # (FEP-400e Remove).
        if entry.profile_user_id == current_user.id,
          do: Guestbook.Federation.send_remove(current_user, entry)

        json(conn, %{ok: true})

      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "Entry not found"})

      {:error, :forbidden} ->
        conn |> put_status(:forbidden) |> json(%{error: "Not authorized to delete this entry"})

      {:error, _} ->
        conn |> put_status(:internal_server_error) |> json(%{error: "Failed to delete entry"})
    end
  end

  defp int_param(params, key, default) do
    case Integer.parse(to_string(Map.get(params, key, default))) do
      {n, _} -> n
      :error -> default
    end
  end

  defp render_entry(entry) do
    base = %{
      id: entry.id,
      body: entry.body,
      stationery: entry.stationery || "cream",
      created_at: entry.inserted_at,
      author: if(entry.author, do: %{
        id: entry.author.id,
        username: entry.author.username,
        display_name: entry.author.display_name,
        # A link, never the stored data URI (see Inkwell.Avatars).
        avatar_url: Inkwell.Avatars.avatar_url(entry.author)
      }, else: nil),
      remote_author: entry.remote_author
    }

    base
  end
end
