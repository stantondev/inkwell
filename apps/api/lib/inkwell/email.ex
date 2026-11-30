defmodule Inkwell.Email do
  @moduledoc """
  Sends transactional emails via SMTP or the Resend API.

  Provider selection:
  - If SMTP_HOST is configured → uses SMTP (via gen_smtp)
  - If RESEND_API_KEY is configured → uses Resend HTTP API
  - If neither → dev mode (logs links to console, no email sent)
  """
  require Logger

  @resend_url "https://api.resend.com/emails"
  @resend_batch_url "https://api.resend.com/emails/batch"

  # ── Public API ──

  # With no email service, local development hands the link back so the page
  # can show it. A self-hosted server is public: handing back a sign-in link
  # would let anyone sign in as anyone by typing their address. There the link
  # is only in the server log (logged by the caller) and the page says to
  # check email, as it would if one had been sent.
  defp link_result(url) do
    if Inkwell.SelfHosted.enabled?() do
      Logger.warning("Email isn't set up on this server, so the link above was not sent. See SELF_HOSTING.md → Email.")
      {:ok, :sent}
    else
      {:ok, :no_email_configured, url}
    end
  end

  @doc "Send a magic link email to the given address."
  def send_magic_link(to_email, magic_link_url) do
    case do_send_email(to_email, "Sign in to #{Inkwell.Instance.name()}", magic_link_html(magic_link_url)) do
      {:ok, :no_email_configured} ->
        Logger.warning("No email configured — magic link: #{magic_link_url}")
        link_result(magic_link_url)

      result ->
        result
    end
  end

  @doc "Send a feedback email from a user to the Inkwell team."
  def send_feedback(user, category, message) do
    feedback_to = Inkwell.Instance.contact_email()
    subject = "[Inkwell Feedback] #{String.capitalize(category)} from @#{user.username}"

    case do_send_email(feedback_to, subject, feedback_html(user, category, message)) do
      {:ok, :no_email_configured} ->
        Logger.warning("No email configured — feedback from #{user.username}: [#{category}] #{message}")
        {:ok, :no_email_configured}

      result ->
        result
    end
  end

  @doc "Send an email notifying the user their data export is ready for download."
  def send_export_ready(to_email, settings_url) do
    case do_send_email(to_email, "Your Inkwell data export is ready", export_ready_html(settings_url)) do
      {:ok, :no_email_configured} ->
        Logger.warning("No email configured — export ready notification for #{to_email}")
        {:ok, :no_email_configured}

      result ->
        result
    end
  end

  @doc "Send an email change verification email to the new address."
  def send_email_change_verification(to_email, verify_url) do
    case do_send_email(to_email, "Verify your new email on Inkwell", email_change_verification_html(verify_url)) do
      {:ok, :no_email_configured} ->
        Logger.warning("No email configured — email change verify link: #{verify_url}")
        link_result(verify_url)

      result ->
        result
    end
  end

  @doc "Send a newsletter subscription confirmation email (double opt-in)."
  def send_newsletter_confirmation(to_email, writer, confirm_url) do
    writer_name = writer.display_name || writer.username
    subject = "Confirm your subscription to #{writer_name}'s newsletter"

    case do_send_email(to_email, subject, newsletter_confirmation_html(writer_name, confirm_url)) do
      {:ok, :no_email_configured} ->
        Logger.warning("No email configured — newsletter confirm link: #{confirm_url}")
        link_result(confirm_url)

      result ->
        result
    end
  end

  @doc "Send an invite 'sealed letter' email to a friend."
  def send_invite_email(to_email, inviter, invite_url, message) do
    inviter_name = inviter.display_name || inviter.username
    subject = "You've received a letter from @#{inviter.username} on Inkwell"

    case do_send_email(to_email, subject, invite_html(inviter, inviter_name, invite_url, message)) do
      {:ok, :no_email_configured} ->
        Logger.warning("No email configured — invite email for #{to_email}: #{invite_url}")
        {:ok, :no_email_configured}

      result ->
        result
    end
  end

  @doc """
  Send a warning email to a user who has violated the Community Guidelines.

  `target` — the user receiving the warning (must have an email).
  `issuer` — the admin issuing the warning.
  `warning` — the %UserWarning{} record, which carries the strike number, reason,
  details, and escalated_to_block flag.
  """
  def send_user_warning(target, issuer, warning) do
    subject =
      if warning.escalated_to_block do
        "Your Inkwell account has been suspended"
      else
        "A formal warning from Inkwell (strike #{warning.strike_number} of #{Inkwell.Moderation.auto_block_threshold()})"
      end

    html = user_warning_html(target, issuer, warning)

    case do_send_email(target.email, subject, html) do
      {:ok, :no_email_configured} ->
        Logger.warning("No email configured — warning email for #{target.email}")
        {:ok, :no_email_configured}

      result ->
        result
    end
  end

  @doc "Send a support request email from the contact form."
  def send_support_request(from_email, category, subject, message, username \\ nil) do
    support_to = Inkwell.Instance.contact_email()
    email_subject = "[Inkwell Support] #{String.capitalize(category)}: #{subject}"

    user_info = if username, do: " (@#{username})", else: ""

    html = """
    <div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; padding: 24px; background: #faf8f5; border-radius: 12px;">
      <h2 style="color: #2d4a8a; margin: 0 0 16px;">Support Request</h2>
      <table style="width: 100%; font-size: 14px; color: #333;">
        <tr><td style="padding: 4px 8px 4px 0; color: #666; vertical-align: top;"><strong>Category:</strong></td><td style="padding: 4px 0;">#{escape_html(String.capitalize(category))}</td></tr>
        <tr><td style="padding: 4px 8px 4px 0; color: #666; vertical-align: top;"><strong>From:</strong></td><td style="padding: 4px 0;">#{escape_html(from_email)}#{escape_html(user_info)}</td></tr>
        <tr><td style="padding: 4px 8px 4px 0; color: #666; vertical-align: top;"><strong>Subject:</strong></td><td style="padding: 4px 0;">#{escape_html(subject)}</td></tr>
      </table>
      <hr style="border: none; border-top: 1px solid #ddd; margin: 16px 0;" />
      <div style="font-size: 14px; line-height: 1.6; color: #333; white-space: pre-wrap;">#{escape_html(message)}</div>
      <hr style="border: none; border-top: 1px solid #ddd; margin: 16px 0;" />
      <p style="font-size: 12px; color: #999;">Reply directly to this email to respond to the user at #{from_email}.</p>
    </div>
    """

    case do_send_email(support_to, email_subject, html, from: support_from(), headers: %{"Reply-To" => from_email}) do
      {:ok, :no_email_configured} ->
        Logger.warning("No email configured — support request from #{from_email}: [#{category}] #{subject}")
        {:ok, :no_email_configured}

      result ->
        result
    end
  end

  @doc "Send a comment/reply/mention email notification to a user."
  def send_comment_notification(user, actor_name, actor_username, type, entry_title, entry_url, opts \\ %{}) do
    subject = build_notification_subject(type, actor_name, entry_title)
    unsubscribe_url = build_unsubscribe_url(user.id)

    html = comment_notification_html(actor_name, actor_username, type, entry_title, entry_url, unsubscribe_url, opts)

    headers = %{
      "List-Unsubscribe" => "<#{unsubscribe_url}>",
      "List-Unsubscribe-Post" => "List-Unsubscribe=One-Click"
    }

    case do_send_email(user.email, subject, html, headers: headers) do
      {:ok, :no_email_configured} ->
        Logger.warning("No email configured — comment notification for #{user.email}")
        {:ok, :no_email_configured}

      result ->
        result
    end
  end

  @doc """
  Tell `recipient` a letter from `sender` is waiting. Names the sender and
  links to the conversation; never includes the letter itself (letters are
  private and email isn't). Carries the same one-click unsubscribe as other
  notification emails.
  """
  def send_letter_notification(recipient, sender, conversation_url) do
    unsubscribe_url = build_unsubscribe_url(recipient.id)
    frontend_url = Application.get_env(:inkwell, :frontend_url, "http://localhost:3000")
    sender_name = sender.display_name || sender.username
    name = escape_html(sender_name)
    username = escape_html(sender.username)
    url = escape_html(conversation_url)
    # A fediverse account links to its own profile, not an Inkwell page.
    profile_url = escape_html(Map.get(sender, :profile_url) || "#{frontend_url}/#{sender.username}")

    html = """
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: Georgia, 'Times New Roman', serif; background: #faf9f6; color: #333; margin: 0; padding: 0;">
      <div style="max-width: 520px; margin: 0 auto; padding: 32px 20px;">
        <div style="text-align: center; margin-bottom: 24px;">
          <span style="font-size: 13px; color: #2d4a8a; letter-spacing: 0.15em; text-transform: uppercase;
                       font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;">Inkwell</span>
        </div>
        <div style="background: #fdf8ee; border: 1px solid #e0d4b8; border-radius: 12px; padding: 32px 28px; text-align: center;">
          <div style="font-size: 36px; line-height: 1; margin-bottom: 14px; color: #2d4a8a;">&#9993;</div>
          <h1 style="font-size: 21px; font-weight: normal; margin: 0 0 8px; color: #1a1a1a;">
            A letter from <strong>#{name}</strong>
          </h1>
          <p style="font-size: 14px; color: #6a5a3a; margin: 0 0 24px;">
            <a href="#{profile_url}" style="color: #6a5a3a; text-decoration: none;">@#{username}</a>
            wrote to you. It's waiting in your Letterbox.
          </p>
          <a href="#{url}"
             style="display: inline-block; background: #2d4a8a; color: #fff; text-decoration: none;
                    padding: 12px 26px; border-radius: 9999px; font-size: 15px;
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;">Read the letter</a>
        </div>
        <p style="font-size: 12px; color: #8a8a8a; text-align: center; line-height: 1.6; margin: 24px 0 0;
                  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;">
          We only email once while a letter is unread, and never include what it says.<br>
          Turn these off in Settings &rarr; Notifications, or
          <a href="#{unsubscribe_url}" style="color: #8a8a8a;">unsubscribe from all Inkwell emails</a>.
        </p>
      </div>
    </body>
    </html>
    """

    headers = %{
      "List-Unsubscribe" => "<#{unsubscribe_url}>",
      "List-Unsubscribe-Post" => "List-Unsubscribe=One-Click"
    }

    do_send_email(recipient.email, "#{sender_name} sent you a letter", html, headers: headers)
  end

  @doc "Send a batch of emails. Max 100 per call for Resend; SMTP sends sequentially."
  def send_batch(emails) when is_list(emails) do
    case email_provider() do
      :smtp ->
        Inkwell.Email.SmtpAdapter.send_batch(emails)

      :resend ->
        send_batch_via_resend(emails)

      :none ->
        Logger.warning("No email configured — skipping batch of #{length(emails)} emails")
        {:ok, length(emails)}
    end
  end

  @doc "Tell someone their account was suspended by automated spam checks, and how to appeal."
  def send_spam_suspension(user) do
    body = """
    Hi,

    Your #{Inkwell.Instance.name()} account @#{user.username} has been suspended because our automated spam checks flagged it. Your posts are hidden, not deleted.

    If this is a mistake, we're sorry. Email #{Inkwell.Instance.contact_email()} from this address and a person will review it and restore your account.

    — #{Inkwell.Instance.name()}
    """

    do_send_email(
      user.email,
      "Your #{Inkwell.Instance.name()} account has been suspended",
      announcement_html(body, "#{Inkwell.Instance.frontend_url()}/help/contact")
    )
  end

  @doc """
  Send a founder announcement to one user. `body` is plain text: blank lines
  separate paragraphs and bare https:// URLs become links. Carries the same
  one-click unsubscribe as notification emails, which turns off all
  non-essential Inkwell email for that person.
  """
  def send_announcement(user, subject, body, opts \\ []) when is_binary(subject) and is_binary(body) do
    unsubscribe_url = build_unsubscribe_url(user.id)

    headers = %{
      "List-Unsubscribe" => "<#{unsubscribe_url}>",
      "List-Unsubscribe-Post" => "List-Unsubscribe=One-Click"
    }

    # A note that invites a reply ("just reply and tell me") needs somewhere
    # real for the reply to go; the default sender is noreply@.
    headers =
      if opts[:replyable] do
        Map.put(headers, "Reply-To", Inkwell.Instance.contact_email())
      else
        headers
      end

    do_send_email(user.email, subject, announcement_html(body, unsubscribe_url),
      headers: headers,
      from: Application.get_env(:inkwell, :announcement_from_email) ||
        Application.get_env(:inkwell, :from_email, "Inkwell <noreply@inkwell.social>")
    )
  end

  @doc false
  def announcement_html(body, unsubscribe_url) do
    paragraphs =
      body
      |> String.replace("\r\n", "\n")
      |> String.split(~r/\n\s*\n/, trim: true)
      |> Enum.map(fn para ->
        text =
          para
          |> escape_html()
          |> String.replace("\n", "<br>")
          |> then(
            &Regex.replace(~r{(https://[^\s<]+[^\s<.,;:!?)])}, &1, fn _, url ->
              ~s(<a href="#{url}" style="color: #2d4a8a;">#{url}</a>)
            end)
          )

        ~s(<p style="margin: 0 0 16px; font-size: 16px; line-height: 1.65; color: #2a2a2a;">#{text}</p>)
      end)
      |> Enum.join("\n")

    """
    <!DOCTYPE html>
    <html><body style="margin: 0; padding: 0; background: #faf8f5;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background: #faf8f5;">
        <tr><td align="center" style="padding: 32px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 560px; background: #ffffff; border: 1px solid #e8e4de; border-radius: 12px;">
            <tr><td style="padding: 32px 32px 8px; font-family: Georgia, 'Times New Roman', serif;">
              <p style="margin: 0 0 24px; font-size: 20px; color: #2d4a8a; font-style: italic;">Inkwell</p>
              #{paragraphs}
            </td></tr>
          </table>
          <p style="max-width: 560px; margin: 16px auto 0; font-family: Arial, sans-serif; font-size: 12px; color: #8a8a8a; line-height: 1.5;">
            You're getting this because you have an account on Inkwell.
            <a href="#{unsubscribe_url}" style="color: #8a8a8a;">Unsubscribe from Inkwell emails</a>.
          </p>
        </td></tr>
      </table>
    </body></html>
    """
  end

  @doc """
  Build the HTML for a newsletter email from a journal entry.
  The `{{UNSUBSCRIBE_URL}}` placeholder must be replaced per-recipient by the delivery worker.
  """
  def build_newsletter_html(entry, writer) do
    frontend_url = Application.get_env(:inkwell, :frontend_url, "http://localhost:3000")
    api_url = Application.get_env(:inkwell, :api_url, "http://localhost:4000")
    writer_name = writer.display_name || writer.username
    newsletter_name = writer.newsletter_name || "#{writer_name}'s Newsletter"
    avatar_url = if writer.avatar_url, do: "#{api_url}/api/avatars/#{writer.username}", else: nil
    entry_url = "#{frontend_url}/#{writer.username}/#{entry.slug}"
    profile_url = "#{frontend_url}/#{writer.username}"

    # Rewrite relative image URLs to absolute
    body_html = (entry.body_html || "")
    |> String.replace(~r{src="/api/images/}, "src=\"#{api_url}/api/images/")
    |> String.replace(~r{src="/api/avatars/}, "src=\"#{api_url}/api/avatars/")

    date_str = if entry.published_at do
      Calendar.strftime(entry.published_at, "%B %d, %Y")
    else
      Calendar.strftime(DateTime.utc_now(), "%B %d, %Y")
    end

    reading_time = max(1, round((entry.word_count || 0) / 230))

    cover_image_html = if entry.cover_image_id do
      """
      <img src="#{api_url}/api/images/#{entry.cover_image_id}" alt="#{escape_html(entry.cover_image_alt || "")}" style="width: 100%; max-height: 400px; object-fit: cover; border-radius: 8px; margin-bottom: 24px;" />
      """
    else
      ""
    end

    avatar_html = if avatar_url do
      """
      <td style="padding-right: 12px; vertical-align: middle;">
        <img src="#{avatar_url}" width="40" height="40" alt="" style="border-radius: 50%; display: block;" />
      </td>
      """
    else
      ""
    end

    """
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: Georgia, 'Times New Roman', serif; background: #faf9f6; color: #333; margin: 0; padding: 0;">
      <div style="display:none;max-height:0;overflow:hidden;">#{escape_html(entry.excerpt || "")}</div>
      <div style="max-width: 600px; margin: 0 auto; padding: 32px 20px;">
        <table cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 24px;">
          <tr>
            #{avatar_html}
            <td style="vertical-align: middle;">
              <div style="font-weight: 600; color: #1a1a1a; font-size: 15px;">#{escape_html(writer_name)}</div>
              <div style="font-size: 13px; color: #888;">#{escape_html(newsletter_name)}</div>
            </td>
          </tr>
        </table>

        <h1 style="font-size: 26px; line-height: 1.3; color: #1a1a1a; margin: 0 0 8px; font-family: Georgia, 'Times New Roman', serif;">
          #{escape_html(entry.title || "New post")}
        </h1>

        <div style="font-size: 13px; color: #888; margin-bottom: 24px;">
          #{date_str} &middot; #{reading_time} min read
        </div>

        #{cover_image_html}

        <div style="font-size: 17px; line-height: 1.7; color: #333;">
          #{body_html}
        </div>

        <div style="margin-top: 32px; text-align: center;">
          <a href="#{entry_url}" style="display: inline-block; background: #2d4a8a; color: #fff; padding: 12px 28px; border-radius: 24px; text-decoration: none; font-weight: 600; font-size: 15px;">
            Read on Inkwell
          </a>
        </div>

        #{newsletter_footer(writer_name, profile_url)}
      </div>
    </body>
    </html>
    """
  end

  # Footer shared by newsletter emails: why you got it, unsubscribe, profile.
  defp newsletter_footer(writer_name, profile_url) do
    """
        <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e5e5; font-size: 12px; color: #999; text-align: center; line-height: 1.6;">
          <p style="margin: 0 0 8px;">
            You received this because you subscribed to #{escape_html(writer_name)}'s newsletter on
            <a href="#{Inkwell.Instance.frontend_url()}" style="color: #2d4a8a; text-decoration: none;">#{escape_html(Inkwell.Instance.name())}</a>.
          </p>
          <p style="margin: 0 0 8px;">
            <a href="#{Inkwell.Instance.frontend_url()}/get-started?ref=newsletter" style="color: #2d4a8a; text-decoration: none;">Start your own journal on #{escape_html(Inkwell.Instance.name())}</a> &mdash; free, no ads, no algorithms.
          </p>
          <p style="margin: 0;">
            <a href="{{UNSUBSCRIBE_URL}}" style="color: #999; text-decoration: underline;">Unsubscribe</a> &middot;
            <a href="#{profile_url}" style="color: #999; text-decoration: underline;">View profile</a>
          </p>
        </div>
    """
  end

  @doc """
  Build the HTML for a digest: several posts in one email, each with its date,
  title, cover, opening lines and a link to read the rest on Inkwell. Posts
  behind a content warning show the warning instead of their opening and cover.
  Like `build_newsletter_html/2`, it carries an `{{UNSUBSCRIBE_URL}}` placeholder.
  """
  def build_digest_html(entries, writer) do
    frontend_url = Application.get_env(:inkwell, :frontend_url, "http://localhost:3000")
    api_url = Application.get_env(:inkwell, :api_url, "http://localhost:4000")
    writer_name = writer.display_name || writer.username
    newsletter_name = writer.newsletter_name || "#{writer_name}'s Newsletter"
    avatar_url = if writer.avatar_url, do: "#{api_url}/api/avatars/#{writer.username}", else: nil
    profile_url = "#{frontend_url}/#{writer.username}"
    count = length(entries)

    avatar_html =
      if avatar_url do
        """
        <td style="padding-right: 12px; vertical-align: middle;">
          <img src="#{avatar_url}" width="40" height="40" alt="" style="border-radius: 50%; display: block;" />
        </td>
        """
      else
        ""
      end

    intro =
      if count == 1,
        do: "A new entry from #{escape_html(writer_name)}.",
        else: "#{count} new entries from #{escape_html(writer_name)}."

    preheader =
      entries |> Enum.map(&(&1.title || "")) |> Enum.reject(&(&1 == "")) |> Enum.join(" · ")

    items =
      entries
      |> Enum.with_index()
      |> Enum.map_join("\n", fn {entry, i} -> digest_item_html(entry, writer, i, frontend_url, api_url) end)

    """
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: Georgia, 'Times New Roman', serif; background: #faf9f6; color: #333; margin: 0; padding: 0;">
      <div style="display:none;max-height:0;overflow:hidden;">#{escape_html(preheader)}</div>
      <div style="max-width: 600px; margin: 0 auto; padding: 32px 20px;">
        <table cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 20px;">
          <tr>
            #{avatar_html}
            <td style="vertical-align: middle;">
              <div style="font-weight: 600; color: #1a1a1a; font-size: 15px;">#{escape_html(writer_name)}</div>
              <div style="font-size: 13px; color: #888;">#{escape_html(newsletter_name)}</div>
            </td>
          </tr>
        </table>

        <p style="font-size: 16px; font-style: italic; color: #555; margin: 0 0 8px;">#{intro}</p>

        #{items}

        #{newsletter_footer(writer_name, profile_url)}
      </div>
    </body>
    </html>
    """
  end

  defp digest_item_html(entry, writer, index, frontend_url, api_url) do
    entry_url = "#{frontend_url}/#{writer.username}/#{entry.slug}"
    date_str = Calendar.strftime(entry.published_at || DateTime.utc_now(), "%B %-d, %Y")
    reading_time = max(1, round((entry.word_count || 0) / 230))
    warned = entry.sensitive || entry.admin_sensitive
    divider = if index > 0, do: "border-top: 1px solid #e5e5e5;", else: ""

    cover_html =
      if entry.cover_image_id && !warned do
        """
        <a href="#{entry_url}"><img src="#{api_url}/api/images/#{entry.cover_image_id}" alt="#{escape_html(entry.cover_image_alt || "")}" style="width: 100%; max-height: 260px; object-fit: cover; border-radius: 8px; margin: 4px 0 14px; display: block;" /></a>
        """
      else
        ""
      end

    opening_html =
      if warned do
        cw = if entry.content_warning in [nil, ""], do: "This entry is marked sensitive.", else: "Content warning: #{entry.content_warning}"
        ~s(<p style="font-size: 15px; font-style: italic; color: #777; margin: 0 0 12px;">#{escape_html(cw)}</p>)
      else
        ~s(<p style="font-size: 16px; line-height: 1.7; color: #333; margin: 0 0 12px;">#{escape_html(digest_opening(entry))}</p>)
      end

    """
    <div style="padding: 24px 0; #{divider}">
      <div style="font-size: 13px; color: #888; margin-bottom: 6px;">#{date_str} &middot; #{reading_time} min read</div>
      <h2 style="font-size: 22px; line-height: 1.3; margin: 0 0 10px; font-family: Georgia, 'Times New Roman', serif;">
        <a href="#{entry_url}" style="color: #1a1a1a; text-decoration: none;">#{escape_html(entry.title || "Untitled entry")}</a>
      </h2>
      #{cover_html}
      #{opening_html}
      <a href="#{entry_url}" style="color: #2d4a8a; font-weight: 600; font-size: 15px; text-decoration: none;">Keep reading &rarr;</a>
    </div>
    """
  end

  # The writer's own excerpt if they wrote one, else the first ~400 characters
  # of the post, cut at a word.
  defp digest_opening(%{excerpt_custom: true, excerpt: excerpt}) when is_binary(excerpt) and excerpt != "",
    do: excerpt

  defp digest_opening(entry) do
    text = Inkwell.Journals.Entry.plain_text(entry.body_html)

    if String.length(text) <= 420 do
      text
    else
      cut = String.slice(text, 0, 400)
      cut = case Regex.run(~r/^(.*)\s\S*$/s, cut) do
        [_, head] -> head
        _ -> cut
      end
      String.trim_trailing(cut, ",;:—-") <> "…"
    end
  end

  # ── Weekly reading email (Inkwell.ReadingDigest) ──

  @doc """
  The weekly email of what the people `reader` follows wrote. `entries` are
  the ones shown (writer preloaded), `total` how many there were in all.
  """
  def send_reading_digest(reader, entries, total, %DateTime{} = until) do
    frontend_url = Application.get_env(:inkwell, :frontend_url, "http://localhost:3000")
    stop_url = "#{frontend_url}/unsubscribe/weekly?token=#{Inkwell.ReadingDigest.unsubscribe_token(reader.id)}"

    one_click =
      "#{frontend_url}/api/email-notifications/unsubscribe?list=weekly&token=" <>
        Inkwell.ReadingDigest.unsubscribe_token(reader.id)

    headers = %{
      "List-Unsubscribe" => "<#{one_click}>",
      "List-Unsubscribe-Post" => "List-Unsubscribe=One-Click"
    }

    do_send_email(
      reader.email,
      reading_digest_subject(entries),
      reading_digest_html(entries, total, until, stop_url),
      headers: headers
    )
  end

  @doc "\"New from Andrew, Laura and 3 others\": the writers, newest first."
  def reading_digest_subject(entries) do
    names =
      entries
      |> Enum.map(& &1.user)
      |> Enum.uniq_by(& &1.id)
      |> Enum.map(&(&1.display_name || &1.username))

    case names do
      [one] -> "New from #{one} this week"
      [a, b] -> "New from #{a} and #{b} this week"
      [a, b, c] -> "New from #{a}, #{b} and #{c} this week"
      [a, b | rest] -> "New from #{a}, #{b} and #{length(rest)} others this week"
    end
  end

  @doc false
  def reading_digest_html(entries, total, %DateTime{} = until, stop_url) do
    frontend_url = Application.get_env(:inkwell, :frontend_url, "http://localhost:3000")
    api_url = Application.get_env(:inkwell, :api_url, "http://localhost:4000")
    week_start = until |> DateTime.add(-7, :day) |> DateTime.to_date()
    week_end = until |> DateTime.add(-1, :day) |> DateTime.to_date()
    range = "#{Calendar.strftime(week_start, "%B %-d")} – #{Calendar.strftime(week_end, "%B %-d")}"
    more = total - length(entries)

    preheader =
      entries
      |> Enum.map(fn e -> Inkwell.Journals.Entry.plain_text(e.title || "") end)
      |> Enum.reject(&(&1 == ""))
      |> Enum.join(" · ")

    items =
      entries
      |> Enum.with_index()
      |> Enum.map_join("\n", fn {entry, i} -> reading_item_html(entry, i, frontend_url, api_url) end)

    more_html =
      if more > 0 do
        """
        <div style="padding: 20px 0 4px; border-top: 1px solid #e5e5e5; text-align: center;">
          <a href="#{frontend_url}/feed" style="color: #2d4a8a; font-weight: 600; font-size: 15px; text-decoration: none;">
            And #{more} more in your Feed &rarr;
          </a>
        </div>
        """
      else
        ""
      end

    """
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: Georgia, 'Times New Roman', serif; background: #faf9f6; color: #333; margin: 0; padding: 0;">
      <div style="display:none;max-height:0;overflow:hidden;">#{escape_html(preheader)}</div>
      <div style="max-width: 600px; margin: 0 auto; padding: 32px 20px;">
        <div style="text-align: center; margin-bottom: 8px;">
          <span style="font-size: 13px; color: #2d4a8a; letter-spacing: 0.15em; text-transform: uppercase;
                       font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;">Inkwell</span>
        </div>
        <h1 style="font-size: 24px; font-weight: normal; font-style: italic; text-align: center; color: #1a1a1a; margin: 0 0 4px;">
          From the people you follow
        </h1>
        <p style="font-size: 14px; color: #888; text-align: center; margin: 0 0 12px;
                  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;">#{range}</p>

        #{items}
        #{more_html}

        <div style="margin-top: 32px; padding-top: 20px; border-top: 1px solid #e5e5e5; font-size: 12px; color: #999;
                    text-align: center; line-height: 1.7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;">
          <p style="margin: 0 0 6px;">
            Once a week, and only when someone you follow on
            <a href="#{frontend_url}" style="color: #2d4a8a; text-decoration: none;">Inkwell</a> has written something.
          </p>
          <p style="margin: 0;">
            <a href="#{stop_url}" style="color: #999; text-decoration: underline;">Stop these weekly emails</a>
            &nbsp;&middot;&nbsp;
            <a href="#{frontend_url}/settings/notifications" style="color: #999; text-decoration: underline;">Email settings</a>
          </p>
        </div>
      </div>
    </body>
    </html>
    """
  end

  defp reading_item_html(entry, index, frontend_url, api_url) do
    writer = entry.user
    writer_name = writer.display_name || writer.username
    entry_url = "#{frontend_url}/#{writer.username}/#{entry.slug}?from=weekly"
    profile_url = "#{frontend_url}/#{writer.username}"
    date_str = Calendar.strftime(entry.published_at, "%A")
    reading_time = max(1, round((entry.word_count || 0) / 230))
    warned = entry.sensitive || entry.admin_sensitive
    title = Inkwell.Journals.Entry.plain_text(entry.title || "")
    divider = if index > 0, do: "border-top: 1px solid #e5e5e5;", else: ""

    avatar_html =
      if writer.avatar_url do
        """
        <td style="padding-right: 10px; vertical-align: middle;">
          <img src="#{api_url}/api/avatars/#{writer.username}" width="32" height="32" alt="" style="border-radius: 50%; display: block;" />
        </td>
        """
      else
        ""
      end

    title_html =
      if title != "" do
        """
        <h2 style="font-size: 21px; line-height: 1.3; margin: 0 0 10px; font-family: Georgia, 'Times New Roman', serif;">
          <a href="#{entry_url}" style="color: #1a1a1a; text-decoration: none;">#{escape_html(title)}</a>
        </h2>
        """
      else
        ""
      end

    cover_html =
      if entry.cover_image_id && !warned do
        """
        <a href="#{entry_url}"><img src="#{api_url}/api/images/#{entry.cover_image_id}" alt="#{escape_html(entry.cover_image_alt || "")}" style="width: 100%; max-height: 240px; object-fit: cover; border-radius: 8px; margin: 4px 0 12px; display: block;" /></a>
        """
      else
        ""
      end

    opening_html =
      if warned do
        cw = if entry.content_warning in [nil, ""], do: "This entry is marked sensitive.", else: "Content warning: #{entry.content_warning}"
        ~s(<p style="font-size: 15px; font-style: italic; color: #777; margin: 0 0 12px;">#{escape_html(cw)}</p>)
      else
        ~s(<p style="font-size: 16px; line-height: 1.7; color: #333; margin: 0 0 12px;">#{escape_html(digest_opening(entry))}</p>)
      end

    """
    <div style="padding: 24px 0; #{divider}">
      <table cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 10px;">
        <tr>
          #{avatar_html}
          <td style="vertical-align: middle; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;">
            <a href="#{profile_url}" style="font-size: 14px; font-weight: 600; color: #1a1a1a; text-decoration: none;">#{escape_html(writer_name)}</a>
            <span style="font-size: 13px; color: #888;"> &middot; #{date_str} &middot; #{reading_time} min read</span>
          </td>
        </tr>
      </table>
      #{title_html}
      #{cover_html}
      #{opening_html}
      <a href="#{entry_url}" style="color: #2d4a8a; font-weight: 600; font-size: 15px; text-decoration: none;">Read it on Inkwell &rarr;</a>
    </div>
    """
  end

  # inkwell.social sends support mail from hello@; anywhere else, from the
  # instance's own sender address (mail from someone else's domain fails SPF).
  defp support_from do
    if Inkwell.Instance.inkwell_social?() do
      "Inkwell Support <hello@inkwell.social>"
    else
      "#{Inkwell.Instance.name()} Support <#{Inkwell.Instance.from_address()}>"
    end
  end

  # ── Email Provider Dispatch ──

  defp email_provider do
    cond do
      Application.get_env(:inkwell, :smtp) != nil -> :smtp
      has_resend_key?() -> :resend
      true -> :none
    end
  end

  defp has_resend_key? do
    key = Application.get_env(:inkwell, :resend_api_key)
    not is_nil(key) and key != ""
  end

  defp do_send_email(to, subject, html, opts \\ []) do
    from = opts[:from] || Application.get_env(:inkwell, :from_email, "Inkwell <noreply@inkwell.social>")
    extra_headers = opts[:headers] || %{}

    case email_provider() do
      :smtp ->
        Inkwell.Email.SmtpAdapter.send_email(to, subject, html, Keyword.put(opts, :from, from))

      :resend ->
        send_via_resend(to, subject, html, from, extra_headers)

      :none ->
        {:ok, :no_email_configured}
    end
  end

  defp send_via_resend(to, subject, html, from, extra_headers \\ %{}) do
    api_key = Application.get_env(:inkwell, :resend_api_key)

    payload = %{
      from: from,
      to: [to],
      subject: subject,
      html: html
    }

    payload =
      if map_size(extra_headers) > 0 do
        Map.put(payload, :headers, extra_headers)
      else
        payload
      end

    body = Jason.encode!(payload)

    headers = [
      {~c"authorization", ~c"Bearer #{api_key}"},
      {~c"content-type", ~c"application/json"}
    ]

    :ssl.start()
    :inets.start()

    case :httpc.request(
           :post,
           {~c"#{@resend_url}", headers, ~c"application/json", body},
           [ssl: Inkwell.SSL.httpc_opts()],
           []
         ) do
      {:ok, {{_, status, _}, _headers, _body}} when status in 200..299 ->
        {:ok, :sent}

      {:ok, {{_, status, _}, _headers, resp_body}} ->
        Logger.error("Resend API error #{status}: #{to_string(resp_body)}")
        {:error, {:resend_error, status, to_string(resp_body)}}

      {:error, reason} ->
        Logger.error("Resend HTTP error: #{inspect(reason)}")
        {:error, :send_failed}
    end
  end

  defp send_batch_via_resend(emails) do
    api_key = Application.get_env(:inkwell, :resend_api_key)

    body = Jason.encode!(emails)

    headers = [
      {~c"authorization", ~c"Bearer #{api_key}"},
      {~c"content-type", ~c"application/json"}
    ]

    :ssl.start()
    :inets.start()

    case :httpc.request(
           :post,
           {~c"#{@resend_batch_url}", headers, ~c"application/json", body},
           [ssl: Inkwell.SSL.httpc_opts()],
           []
         ) do
      {:ok, {{_, status, _}, _headers, _body}} when status in 200..299 ->
        {:ok, length(emails)}

      {:ok, {{_, status, _}, _headers, resp_body}} ->
        Logger.error("Resend batch API error #{status}: #{to_string(resp_body)}")
        {:error, 0, length(emails)}

      {:error, reason} ->
        Logger.error("Resend batch HTTP error: #{inspect(reason)}")
        {:error, 0, length(emails)}
    end
  end

  # ── HTML Templates ──

  defp escape_html(nil), do: ""
  defp escape_html(text) do
    text
    |> String.replace("&", "&amp;")
    |> String.replace("<", "&lt;")
    |> String.replace(">", "&gt;")
    |> String.replace("\"", "&quot;")
  end

  defp newsletter_confirmation_html(writer_name, confirm_url) do
    """
    <!DOCTYPE html>
    <html>
    <body style="font-family: Georgia, 'Times New Roman', serif; background: #faf9f6; color: #333; margin: 0; padding: 40px 20px;">
      <div style="max-width: 460px; margin: 0 auto; background: #fff; border: 1px solid #e5e5e5; border-radius: 12px; padding: 40px; text-align: center;">
        <div style="font-size: 24px; margin-bottom: 8px; color: #1a1a1a; font-weight: 600;">Inkwell</div>
        <p style="color: #666; margin-bottom: 24px; font-size: 16px;">Confirm your subscription</p>
        <p style="color: #333; font-size: 15px; line-height: 1.6; margin-bottom: 32px;">
          You've been invited to subscribe to <strong>#{escape_html(writer_name)}'s</strong> newsletter on Inkwell.
          Click the button below to confirm.
        </p>
        <a href="#{confirm_url}"
           style="display: inline-block; background: #2d4a8a; color: #fff; text-decoration: none;
                  padding: 14px 32px; border-radius: 24px; font-weight: 600; font-size: 16px;">
          Confirm Subscription
        </a>
        <p style="color: #999; font-size: 13px; margin-top: 32px; line-height: 1.5;">
          This link expires in 7 days.<br/>
          If you didn't request this, you can safely ignore it.
        </p>
      </div>
    </body>
    </html>
    """
  end

  defp feedback_html(user, category, message) do
    category_label = case category do
      "bug" -> "Bug Report"
      "feature" -> "Feature Request"
      _ -> "General Feedback"
    end

    escaped_message = message
      |> String.replace("&", "&amp;")
      |> String.replace("<", "&lt;")
      |> String.replace(">", "&gt;")
      |> String.replace("\n", "<br/>")

    """
    <!DOCTYPE html>
    <html>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #1a1a2e; color: #e0e0e0; padding: 40px 20px;">
      <div style="max-width: 560px; margin: 0 auto; background: #25253e; border-radius: 16px; padding: 40px;">
        <h1 style="font-size: 20px; margin-bottom: 4px; color: #fff;">New Feedback</h1>
        <p style="color: #a0a0b8; margin-bottom: 24px; font-size: 14px;">#{category_label} from <strong>@#{user.username}</strong> (#{user.email})</p>
        <div style="background: #1a1a2e; border-radius: 12px; padding: 20px; margin-bottom: 16px;">
          <p style="color: #e0e0e0; font-size: 15px; line-height: 1.6; margin: 0;">#{escaped_message}</p>
        </div>
        <p style="color: #707088; font-size: 12px; margin-top: 24px;">
          Sent from Inkwell Feedback &middot; #{DateTime.utc_now() |> Calendar.strftime("%b %d, %Y at %H:%M UTC")}
        </p>
      </div>
    </body>
    </html>
    """
  end

  defp magic_link_html(url) do
    """
    <!DOCTYPE html>
    <html>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #1a1a2e; color: #e0e0e0; padding: 40px 20px;">
      <div style="max-width: 460px; margin: 0 auto; background: #25253e; border-radius: 16px; padding: 40px; text-align: center;">
        <h1 style="font-size: 24px; margin-bottom: 8px; color: #fff;">✏️ inkwell</h1>
        <p style="color: #a0a0b8; margin-bottom: 32px;">Sign in to your journal</p>
        <a href="#{url}"
           style="display: inline-block; background: #7c5bf0; color: #fff; text-decoration: none;
                  padding: 14px 32px; border-radius: 12px; font-weight: 600; font-size: 16px;">
          Sign in to Inkwell
        </a>
        <p style="color: #707088; font-size: 13px; margin-top: 32px; line-height: 1.5;">
          This link expires in 15 minutes.<br/>
          If you didn't request this, you can safely ignore it.
        </p>
      </div>
    </body>
    </html>
    """
  end

  defp email_change_verification_html(url) do
    """
    <!DOCTYPE html>
    <html>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #1a1a2e; color: #e0e0e0; padding: 40px 20px;">
      <div style="max-width: 460px; margin: 0 auto; background: #25253e; border-radius: 16px; padding: 40px; text-align: center;">
        <h1 style="font-size: 24px; margin-bottom: 8px; color: #fff;">✏️ inkwell</h1>
        <p style="color: #a0a0b8; margin-bottom: 32px;">Verify your new email</p>
        <p style="color: #e0e0e0; font-size: 15px; line-height: 1.6; margin-bottom: 32px;">
          Click the button below to confirm this email address for your Inkwell account.
        </p>
        <a href="#{url}"
           style="display: inline-block; background: #7c5bf0; color: #fff; text-decoration: none;
                  padding: 14px 32px; border-radius: 12px; font-weight: 600; font-size: 16px;">
          Verify your new email
        </a>
        <p style="color: #707088; font-size: 13px; margin-top: 32px; line-height: 1.5;">
          This link expires in 15 minutes.<br/>
          If you didn't request this, you can safely ignore it.
        </p>
      </div>
    </body>
    </html>
    """
  end

  defp export_ready_html(settings_url) do
    """
    <!DOCTYPE html>
    <html>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #1a1a2e; color: #e0e0e0; padding: 40px 20px;">
      <div style="max-width: 460px; margin: 0 auto; background: #25253e; border-radius: 16px; padding: 40px; text-align: center;">
        <h1 style="font-size: 24px; margin-bottom: 8px; color: #fff;">✏️ inkwell</h1>
        <p style="color: #a0a0b8; margin-bottom: 32px;">Your data export is ready</p>
        <p style="color: #e0e0e0; font-size: 15px; line-height: 1.6; margin-bottom: 32px;">
          Your Inkwell data export has been generated and is ready for download.
          Visit your Settings page to download the file.
        </p>
        <a href="#{settings_url}"
           style="display: inline-block; background: #7c5bf0; color: #fff; text-decoration: none;
                  padding: 14px 32px; border-radius: 12px; font-weight: 600; font-size: 16px;">
          Go to Settings
        </a>
        <p style="color: #707088; font-size: 13px; margin-top: 32px; line-height: 1.5;">
          This download link expires in 48 hours.<br/>
          After that, you can request a new export anytime.
        </p>
      </div>
    </body>
    </html>
    """
  end

  defp build_notification_subject("comment", actor, title),
    do: "#{actor} commented on \"#{truncate(title, 50)}\""
  defp build_notification_subject("reply", actor, _title),
    do: "#{actor} replied to your comment"
  defp build_notification_subject("mention", actor, title),
    do: "#{actor} mentioned you on \"#{truncate(title, 50)}\""
  defp build_notification_subject("feedback_mention", actor, _title),
    do: "#{actor} mentioned you on the roadmap"
  defp build_notification_subject("poll_mention", actor, _title),
    do: "#{actor} mentioned you in a poll comment"
  defp build_notification_subject("circle_mention", actor, title),
    do: "#{actor} mentioned you in #{truncate(title, 50)}"
  defp build_notification_subject(_, actor, _title),
    do: "#{actor} interacted with your content"

  defp truncate(nil, _), do: "an entry"
  defp truncate(text, max) when byte_size(text) <= max, do: text
  defp truncate(text, max), do: String.slice(text, 0, max) <> "..."

  defp build_unsubscribe_url(user_id) do
    token = Phoenix.Token.sign(InkwellWeb.Endpoint, "email_unsub", user_id)
    frontend_url = Application.get_env(:inkwell, :frontend_url, "http://localhost:3000")
    "#{frontend_url}/api/email-notifications/unsubscribe?token=#{token}"
  end

  defp comment_notification_html(actor_name, actor_username, type, entry_title, entry_url, unsubscribe_url, opts) do
    frontend_url = Application.get_env(:inkwell, :frontend_url, "http://localhost:3000")
    escaped_title = escape_html(entry_title || "an entry")
    escaped_actor = escape_html(actor_name)
    escaped_username = if actor_username, do: escape_html(actor_username), else: nil
    action_text = build_notification_action_text(type)
    comment_body = opts[:comment_body]
    actor_avatar_url = opts[:actor_avatar_url]

    # Avatar: real image or fallback initial in a colored circle
    initial = String.first(actor_name || "?") |> String.upcase()

    avatar_html =
      if actor_avatar_url do
        """
        <td style="width: 48px; vertical-align: top; padding-right: 14px;">
          <img src="#{actor_avatar_url}" alt="" width="48" height="48"
               style="border-radius: 50%; border: 2px solid #e8e4de; display: block; width: 48px; height: 48px; object-fit: cover;" />
        </td>
        """
      else
        """
        <td style="width: 48px; vertical-align: top; padding-right: 14px;">
          <div style="width: 48px; height: 48px; border-radius: 50%; background: #2d4a8a; color: #fff;
                      font-size: 20px; font-weight: 600; line-height: 48px; text-align: center;
                      font-family: Georgia, serif; border: 2px solid #e8e4de;">#{initial}</div>
        </td>
        """
      end

    # Comment body preview block
    comment_block =
      if comment_body && String.trim(comment_body) != "" do
        escaped_body = escape_html(comment_body)

        """
        <div style="background: #f8f6f2; border-left: 3px solid #2d4a8a; padding: 14px 18px;
                    border-radius: 0 8px 8px 0; margin: 16px 0 20px;">
          <p style="font-family: Georgia, serif; font-style: italic; color: #4a4a4a;
                    font-size: 15px; line-height: 1.65; margin: 0;">
            &ldquo;#{escaped_body}&rdquo;
          </p>
        </div>
        """
      else
        ""
      end

    # Username display: @username for local, @user@domain for fediverse
    handle_html =
      if escaped_username do
        profile_url =
          if String.contains?(actor_username || "", "@") do
            nil
          else
            "#{frontend_url}/#{actor_username}"
          end

        if profile_url do
          """
          <a href="#{profile_url}" style="font-size: 13px; color: #8a8a8a; text-decoration: none;">@#{escaped_username}</a>
          """
        else
          """
          <span style="font-size: 13px; color: #8a8a8a;">@#{escaped_username}</span>
          """
        end
      else
        ""
      end

    """
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: Georgia, 'Times New Roman', serif; background: #faf9f6; color: #333; margin: 0; padding: 0;">
      <div style="max-width: 520px; margin: 0 auto; padding: 32px 20px;">

        <!-- Header -->
        <div style="text-align: center; margin-bottom: 24px;">
          <span style="font-size: 13px; color: #2d4a8a; letter-spacing: 0.15em; text-transform: uppercase;
                       font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;">Inkwell</span>
        </div>

        <!-- Main card -->
        <div style="background: #fff; border: 1px solid #e5e5e5; border-radius: 12px; padding: 28px; box-shadow: 0 1px 3px rgba(0,0,0,0.04);">

          <!-- Avatar + name + action row -->
          <table cellpadding="0" cellspacing="0" border="0" style="width: 100%; margin-bottom: 4px;">
            <tr>
              #{avatar_html}
              <td style="vertical-align: middle;">
                <div style="font-size: 16px; font-weight: 600; color: #1a1a1a; line-height: 1.3;">#{escaped_actor}</div>
                #{handle_html}
              </td>
            </tr>
          </table>

          <!-- Action text -->
          <p style="font-size: 15px; line-height: 1.5; color: #666; margin: 12px 0 0; padding-left: 62px;">
            #{action_text}
          </p>

          <!-- Comment body preview -->
          #{comment_block}

          <!-- Entry title callout -->
          <table cellpadding="0" cellspacing="0" border="0" style="width: 100%; margin: 20px 0;">
            <tr>
              <td style="background: #f5f3ef; border-radius: 8px; padding: 14px 18px;">
                <a href="#{entry_url}" style="text-decoration: none; color: #1a1a1a;">
                  <span style="font-size: 11px; color: #8a8a8a; text-transform: uppercase; letter-spacing: 0.08em;
                               font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; display: block; margin-bottom: 4px;">
                    On
                  </span>
                  <span style="font-size: 16px; font-weight: 600; color: #1a1a1a; font-family: Georgia, serif;">
                    #{escaped_title}
                  </span>
                </a>
              </td>
            </tr>
          </table>

          <!-- CTA button -->
          <div style="text-align: center; padding-top: 4px;">
            <a href="#{entry_url}"
               style="display: inline-block; background: #2d4a8a; color: #fff; text-decoration: none;
                      padding: 12px 32px; border-radius: 24px; font-weight: 600; font-size: 15px;
                      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;">
              View on Inkwell
            </a>
          </div>
        </div>

        <!-- Footer -->
        <div style="margin-top: 28px; font-size: 12px; color: #999; text-align: center; line-height: 1.6;">
          <p style="margin: 0 0 6px;">
            You received this because you have email notifications enabled on
            <a href="#{frontend_url}" style="color: #2d4a8a; text-decoration: none;">Inkwell</a>.
          </p>
          <p style="margin: 0;">
            <a href="#{unsubscribe_url}" style="color: #999; text-decoration: underline;">Unsubscribe from email notifications</a>
          </p>
        </div>

      </div>
    </body>
    </html>
    """
  end

  # Short action text without the actor name (actor shown separately above)
  defp build_notification_action_text("comment"), do: "commented on your entry"
  defp build_notification_action_text("reply"), do: "replied to your comment"
  defp build_notification_action_text("mention"), do: "mentioned you"
  defp build_notification_action_text("feedback_mention"), do: "mentioned you on the roadmap"
  defp build_notification_action_text("poll_mention"), do: "mentioned you in a poll comment"
  defp build_notification_action_text("circle_mention"), do: "mentioned you in a circle discussion"
  defp build_notification_action_text(_), do: "interacted with your content"

  defp invite_html(inviter, inviter_name, invite_url, message) do
    api_url = Application.get_env(:inkwell, :api_url, "http://localhost:4000")
    avatar_url = "#{api_url}/api/avatars/#{inviter.username}"
    escaped_name = escape_html(inviter_name)
    escaped_username = escape_html(inviter.username)

    message_block =
      if message && String.trim(message) != "" do
        escaped_message = escape_html(message)
        """
        <div style="background: #f5f0e6; border-left: 3px solid #2d4a8a; padding: 16px 20px; margin: 24px 0; border-radius: 0 8px 8px 0;">
          <p style="font-family: Georgia, serif; font-style: italic; color: #4a4a4a; font-size: 15px; line-height: 1.6; margin: 0;">
            &ldquo;#{escaped_message}&rdquo;
          </p>
        </div>
        """
      else
        ""
      end

    """
    <!DOCTYPE html>
    <html>
    <body style="font-family: Georgia, serif; background: #faf9f6; color: #333; padding: 40px 20px; margin: 0;">
      <div style="max-width: 460px; margin: 0 auto; background: #fff; border-radius: 12px; padding: 40px; border: 1px solid #e8e4de;">
        <div style="text-align: center; margin-bottom: 32px;">
          <p style="font-family: Georgia, serif; font-size: 14px; color: #2d4a8a; letter-spacing: 0.1em; text-transform: uppercase; margin: 0 0 8px 0;">Inkwell</p>
          <h1 style="font-family: Georgia, serif; font-size: 22px; color: #2d4a8a; margin: 0 0 12px 0; font-weight: normal;">
            You&rsquo;ve received a sealed letter
          </h1>
          <hr style="border: none; border-top: 1px solid #e8e4de; margin: 0 80px; position: relative;" />
        </div>

        <div style="text-align: center; margin-bottom: 24px;">
          <img src="#{avatar_url}" alt="" width="48" height="48"
               style="border-radius: 50%; display: inline-block; vertical-align: middle; margin-right: 12px;" />
          <p style="font-size: 16px; color: #333; margin: 12px 0 0 0;">
            <strong>@#{escaped_username}</strong> invites you to join Inkwell
          </p>
        </div>

        #{message_block}

        <p style="font-size: 15px; color: #666; line-height: 1.6; text-align: center; margin-bottom: 32px;">
          Inkwell is a social journal &mdash; a place to write, share, and connect on the open social web. No algorithms, no ads, your space.
        </p>

        <div style="text-align: center; margin-bottom: 32px;">
          <a href="#{invite_url}"
             style="display: inline-block; background: #2d4a8a; color: #fff; text-decoration: none;
                    padding: 14px 32px; border-radius: 24px; font-weight: 600; font-size: 16px;
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;">
            Break the seal &amp; join
          </a>
        </div>

        <p style="color: #999; font-size: 12px; text-align: center; line-height: 1.5; margin-top: 24px;">
          Sent by @#{escaped_username} via Inkwell. This link expires in 30 days.<br/>
          If you don&rsquo;t know #{escaped_name}, you can safely ignore this.
        </p>
      </div>
    </body>
    </html>
    """
  end

  defp user_warning_html(target, _issuer, warning) do
    frontend_url = Application.get_env(:inkwell, :frontend_url, "http://localhost:3000")
    threshold = Inkwell.Moderation.auto_block_threshold()
    reason_label = warning_reason_label(warning.reason)
    target_name = escape_html(target.display_name || target.username)

    # Strike banner — colour shifts by severity
    strike_color =
      cond do
        warning.escalated_to_block -> "#b00020"
        warning.strike_number >= threshold - 1 -> "#b97b00"
        true -> "#2d4a8a"
      end

    heading =
      if warning.escalated_to_block do
        "Your account has been suspended"
      else
        "A formal warning from Inkwell"
      end

    lead =
      if warning.escalated_to_block do
        """
        <p style="font-size: 15px; color: #444; line-height: 1.7; margin: 0 0 16px 0;">
          Hi #{target_name},
        </p>
        <p style="font-size: 15px; color: #444; line-height: 1.7; margin: 0 0 16px 0;">
          After <strong>#{warning.strike_number}</strong> violations of our Community Guidelines,
          your Inkwell account has been suspended. You can no longer sign in or post content.
        </p>
        """
      else
        """
        <p style="font-size: 15px; color: #444; line-height: 1.7; margin: 0 0 16px 0;">
          Hi #{target_name},
        </p>
        <p style="font-size: 15px; color: #444; line-height: 1.7; margin: 0 0 16px 0;">
          This is a formal warning that content you posted on Inkwell violates our
          Community Guidelines. No action is required from you right now, but please
          read the note below carefully.
        </p>
        """
      end

    details_block =
      if warning.details && String.trim(warning.details) != "" do
        """
        <div style="background: #f5f0e6; border-left: 3px solid #{strike_color}; padding: 16px 20px; margin: 16px 0 24px 0; border-radius: 0 8px 8px 0;">
          <p style="font-family: Georgia, serif; color: #4a4a4a; font-size: 14px; line-height: 1.6; margin: 0; white-space: pre-wrap;">#{escape_html(warning.details)}</p>
        </div>
        """
      else
        ""
      end

    footer_text =
      if warning.escalated_to_block do
        """
        <p style="font-size: 13px; color: #666; line-height: 1.6; margin: 24px 0 0 0;">
          You may appeal this decision by replying to this email or writing to
          <a href="mailto:#{Inkwell.Instance.contact_email()}" style="color: #2d4a8a;">#{Inkwell.Instance.contact_email()}</a>.
          We're human too and we'd rather have a conversation than make a mistake.
        </p>
        """
      else
        """
        <p style="font-size: 13px; color: #666; line-height: 1.6; margin: 24px 0 0 0;">
          Our enforcement is graduated: a friendly reminder, then a formal warning, then
          suspension. If you accumulate <strong>#{threshold}</strong> warnings your
          account will be automatically suspended. If you believe this warning was issued
          in error, reply to this email or write to
          <a href="mailto:#{Inkwell.Instance.contact_email()}" style="color: #2d4a8a;">#{Inkwell.Instance.contact_email()}</a>.
        </p>
        """
      end

    """
    <!DOCTYPE html>
    <html>
    <body style="font-family: Georgia, serif; background: #faf9f6; color: #333; padding: 40px 20px; margin: 0;">
      <div style="max-width: 560px; margin: 0 auto; background: #fff; border-radius: 12px; padding: 40px; border: 1px solid #e8e4de;">
        <div style="text-align: center; margin-bottom: 24px;">
          <p style="font-family: Georgia, serif; font-size: 14px; color: #2d4a8a; letter-spacing: 0.1em; text-transform: uppercase; margin: 0 0 8px 0;">Inkwell</p>
          <h1 style="font-family: Georgia, serif; font-size: 22px; color: #{strike_color}; margin: 0 0 12px 0; font-weight: normal;">
            #{heading}
          </h1>
          <hr style="border: none; border-top: 1px solid #e8e4de; margin: 0 80px;" />
        </div>

        <div style="background: #{strike_color}; color: #fff; padding: 12px 20px; border-radius: 8px; text-align: center; margin-bottom: 24px;">
          <p style="margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size: 13px; letter-spacing: 0.05em; text-transform: uppercase; font-weight: 600;">
            Strike #{warning.strike_number} of #{threshold} &middot; #{reason_label}
          </p>
        </div>

        #{lead}

        #{details_block}

        <div style="text-align: center; margin: 32px 0;">
          <a href="#{frontend_url}/guidelines"
             style="display: inline-block; background: #2d4a8a; color: #fff; text-decoration: none;
                    padding: 12px 28px; border-radius: 24px; font-weight: 600; font-size: 15px;
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;">
            Read the Community Guidelines
          </a>
        </div>

        #{footer_text}
      </div>
    </body>
    </html>
    """
  end

  defp warning_reason_label("spam"), do: "Spam"
  defp warning_reason_label("harassment"), do: "Harassment"
  defp warning_reason_label("hate_speech"), do: "Hate speech"
  defp warning_reason_label("unlabeled_sensitive"), do: "Unlabeled sensitive content"
  defp warning_reason_label("csam_illegal"), do: "Prohibited content"
  defp warning_reason_label(other) when is_binary(other), do: String.capitalize(other)
  defp warning_reason_label(_), do: "Community Guidelines violation"
end
