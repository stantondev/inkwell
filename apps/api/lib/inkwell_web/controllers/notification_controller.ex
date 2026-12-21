defmodule InkwellWeb.NotificationController do
  use InkwellWeb, :controller

  alias Inkwell.{Accounts, Journals, Repo}

  # GET /api/notifications
  def index(conn, params) do
    user = conn.assigns.current_user
    page = parse_int(params["page"], 1) |> max(1)
    unread_only = params["unread"] in ["1", "true"]
    per_page = 20

    # One extra row tells the page whether there is anything older to load.
    fetched =
      Accounts.list_notifications(user.id,
        page: page,
        per_page: per_page,
        peek: true,
        unread_only: unread_only
      )

    has_more = length(fetched) > per_page
    notifications = Enum.take(fetched, per_page)

    # Batch load entries referenced by notifications (for stamp, comment, like)
    entry_ids =
      notifications
      |> Enum.filter(fn n -> n.target_type == "entry" && n.target_id != nil end)
      |> Enum.map(& &1.target_id)
      |> Enum.uniq()

    entries_map =
      entry_ids
      |> Journals.get_entries_by_ids()
      |> Map.new(fn entry -> {entry.id, Journals.mask_quote(entry, user)} end)

    # Batch check if user is already following back fediverse followers
    follow_back_set = build_follow_back_set(user.id, notifications)

    # Batch check which follow_request notifications have already been accepted
    follow_states = build_follow_request_states(user.id, notifications)

    json(conn, %{
      data: Enum.map(notifications, fn n -> render_notification(n, entries_map, follow_back_set, follow_states) end),
      meta: %{page: page, has_more: has_more}
    })
  end

  # POST /api/notifications/read
  # Body: { "ids": ["uuid1", "uuid2"] } or {} to mark all
  def mark_read(conn, params) do
    user = conn.assigns.current_user

    # No "ids" means "mark everything". This used to resolve to the 200 newest
    # notifications and mark those, so anything older stayed unread and kept the
    # badge lit with no way to clear it.
    case Map.get(params, "ids") do
      ids when is_list(ids) and ids != [] ->
        Accounts.mark_notifications_read(user.id, ids)

      _ ->
        Accounts.mark_all_notifications_read(user.id)
    end

    json(conn, %{ok: true})
  end

  # DELETE /api/notifications/:id
  # Takes one notification off the member's list for good.
  def delete(conn, %{"id" => id}) do
    case Accounts.delete_notification(conn.assigns.current_user.id, id) do
      :ok -> json(conn, %{ok: true})
      :not_found -> conn |> put_status(:not_found) |> json(%{error: "Notification not found"})
    end
  end

  # POST /api/notifications/:id/reply
  # For a fediverse mention: saves the post it's about on Inkwell (if it isn't
  # already) and returns its id, so the member can answer it with a footnote.
  def reply_target(conn, %{"id" => id}) do
    case Inkwell.Federation.MentionPosts.for_notification(conn.assigns.current_user, id) do
      {:ok, entry} ->
        json(conn, %{data: %{remote_entry_id: entry.id}})

      {:error, :not_found} ->
        conn |> put_status(:not_found) |> json(%{error: "Notification not found"})

      {:error, :not_public} ->
        conn
        |> put_status(:unprocessable_entity)
        |> json(%{error: "This was sent privately, so it can only be answered on their server.", code: "not_public"})

      {:error, :blocked} ->
        conn |> put_status(:forbidden) |> json(%{error: "You've blocked this account or its server.", code: "blocked"})

      {:error, :unavailable} ->
        conn
        |> put_status(:bad_gateway)
        |> json(%{error: "Their server didn't give us the post. It may have been deleted, or the server is down.", code: "unavailable"})
    end
  end

  # Build a MapSet of remote_actor ap_ids that the user is already following back
  defp build_follow_back_set(user_id, notifications) do
    import Ecto.Query

    remote_actor_ap_ids =
      notifications
      |> Enum.filter(fn n -> n.type == :fediverse_follow end)
      |> Enum.map(fn n -> get_in(n.data, ["remote_actor", "ap_id"]) end)
      |> Enum.reject(&is_nil/1)
      |> Enum.uniq()

    if remote_actor_ap_ids == [] do
      MapSet.new()
    else
      # Find remote_actor IDs by ap_id
      actor_rows =
        Inkwell.Federation.RemoteActorSchema
        |> where([a], a.ap_id in ^remote_actor_ap_ids)
        |> select([a], {a.id, a.ap_id})
        |> Repo.all()

      actor_id_to_ap_id = Map.new(actor_rows, fn {id, ap_id} -> {id, ap_id} end)
      actor_ids = Enum.map(actor_rows, fn {id, _} -> id end)

      # Check which ones the user has an outbound relationship to
      following_actor_ids =
        Inkwell.Social.Relationship
        |> where([r], r.follower_id == ^user_id and r.remote_actor_id in ^actor_ids)
        |> where([r], r.status in [:pending, :accepted])
        |> select([r], r.remote_actor_id)
        |> Repo.all()

      following_actor_ids
      |> Enum.map(fn id -> Map.get(actor_id_to_ap_id, id) end)
      |> Enum.reject(&is_nil/1)
      |> MapSet.new()
    end
  end

  # Map of actor_id => status (:pending | :accepted) for the follow requests
  # behind follow_request notifications. A request that was declined or
  # withdrawn has no row, so it is absent: no Accept/Decline buttons.
  defp build_follow_request_states(user_id, notifications) do
    import Ecto.Query

    follow_request_actor_ids =
      notifications
      |> Enum.filter(fn n -> n.type == :follow_request && n.actor_id != nil end)
      |> Enum.map(& &1.actor_id)
      |> Enum.uniq()

    if follow_request_actor_ids == [] do
      %{}
    else
      Inkwell.Social.Relationship
      |> where([r], r.follower_id in ^follow_request_actor_ids and r.following_id == ^user_id)
      |> where([r], r.status in [:pending, :accepted])
      |> select([r], {r.follower_id, r.status})
      |> Repo.all()
      |> Map.new()
    end
  end

  defp render_notification(n, entries_map, follow_back_set, follow_states) do
    # For federated notifications, remote actor info lives in the `data` field
    remote_actor =
      case n.data do
        %{"remote_actor" => ra} when is_map(ra) ->
          ap_id = ra["ap_id"]
          %{
            id: ra["id"],
            username: ra["username"],
            domain: ra["domain"],
            # Fediverse follows since 2026-11-12 record whether it's a bot account
            bot: ra["bot"] == true,
            display_name: ra["display_name"],
            avatar_url: ra["avatar_url"],
            profile_url: ra["profile_url"],
            ap_id: ap_id,
            # "bluesky" for replies that came back from a Bluesky share
            source: ra["source"],
            is_following_back: MapSet.member?(follow_back_set, ap_id)
          }
        _ -> nil
      end

    # Include entry info when the notification targets an entry
    entry =
      if n.target_type == "entry" && n.target_id do
        case Map.get(entries_map, n.target_id) do
          nil -> nil
          e ->
            %{
              slug: e.slug,
              title: e.title,
              kind: e.kind || "entry",
              excerpt: if(e.kind == "sticky", do: e.excerpt),
              user: %{username: e.user.username}
            }
        end
      else
        nil
      end

    # For follow_request notifications: still waiting for an answer, or accepted?
    follow_state =
      if n.type == :follow_request && n.actor_id != nil, do: Map.get(follow_states, n.actor_id)

    follow_accepted = follow_state == :accepted
    follow_pending = follow_state == :pending

    %{
      id: n.id,
      type: n.type,
      actor_id: n.actor_id,
      actor: render_actor(n.actor),
      remote_actor: remote_actor,
      target_type: n.target_type,
      target_id: n.target_id,
      read: n.read,
      data: render_data(n.data),
      entry: entry,
      follow_accepted: follow_accepted,
      follow_pending: follow_pending,
      inserted_at: n.inserted_at
    }
  end

  defp render_actor(nil), do: nil
  defp render_actor(actor) do
    %{
      username: actor.username,
      display_name: actor.display_name,
      avatar_url: Inkwell.Avatars.avatar_url(actor)
    }
  end

  defp render_data(nil), do: %{}
  defp render_data(data) when is_map(data), do: data
  defp render_data(_), do: %{}

  defp parse_int(nil, default), do: default
  defp parse_int(val, default) when is_binary(val) do
    case Integer.parse(val) do
      {n, _} -> max(n, 1)
      :error -> default
    end
  end
  defp parse_int(val, _) when is_integer(val), do: val
end
