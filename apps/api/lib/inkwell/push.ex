defmodule Inkwell.Push do
  @moduledoc """
  Context for web push notification subscriptions and delivery.
  """

  import Ecto.Query
  alias Inkwell.Repo
  alias Inkwell.Push.PushSubscription
  alias Inkwell.Push.{Device, Fcm}

  @pushable_types ~w(
    comment reply mention stamp ink reprint follow_request follow_accepted
    fediverse_follow fediverse_mention letter circle_response circle_mention
    circle_prompt circle_prompt_response circle_owner
    feedback_mention feedback_status_change feedback_comment poll_mention writer_plan_subscribe guestbook margin_note sticker_gift first_entry pen_pal_match year_page
  )a

  @doc "Returns true if VAPID keys are configured."
  def configured? do
    config = Application.get_env(:inkwell, :vapid)
    is_list(config) and Keyword.has_key?(config, :public_key)
  end

  @doc "Returns the VAPID public key, or nil."
  def vapid_public_key do
    case Application.get_env(:inkwell, :vapid) do
      config when is_list(config) -> Keyword.get(config, :public_key)
      _ -> nil
    end
  end

  @doc "Upsert a push subscription for a user."
  def subscribe(user_id, attrs) do
    attrs = Map.put(attrs, "user_id", user_id)

    %PushSubscription{}
    |> PushSubscription.changeset(attrs)
    |> Repo.insert(
      on_conflict: {:replace, [:p256dh, :auth, :user_agent, :updated_at]},
      conflict_target: :endpoint,
      returning: true
    )
  end

  @doc "Remove a subscription by user_id + endpoint."
  def unsubscribe(user_id, endpoint) do
    PushSubscription
    |> where([s], s.user_id == ^user_id and s.endpoint == ^endpoint)
    |> Repo.delete_all()

    :ok
  end

  @doc "Delete a subscription by endpoint (for 410 Gone cleanup)."
  def delete_by_endpoint(endpoint) do
    PushSubscription
    |> where([s], s.endpoint == ^endpoint)
    |> Repo.delete_all()

    :ok
  end

  @doc "List all subscriptions for a user."
  def list_subscriptions(user_id) do
    PushSubscription
    |> where([s], s.user_id == ^user_id)
    |> Repo.all()
  end

  @doc "Returns true if the notification type should trigger a push."
  def pushable_type?(type) when is_atom(type), do: type in @pushable_types
  def pushable_type?(type) when is_binary(type), do: String.to_existing_atom(type) in @pushable_types

  @doc """
  Fan-out: enqueue one Oban push job per subscription for a user.
  """
  def deliver(user_id, payload) when is_map(payload) do
    subscriptions = list_subscriptions(user_id)

    Enum.each(subscriptions, fn sub ->
      %{subscription_id: sub.id, payload: payload}
      |> Inkwell.Workers.WebPushWorker.new()
      |> Oban.insert()
    end)

    :ok
  end

  # --- The Inkwell app (Firebase Cloud Messaging) ---------------------------

  @doc """
  Remember a phone running the Inkwell app for this person. `auth_token_id`
  is the sign-in session that registered it: signing out deletes that token,
  and with it this row, so a shared phone stops getting someone's
  notifications. A token seen before moves to whoever registers it now.
  """
  def register_device(user_id, auth_token_id, attrs) do
    attrs =
      attrs
      |> Map.take(["token", "platform", "app_version"])
      |> Map.merge(%{"user_id" => user_id, "auth_token_id" => auth_token_id})

    %Device{}
    |> Device.changeset(attrs)
    |> Repo.insert(
      on_conflict: {:replace, [:user_id, :auth_token_id, :platform, :app_version, :updated_at]},
      conflict_target: :token,
      returning: true
    )
  end

  def unregister_device(user_id, token) do
    Device
    |> where([d], d.user_id == ^user_id and d.token == ^token)
    |> Repo.delete_all()

    :ok
  end

  def list_devices(user_id), do: Repo.all(from d in Device, where: d.user_id == ^user_id)

  @doc "One Oban job per phone, like deliver/2 for browsers."
  def deliver_to_devices(user_id, payload) when is_map(payload) do
    devices = user_id |> list_devices() |> Enum.filter(&sender_configured?/1)

    # iPhones show the number on the app's icon only if the push carries it
    # (the app can set it itself only while it's open), so count once here.
    ios_payload =
      if Enum.any?(devices, &(&1.platform == "ios")),
        do: Map.put(payload, :app_badge, app_badge(user_id)),
        else: payload

    Enum.each(devices, fn device ->
      %{device_id: device.id, payload: if(device.platform == "ios", do: ios_payload, else: payload)}
      |> Inkwell.Workers.FcmPushWorker.new()
      |> Oban.insert()
    end)

    :ok
  end

  @doc """
  The number for the app's icon: unread notifications plus conversations
  with unread letters (muted ones left out), the same total the app shows
  while open. nil when the member hides notification badges.
  """
  def app_badge(user_id) do
    case Repo.get(Inkwell.Accounts.User, user_id) do
      %{settings: %{"hide_notification_badges" => true}} ->
        nil

      nil ->
        nil

      _user ->
        Inkwell.Accounts.count_unread_notifications(user_id) +
          Inkwell.Letters.count_unread_letters(user_id)
    end
  rescue
    _ -> nil
  end

  @doc "True when either kind of push (browsers or the app) can be sent."
  def any_configured?, do: configured?() or Fcm.configured?() or Inkwell.Push.Apns.configured?()

  defp sender_configured?(%Device{platform: "ios"}), do: Inkwell.Push.Apns.configured?()
  defp sender_configured?(_), do: Fcm.configured?()

  @doc """
  The FCM message for a push payload (build_payload/2, JSON-decoded keys
  once it has been through an Oban job). Android shows it in the
  "Notifications" channel the app creates; `url` (a path) tells the app
  which page to open when it's tapped.
  """
  def fcm_message(payload) do
    get = fn key -> payload[key] || payload[to_string(key)] end
    data = get.(:data) || %{}
    url = data[:url] || data["url"] || "/notifications"

    %{
      notification: %{title: get.(:title) || "Inkwell", body: get.(:body) || ""},
      data: %{url: to_string(url)},
      android: %{
        priority: "high",
        notification: %{channel_id: "default", tag: to_string(get.(:tag) || "inkwell")}
      }
    }
  end

  @doc "Build the push notification JSON payload from a notification + actor name."
  def build_payload(notification, actor_name) do
    type = to_string(notification.type)
    {title, body} = build_text(type, actor_name, notification)
    url = build_url(type, notification)

    %{
      title: title,
      body: body,
      icon: "/favicon.svg",
      badge: "/favicon.svg",
      tag: "inkwell-#{type}-#{notification.id}",
      data: %{url: url}
    }
  end

  @doc "Delete subscriptions not updated in 90 days."
  def cleanup_stale_subscriptions do
    cutoff = DateTime.utc_now() |> DateTime.add(-90, :day)

    Device
    |> where([d], d.updated_at < ^cutoff)
    |> Repo.delete_all()

    PushSubscription
    |> where([s], s.updated_at < ^cutoff)
    |> Repo.delete_all()
  end

  # --- Private helpers ---

  @stamp_labels %{
    "felt" => "Felt", "rooting" => "Rooting For You", "beautifully_said" => "Beautifully Said",
    "holding_space" => "Holding Space", "thank_you" => "Thank You", "made_me_laugh" => "Made Me Laugh",
    "welcome" => "Welcome", "happy_holidays" => "Happy Holidays",
    "first_class" => "First Class", "christmas_2026" => "Season's Greetings", "winter_2026" => "First Snow", "autumn_2026" => "Autumn Leaves", "halloween_2026" => "Hallowe'en", "wax_seal" => "Sealed With Care",
    "gilded" => "Gilded", "pressed_flower" => "Pressed Flower", "throwback" => "Throwback",
    "i_cannot" => "I Cannot", "abroad" => "From Abroad"
  }

  defp stamp_label(type), do: Map.get(@stamp_labels, type, "postage")

  defp roadmap_status_label("under_review"), do: "under review"
  defp roadmap_status_label("in_progress"), do: "in progress"
  defp roadmap_status_label(status) when is_binary(status), do: status
  defp roadmap_status_label(_), do: "updated"

  defp build_text("comment", actor, _), do: {"New comment", "#{actor} commented on your entry"}
  defp build_text("reply", actor, _), do: {"New reply", "#{actor} replied to your comment"}
  defp build_text("mention", actor, _), do: {"Mentioned", "#{actor} mentioned you in a comment"}
  defp build_text("stamp", actor, n) do
    label = stamp_label(get_in_data(n, "stamp_type"))
    who = if get_in_data(n, "remote_actor"), do: "Someone on the fediverse", else: actor
    article = if String.match?(label, ~r/^[AEIOU]/i), do: "an", else: "a"
    body = "#{who} sent you #{article} #{label} stamp"

    case get_in_data(n, "note") do
      note when is_binary(note) and note != "" -> {"A stamp for you", "#{body}: “#{note}”"}
      _ -> {"A stamp for you", body}
    end
  end
  defp build_text("ink", actor, _), do: {"New ink", "#{actor} inked your entry"}
  defp build_text("follow_request", actor, _), do: {"Pen pal request", "#{actor} wants to be your pen pal"}
  defp build_text("follow_accepted", actor, _), do: {"Request accepted", "#{actor} accepted your pen pal request"}
  defp build_text("fediverse_follow", actor, _), do: {"New fediverse follower", "#{actor} followed you from the fediverse"}
  defp build_text("fediverse_mention", actor, _), do: {"Mentioned", "#{actor} mentioned you from the fediverse"}
  defp build_text("guestbook", actor, n) do
    if get_in_data(n, "remote_actor"),
      do: {"Guestbook signed", "#{actor} signed your guestbook from the fediverse"},
      else: {"Guestbook signed", "#{actor} signed your guestbook"}
  end
  defp build_text("letter", actor, _), do: {"New letter", "#{actor} sent you a letter"}
  defp build_text("circle_response", actor, n), do: {"Circle response", "#{actor} responded in #{get_circle_name(n)}"}
  defp build_text("circle_mention", actor, n), do: {"Circle mention", "#{actor} mentioned you in #{get_circle_name(n)}"}
  defp build_text("circle_prompt", actor, n), do: {"New prompt in #{get_circle_name(n)}", "#{actor}: #{get_in_data(n, "prompt_title") || "a new prompt"}"}
  defp build_text("circle_prompt_response", actor, n), do: {"New answer in #{get_circle_name(n)}", "#{actor} answered “#{get_in_data(n, "prompt_title") || "your post"}”"}
  defp build_text("circle_owner", actor, n), do: {"You own a circle now", "#{actor} made you the owner of #{get_circle_name(n)}"}
  defp build_text("feedback_mention", actor, _), do: {"Mentioned", "#{actor} mentioned you on the roadmap"}
  defp build_text("feedback_status_change", actor, n) do
    title = get_in_data(n, "post_title") || "your roadmap post"

    case get_in_data(n, "new_status") do
      "done" -> {"Shipped", "#{actor} marked “#{title}” as done"}
      status -> {"Roadmap update", "#{actor} marked “#{title}” as #{roadmap_status_label(status)}"}
    end
  end
  defp build_text("feedback_comment", actor, n),
    do: {"New comment", "#{actor} commented on “#{get_in_data(n, "post_title") || "your roadmap post"}”"}
  defp build_text("poll_mention", actor, _), do: {"Mentioned", "#{actor} mentioned you in a poll comment"}
  defp build_text("writer_plan_subscribe", actor, _), do: {"New subscriber", "#{actor} subscribed to your writer plan"}
  defp build_text("margin_note", actor, _), do: {"New marginalia", "#{actor} annotated your entry"}
  defp build_text("pen_pal_match", actor, _), do: {"Your pen pal is here", "Inkwell introduced you to #{actor}"}
  defp build_text("year_page", _, n), do: {"Your page for #{get_in_data(n, "year") || "the year"}", "You asked us to bring it back when the year was closing."}
  defp build_text("first_entry", actor, _), do: {"New on Inkwell", "#{actor} posted their first entry"}
  defp build_text(_, actor, _), do: {"Inkwell", "#{actor} interacted with your content"}

  defp build_url("letter", _), do: "/letters"
  defp build_url("pen_pal_match", n), do: "/letters/#{get_target_id(n)}"
  defp build_url("follow_request", _), do: "/notifications"
  defp build_url("follow_accepted", _), do: "/notifications"
  defp build_url("fediverse_follow", _), do: "/notifications"
  defp build_url("fediverse_mention", _), do: "/notifications"
  defp build_url("year_page", n), do: get_in_data(n, "entry_path") || "/new-year"
  defp build_url("first_entry", n), do: get_in_data(n, "entry_path") || "/notifications"
  defp build_url("guestbook", n), do: "/#{get_in_data(n, "profile_username") || "notifications"}"
  defp build_url(type, n) when type in ["feedback_mention", "feedback_status_change", "feedback_comment"],
    do: "/roadmap/#{get_target_id(n)}"
  defp build_url("poll_mention", n), do: "/polls/#{get_target_id(n)}"

  defp build_url("circle_response", n) do
    slug = get_in_data(n, "circle_slug")
    if slug, do: "/circles/#{slug}", else: "/notifications"
  end

  defp build_url("circle_prompt", n) do
    slug = get_in_data(n, "circle_slug")
    if slug && n.target_id, do: "/circles/#{slug}/t/#{n.target_id}", else: "/notifications"
  end

  defp build_url("circle_prompt_response", n) do
    slug = get_in_data(n, "circle_slug")
    thread = get_in_data(n, "prompt_id")
    if slug && thread, do: "/circles/#{slug}/t/#{thread}", else: "/notifications"
  end

  defp build_url(type, n) when type in ["circle_prompt", "circle_prompt_response"] do
    slug = get_in_data(n, "circle_slug")
    if slug, do: "/circles/#{slug}", else: "/notifications"
  end

  defp build_url("circle_owner", n) do
    slug = get_in_data(n, "circle_slug")
    if slug, do: "/circles/#{slug}", else: "/notifications"
  end

  defp build_url("circle_mention", n) do
    slug = get_in_data(n, "circle_slug")
    if slug, do: "/circles/#{slug}", else: "/notifications"
  end

  defp build_url("margin_note", n) do
    username = get_in_data(n, "entry_username")
    slug = get_in_data(n, "entry_slug")
    note_id = get_in_data(n, "margin_note_id")

    cond do
      username && slug && note_id -> "/#{username}/#{slug}#marginalia-#{note_id}"
      username && slug -> "/#{username}/#{slug}"
      true -> "/notifications"
    end
  end

  defp build_url(_, _), do: "/notifications"

  defp get_circle_name(n) do
    get_in_data(n, "circle_name") || "a circle"
  end

  defp get_target_id(n) do
    n.target_id || ""
  end

  # Notifications built in this request still have atom keys; ones read
  # back from the database have string keys.
  defp get_in_data(n, key) do
    case n.data do
      %{^key => val} -> val
      %{} = data -> Enum.find_value(data, fn {k, v} -> if is_atom(k) and Atom.to_string(k) == key, do: v end)
      _ -> nil
    end
  end
end
