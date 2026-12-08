defmodule InkwellWeb.SearchController do
  use InkwellWeb, :controller

  alias Inkwell.Federation.{Http, RemoteActor}

  require Logger

  # GET /api/search?q=...&type=entries|users&page=1
  # Delegates to Meilisearch via HTTP. Falls back to a simple Postgres ILIKE
  # query if Meilisearch isn't available (great for early dev).
  # Series are few and only searched by title, so they skip Meilisearch.
  def search(conn, %{"q" => q, "type" => "series"}) do
    exclude =
      case conn.assigns[:current_user] do
        nil -> []
        viewer -> Inkwell.Social.get_blocked_user_ids(viewer.id)
      end

    results =
      q
      |> Inkwell.Journals.search_series(exclude_user_ids: exclude)
      |> Enum.map(fn {series, user, count} ->
        %{
          id: series.id,
          title: series.title,
          slug: series.slug,
          description: series.description,
          status: series.status,
          entry_count: count,
          author: %{
            username: user.username,
            display_name: user.display_name,
            avatar_url: Inkwell.Avatars.avatar_url(user)
          }
        }
      end)

    json(conn, %{data: results, query: q, type: "series", page: 1})
  end

  # Tags come straight from Postgres too: `#series-short-poems` should find the
  # tag whatever the search engine is doing.
  def search(conn, %{"q" => q, "type" => "tags"}) do
    exclude =
      case conn.assigns[:current_user] do
        nil -> []
        viewer -> Inkwell.Social.get_blocked_user_ids(viewer.id)
      end

    json(conn, %{data: Inkwell.Journals.search_tags(q, exclude_user_ids: exclude), query: q, type: "tags", page: 1})
  end

  def search(conn, %{"q" => q} = params) do
    type = Map.get(params, "type", "entries")
    page = parse_int(params["page"], 1)

    results =
      case search_meilisearch(q, type, page) do
        {:ok, hits} -> hits
        {:error, _} -> fallback_search(q, type, page, conn.assigns[:current_user])
      end

    json(conn, %{data: results, query: q, type: type, page: page})
  end

  def search(conn, _params) do
    conn |> put_status(:bad_request) |> json(%{error: "q (query) is required"})
  end

  # GET /api/search/fediverse?q=@user@domain or user@domain
  # Performs WebFinger lookup and returns the remote actor profile
  def fediverse(conn, %{"q" => q}) do
    handle = q |> String.trim() |> String.trim_leading("@")

    case parse_fediverse_handle(handle) do
      {:ok, username, domain} ->
        case webfinger_lookup(username, domain) do
          {:ok, actor_uri} ->
            case RemoteActor.fetch(actor_uri) do
              {:ok, actor} ->
                # Check relationship status if user is authenticated
                relationship_status =
                  case conn.assigns[:current_user] do
                    nil -> nil
                    user ->
                      import Ecto.Query
                      Inkwell.Social.Relationship
                      |> where([r], r.follower_id == ^user.id and r.remote_actor_id == ^actor.id)
                      |> select([r], r.status)
                      |> Inkwell.Repo.one()
                  end

                json(conn, %{
                  data: %{
                    username: actor.username,
                    domain: actor.domain,
                    display_name: actor.display_name,
                    avatar_url: actor.avatar_url,
                    ap_id: actor.ap_id,
                    profile_url: get_profile_url(actor),
                    id: actor.id,
                    relationship_status: relationship_status
                  }
                })

              {:error, _reason} ->
                conn |> put_status(:not_found) |> json(%{error: "Could not fetch actor profile"})
            end

          {:error, :connection_failed, detail} ->
            conn |> put_status(:service_unavailable) |> json(%{error: detail})

          {:error, _reason} ->
            conn |> put_status(:not_found) |> json(%{error: "User not found on #{domain}"})
        end

      :error ->
        conn
        |> put_status(:bad_request)
        |> json(%{error: "Invalid handle. Use format: user@domain.com"})
    end
  end

  def fediverse(conn, _params) do
    conn |> put_status(:bad_request) |> json(%{error: "q (query) is required"})
  end

  # POST /api/search/fediverse/follow
  # Follow a remote actor by their remote_actor ID
  def fediverse_follow(conn, %{"remote_actor_id" => remote_actor_id}) do
    user = conn.assigns.current_user

    case RemoteActor.get(remote_actor_id) do
      nil ->
        conn |> put_status(:not_found) |> json(%{error: "Remote actor not found"})

      remote_actor ->
        # Check for existing relationship
        import Ecto.Query
        existing =
          Inkwell.Social.Relationship
          |> where([r], r.follower_id == ^user.id and r.remote_actor_id == ^remote_actor.id)
          |> Inkwell.Repo.one()

        if existing do
          json(conn, %{data: %{status: existing.status, already_following: true}})
        else
          # Create the follow relationship and send Follow activity
          case create_remote_follow(user, remote_actor) do
            {:ok, relationship} ->
              json(conn, %{data: %{status: relationship.status, already_following: false}})

            {:error, reason} ->
              Logger.error("Failed to follow remote actor: #{inspect(reason)}")
              conn |> put_status(:unprocessable_entity) |> json(%{error: "Failed to send follow request"})
          end
        end
    end
  end

  def fediverse_follow(conn, _params) do
    conn |> put_status(:bad_request) |> json(%{error: "remote_actor_id is required"})
  end

  # POST /api/fediverse/follow
  # Follow a remote actor by their AP ID (for follow-back from notifications/pen pals)
  def fediverse_follow_by_ap_id(conn, %{"ap_id" => ap_id}) when is_binary(ap_id) do
    user = conn.assigns.current_user

    case RemoteActor.get_by_ap_id(ap_id) do
      nil ->
        # Actor not in our cache — try fetching them
        case RemoteActor.fetch(ap_id) do
          {:ok, remote_actor} ->
            do_follow_remote(conn, user, remote_actor)

          {:error, _} ->
            conn |> put_status(:not_found) |> json(%{error: "Could not find remote actor"})
        end

      remote_actor ->
        do_follow_remote(conn, user, remote_actor)
    end
  end

  def fediverse_follow_by_ap_id(conn, _params) do
    conn |> put_status(:bad_request) |> json(%{error: "ap_id is required"})
  end

  defp do_follow_remote(conn, user, remote_actor) do
    import Ecto.Query

    existing =
      Inkwell.Social.Relationship
      |> where([r], r.follower_id == ^user.id and r.remote_actor_id == ^remote_actor.id)
      |> Inkwell.Repo.one()

    if existing do
      json(conn, %{data: %{status: existing.status, already_following: true}})
    else
      case create_remote_follow(user, remote_actor) do
        {:ok, relationship} ->
          json(conn, %{data: %{status: relationship.status, already_following: false}})

        {:error, reason} ->
          Logger.error("Failed to follow remote actor: #{inspect(reason)}")
          conn |> put_status(:unprocessable_entity) |> json(%{error: "Failed to send follow request"})
      end
    end
  end

  # ── Fediverse helpers ──────────────────────────────────────────────────

  defp parse_fediverse_handle(handle) do
    case String.split(handle, "@") do
      [username, domain] when username != "" and domain != "" ->
        {:ok, username, domain}
      _ ->
        :error
    end
  end

  defp webfinger_lookup(username, domain) do
    resource = "acct:#{username}@#{domain}"
    url = "https://#{domain}/.well-known/webfinger?resource=#{URI.encode_www_form(resource)}"
    headers = [{~c"accept", ~c"application/jrd+json, application/json"}]

    case Http.get(url, headers) do
      {:ok, {200, body}} ->
        case Jason.decode(body) do
          {:ok, %{"links" => links}} ->
            # Find the ActivityPub actor link (self rel with AP content type)
            actor_link =
              Enum.find(links, fn link ->
                link["rel"] == "self" &&
                  link["type"] in [
                    "application/activity+json",
                    "application/ld+json; profile=\"https://www.w3.org/ns/activitystreams\""
                  ]
              end)

            case actor_link do
              %{"href" => href} -> {:ok, href}
              _ ->
                Logger.warning("WebFinger for #{username}@#{domain} returned no AP actor link")
                {:error, :no_actor_link}
            end

          _ ->
            Logger.warning("WebFinger for #{username}@#{domain} returned invalid JSON")
            {:error, :invalid_webfinger}
        end

      {:ok, {404, _}} ->
        {:error, {:http_error, 404}}

      {:ok, {status, _}} ->
        Logger.warning("WebFinger lookup for #{username}@#{domain}: HTTP #{status}")
        {:error, {:http_error, status}}

      {:error, reason} ->
        Logger.warning("WebFinger lookup for #{username}@#{domain} connection failed: #{inspect(reason)}")
        detail = classify_connection_error(reason, domain)
        {:error, :connection_failed, detail}
    end
  end

  defp classify_connection_error(reason, domain) do
    case reason do
      {:failed_connect, [{:to_address, _, _}, {_, _, :timeout}]} ->
        "Connection to #{domain} timed out — the server may be slow or unreachable"

      {:failed_connect, [{:to_address, _, _}, {_, _, :nxdomain}]} ->
        "Could not find server #{domain} — check the domain name"

      {:failed_connect, [{:to_address, _, _}, {_, _, :econnrefused}]} ->
        "#{domain} refused the connection — the server may be down"

      {:failed_connect, _details} ->
        "Could not connect to #{domain} — the server may be down or unreachable"

      :timeout ->
        "Request to #{domain} timed out"

      _ ->
        "Could not reach #{domain} — the server may be down or unreachable"
    end
  end

  defp get_profile_url(actor) do
    # Try to extract profile URL from raw_data, fall back to ap_id
    case actor.raw_data do
      %{"url" => url} when is_binary(url) -> url
      _ -> actor.ap_id
    end
  end

  defp create_remote_follow(user, remote_actor) do
    alias Inkwell.Social.Relationship
    alias Inkwell.Federation.ActivityBuilder
    alias Inkwell.Repo

    # Create relationship record (no following_id — remote_actor_id serves that role)
    attrs = %{
      follower_id: user.id,
      remote_actor_id: remote_actor.id,
      status: :pending
    }

    case %Relationship{} |> Relationship.changeset(attrs) |> Repo.insert() do
      {:ok, relationship} ->
        # Send Follow activity to remote actor's inbox (deterministic ID via ActivityBuilder)
        follow_activity = ActivityBuilder.build_follow(remote_actor.ap_id, user)

        # Deliver asynchronously via Oban
        %{activity: follow_activity, inbox_url: remote_actor.inbox, user_id: user.id}
        |> Inkwell.Federation.Workers.DeliverActivityWorker.new()
        |> Oban.insert()

        {:ok, relationship}

      {:error, changeset} ->
        {:error, changeset}
    end
  end

  # ── Meilisearch ──────────────────────────────────────────────────────────

  defp search_meilisearch(q, type, page) do
    if not Inkwell.Search.configured?() do
      {:error, :not_configured}
    else
      index = if type == "users", do: "users", else: "entries"

      opts = [
        limit: 20,
        offset: (page - 1) * 20,
        highlight: if(type == "entries", do: ["title", "body_text"], else: ["username", "display_name"]),
        crop: if(type == "entries", do: ["body_text"], else: nil),
        crop_length: 200
      ]

      # For entries, only show public content. Writers are searchable however
      # long ago they last signed in: someone looking for a friend by name should
      # find them (suspended accounts aren't in the users index at all).
      opts =
        if type == "entries",
          do: Keyword.put(opts, :filter, "privacy = public"),
          else: opts

      Inkwell.Search.search(index, q, opts)
    end
  end

  # ── Postgres fallback ────────────────────────────────────────────────────

  defp fallback_search(q, "users", _page, _viewer) do
    import Ecto.Query

    pattern = "%#{q}%"

    Inkwell.Accounts.User
    |> where([u], ilike(u.username, ^pattern) or ilike(u.display_name, ^pattern))
    |> where([u], is_nil(u.blocked_at))
    # Spam-limited accounts and new ones posting outside links without talking
    # to anyone, as on the homepage. Until 2026-10-29 search was the one place
    # they still showed up, and members welcomed ad accounts found through it.
    |> where([u], u.id not in subquery(Inkwell.Journals.showcase_excluded_user_ids()))
    |> limit(20)
    |> Inkwell.Repo.all()
    |> Enum.map(fn u ->
      %{id: u.id, username: u.username, display_name: u.display_name,
        avatar_url: Inkwell.Avatars.avatar_url(u), bio: u.bio}
    end)
  end

  # Also matches tags, and a leading "#" is ignored, so searching
  # "#series-short-poems" finds the entries tagged with it.
  defp fallback_search(q, _type, _page, viewer) do
    import Ecto.Query

    term = q |> String.trim() |> String.trim_leading("#") |> String.replace(~r/([\\%_])/, "\\\\\\1")
    pattern = "%#{term}%"

    Inkwell.Journals.Entry
    |> where([e], e.privacy == :public and e.status == :published)
    |> where([e], e.user_id not in subquery(Inkwell.Journals.showcase_excluded_user_ids()))
    |> where(
      [e],
      ilike(e.title, ^pattern) or ilike(e.body_html, ^pattern) or
        fragment("EXISTS (SELECT 1 FROM unnest(?) t WHERE t ILIKE ?)", e.tags, ^pattern)
    )
    |> order_by(desc: :published_at)
    |> limit(20)
    |> preload(:user)
    |> Inkwell.Repo.all()
    |> Enum.filter(fn e -> e.user != nil end)
    |> Enum.map(fn e ->
      %{
        id: e.id,
        title: Inkwell.Journals.mask_quote(e, viewer).title,
        slug: e.slug,
        user_id: e.user_id,
        published_at: e.published_at,
        excerpt: e.excerpt,
        category: e.category,
        tags: e.tags,
        ink_count: e.ink_count,
        cover_image_id: e.cover_image_id,
        author: %{
          username: e.user.username,
          display_name: e.user.display_name,
          avatar_url: Inkwell.Avatars.avatar_url(e.user),
          avatar_frame: e.user.avatar_frame,
          avatar_animation: e.user.avatar_animation,
          subscription_tier: Inkwell.SelfHosted.effective_tier(e.user),
          ink_donor_status: e.user.ink_donor_status
        }
      }
    end)
  end

  defp parse_int(nil, default), do: default
  defp parse_int(val, default) when is_binary(val) do
    case Integer.parse(val) do
      {n, _} -> max(n, 1)
      :error -> default
    end
  end
  defp parse_int(val, _) when is_integer(val), do: val
end
