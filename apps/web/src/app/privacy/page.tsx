import type { Metadata } from "next";
import Link from "next/link";
import { getSite } from "@/lib/site";
import { OperatorPolicy } from "@/components/operator-policy";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Inkwell Privacy Policy — how we collect, use, and protect your data.",
  openGraph: {
    title: "Privacy Policy — Inkwell",
    description: "How Inkwell collects, uses, and protects your data.",
    url: "/privacy",
  },
  alternates: { canonical: "/privacy" },
};

export default async function PrivacyPage() {
  // inkwell.social's own policy; a self-hosted server publishes its own.
  if (getSite().selfHosted) return <OperatorPolicy kind="privacy" />;

  return (
    <main
      className="mx-auto max-w-3xl px-4 py-12"
      style={{ color: "var(--foreground)" }}
    >
      <h1
        className="text-3xl font-bold mb-2"
        style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}
      >
        Privacy Policy
      </h1>
      <p className="text-sm mb-10" style={{ color: "var(--muted)" }}>
        Last Updated: December 29, 2026
      </p>

      <div className="prose-legal flex flex-col gap-8 text-base leading-relaxed">
        <p>
          This Privacy Policy describes how Inkwell Social LLC (&ldquo;Inkwell,&rdquo; &ldquo;we,&rdquo; &ldquo;us,&rdquo;
          or &ldquo;our&rdquo;) collects, uses, shares, and protects your personal information when you use Inkwell at
          inkwell.social, our mobile apps, and all related services (the &ldquo;Service&rdquo;).
        </p>
        <p>
          We are committed to transparency about our data practices. If you have questions about this policy, please
          contact us at{" "}
          <a href="mailto:hello@inkwell.social" className="underline underline-offset-2" style={{ color: "var(--accent)" }}>
            hello@inkwell.social
          </a>.
        </p>

        {/* 1. Information We Collect */}
        <section>
          <h2
            className="text-xl font-semibold mb-3"
            style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}
          >
            1. Information We Collect
          </h2>

          <h3 className="font-semibold mt-4 mb-2">1.1 Information You Provide</h3>
          <ul className="list-disc pl-6 flex flex-col gap-3">
            <li>
              <strong>Account information:</strong> When you create an account, we collect your email address, username,
              and display name.
            </li>
            <li>
              <strong>Journal content:</strong> The entries, footnotes, letters, and other content you create on the
              Service, including associated details such as mood, music, location, and timestamps. Letters are private
              between you and the people you write to, but they are stored on our servers like everything else.
            </li>
            <li>
              <strong>Stamps:</strong> When you send a stamp, we store which stamp, the day, and any note you write
              on it. Other readers see the stamp and its date; only the writer you sent it to sees that it was you
              and what you wrote.
            </li>
            <li>
              <strong>Profile information:</strong> Any optional information you add to your profile, including biography
              text, avatar images, and custom CSS/HTML profile themes.
            </li>
            <li>
              <strong>Payment information:</strong> If you pay for Inkwell Plus, become a Founding Member, or give a
              gift, your payment is handled by Square (on the website), Google Play (in the Android app) or Apple's App
              Store (in the iPhone app). We receive
              limited information such as the name and email on the payment, the plan, payment dates and status, and
              for card payments the card brand and last four digits. We never receive or store full card numbers.
            </li>
            <li>
              <strong>Communications:</strong> If you contact us for support, we collect the contents of your messages and
              any attachments.
            </li>
            <li>
              <strong>API keys:</strong> If you create API keys for programmatic access, we store a cryptographic hash of
              each key along with a short prefix for identification, usage metadata (last used timestamp), and the
              permissions you selected. The full API key is shown only once at creation and is not stored by Inkwell.
            </li>
            <li>
              <strong>Linked Mastodon and Bluesky accounts:</strong> If you sign in with, or link, a Mastodon, other
              fediverse or Bluesky account, we store that account&apos;s address, display name and picture, and the access
              token its server gives us (for Bluesky, also a signing key for that sign-in, kept encrypted). We use them only
              to sign you in and, if you turn it on, to post the entries you choose to share. We also read the
              account&apos;s public age and post and follower counts when you connect it, to help tell real people from
              spam accounts. Unlinking the account or deleting your Inkwell account deletes all of this, and for
              Bluesky we ask its server to end the sign-in too.
            </li>
            <li>
              <strong>Push notifications:</strong> If you turn on notifications in your browser or the Android app, we
              store the address your browser or phone gives us for delivering them (and, for the app, which sign-in it
              belongs to). Turning notifications off or signing out removes it.
            </li>
            <li>
              <strong>Custom domain configuration:</strong> If you connect a custom domain to your profile (Plus
              feature), we store the domain name you provide, its verification status, and timestamps related to DNS
              verification and TLS certificate provisioning.
            </li>
          </ul>

          <h3 className="font-semibold mt-4 mb-2">1.2 Information Collected Automatically</h3>
          <ul className="list-disc pl-6 flex flex-col gap-3">
            <li>
              <strong>Log data:</strong> When you use the Service, our servers automatically record information including
              your IP address, browser type and version, operating system, referring URL, pages visited, and timestamps.
            </li>
            <li>
              <strong>Device information:</strong> We collect basic information about the device you use to access the
              Service, including device type and browser type, as part of standard server log data.
            </li>
            <li>
              <strong>Cookies and similar technologies:</strong> We use essential cookies to maintain your session and
              preferences. See Section 8 for more details.
            </li>
            <li>
              <strong>Reader counts:</strong> When you have an entry on screen for about ten seconds, on its own page
              or in the Feed or Explore, your browser tells Inkwell it was read, along with the address of the site
              that linked you there (if any). To count each
              reader once a day, we briefly keep a one-way hash of your IP address and browser type combined with a
              random value that is replaced every day and never stored. We save only daily totals per entry and the
              linking site&apos;s name, never your IP address or anything that identifies you, and no cookie is set.
              Writers see these totals for their own entries.
            </li>
            <li>
              <strong>What you tell us during setup:</strong> When you first set up your account you can pick what
              you&apos;re into and what you came for. Both are optional. We save your picks on your account and use
              them to suggest writers, to offer a first thing to write, and to point you at parts of Inkwell you might
              like. Writers who picked the same thing may be suggested to each other, with a line such as
              &ldquo;Also into books&rdquo;. We also save the furthest screen of setup you reached, so you can carry on
              where you stopped and so we can see where setup loses people.
            </li>
            <li>
              <strong>Which features get used:</strong> So we know which parts of Inkwell people use (and can retire the
              ones nobody does), we count uses of features that don&apos;t otherwise leave a record, like opening the
              Gazette, the Feed, Explore&apos;s tabs, the stamp album, translating a post, or arranging your page. For
              each feature we save daily totals (members, signed-out visitors and uses), and for signed-in members the
              first and last day they used it and on how many days. We don&apos;t record what you read, search for or
              write, or the order you do things in. Signed-out visitors are counted once a day the same way
              as reader counts: a one-way hash of the IP address and browser type with a daily random value, kept only
              in memory until the day ends; their IP address is never stored. Your browser remembers which features it
              has already reported today so it reports each only once. Only Inkwell&apos;s administrators see these
              numbers, including which members used a feature, so we can ask the people who use something what they
              think of it. The per-member record is deleted with your account.
            </li>
            <li>
              <strong>New Year page:</strong> What you write on the slips you let go of stays in your browser&rsquo;s memory
              and is never sent to us or stored anywhere. The rest of what you write is kept in your browser until you
              finish, and is then saved as a private entry in your journal. If you ask us to bring it back on December 31,
              we save that choice. A birthday entered to work out your number for the year is used on the page and not
              saved or sent.
            </li>
            <li>
              <strong>Birth chart:</strong> If you make a birth chart, it is worked out in your browser. The birth
              date, time and place you type are not sent to Inkwell. What we save is the result: where the Sun, Moon
              and planets stood, and the rising point and houses if you gave a time. Those positions belong to one
              moment, so someone holding them could work back to your birth date and time and roughly where you were
              born, and we treat them as personal information. Only you can see your chart. If you choose to show a
              card on your page, it carries sign names and a Life Path number, never positions. If you start an entry or a
              sticky from your chart, it remembers which part of the chart it was about (Mars, say, or a chapter), so
              you can find it again on the chart page; it does not record a sign, a position or a date, and nobody
              else can list entries that way. The film, the time bar
              and the dated cycles on the chart page are worked out on your own device from the saved positions. You
              can delete your chart from its page at any time, it is included in your data export, and it is deleted
              with your account.
            </li>
          </ul>

          <h3 className="font-semibold mt-4 mb-2">1.3 Information from Federation</h3>
          <p>
            When people on other ActivityPub-compatible platforms or on Bluesky interact with Inkwell (for example, by
            following an Inkwell writer, replying to an entry, or sending a letter), we receive profile information and
            content from their servers, including usernames, display names, profile pictures, and message content.
          </p>
        </section>

        {/* 2. How We Use Your Information */}
        <section>
          <h2
            className="text-xl font-semibold mb-3"
            style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}
          >
            2. How We Use Your Information
          </h2>
          <p>We use the information we collect for the following purposes:</p>

          <div className="mt-4 rounded-xl border overflow-hidden" style={{ borderColor: "var(--border)" }}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[480px]">
                <thead>
                  <tr style={{ background: "var(--surface)" }}>
                    <th className="text-left px-4 py-2.5 font-semibold border-b" style={{ borderColor: "var(--border)", width: "30%" }}>Purpose</th>
                    <th className="text-left px-4 py-2.5 font-semibold border-b" style={{ borderColor: "var(--border)" }}>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["Provide the Service", "To operate, maintain, and deliver Inkwell\u2019s features, including hosting and displaying your journal entries, managing your account, and facilitating federation."],
                    ["Process payments", "To process Inkwell Plus subscriptions, Founding Memberships, and one-time gifts through our payment processors."],
                    ["Communicate with you", "To send service-related notifications (e.g., account verification, security alerts, billing confirmations) and respond to support inquiries."],
                    ["Improve the Service", "To analyze usage patterns, troubleshoot issues, and improve the performance and reliability of the platform."],
                    ["Enforce our Terms", "To detect and prevent abuse, spam, fraud, and violations of our Terms of Service and Acceptable Use Policy."],
                    ["Legal compliance", "To comply with applicable legal obligations, legal processes, or enforceable governmental requests."],
                  ].map(([purpose, desc]) => (
                    <tr key={purpose} className="border-b last:border-b-0" style={{ borderColor: "var(--border)" }}>
                      <td className="px-4 py-2.5 font-medium align-top">{purpose}</td>
                      <td className="px-4 py-2.5" style={{ color: "var(--muted)" }}>{desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 rounded-xl border p-4" style={{ borderColor: "var(--accent)", background: "var(--accent-light)" }}>
            <p className="font-semibold text-sm mb-1" style={{ color: "var(--accent)" }}>What we do NOT do:</p>
            <ul className="text-sm flex flex-col gap-1" style={{ color: "var(--accent)" }}>
              <li>Inkwell does not sell your personal information to third parties.</li>
              <li>Inkwell does not use your data for targeted advertising.</li>
              <li>Inkwell does not use algorithmic profiling to curate your feed.</li>
              <li>Inkwell does not sell, license, or provide your content to AI companies for model training.</li>
              <li>There are no ads on Inkwell.</li>
            </ul>
          </div>
        </section>

        {/* 3. How We Share Your Information */}
        <section>
          <h2
            className="text-xl font-semibold mb-3"
            style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}
          >
            3. How We Share Your Information
          </h2>
          <ul className="list-disc pl-6 flex flex-col gap-3">
            <li>
              <strong>Federation (ActivityPub):</strong> When you publish content with public or federated visibility,
              your content, username, display name, and avatar are shared with other servers in the ActivityPub network.
              This is a core function of the Service and is necessary for federation to work. Content marked as
              friends-only, private, circle-only, or using custom filters is not federated. If you turn on sharing to
              Bluesky, your public entries are also sent to Bluesky (through the Bridgy Fed bridge or your own Bluesky
              account).
            </li>
            <li>
              <strong>Payment processors:</strong> We share the billing information needed to take payments with Square
              (website payments), Google Play (purchases in the Android app) and Apple (purchases in the iPhone app).
            </li>
            <li>
              <strong>Hosting and infrastructure providers:</strong> Your data is stored on and processed by servers
              operated by Fly.io (application hosting, database, and TLS certificate provisioning for custom domains),
              Tigris (storage for uploaded images), Cloudflare (DNS and email routing), Resend (sending email), Google
              Firebase (delivering notifications to the Android app), DeepL (translating a post or comment when you ask
              for a translation), and Postmark (receiving posts sent by email, if you use Post by Email). Our team also
              receives internal alerts through Slack about events such as new payments and moderation reports, which
              may include a username. These providers process data on our behalf under their own data processing
              terms.
            </li>
            <li>
              <strong>Legal requirements:</strong> We will only disclose your information to law enforcement or government
              authorities when compelled by a valid court order, warrant, or other legally binding judicial process. We do
              not voluntarily disclose user data in response to informal requests, subpoenas without judicial oversight, or
              &ldquo;good faith&rdquo; requests from law enforcement. Any disclosure will be limited to the narrowest scope
              required by the specific legal instrument. See Section 6 for our full Law Enforcement Request policy.
            </li>
            <li>
              <strong>Business transfers:</strong> In the event of a merger, acquisition, reorganization, or sale of
              assets, your information may be transferred to the acquiring entity. We will provide notice of any such
              transfer and any choices you may have regarding your information.
            </li>
            <li>
              <strong>AI and machine learning:</strong> We do not share, sell, license, or otherwise provide your
              content to any third party for the purpose of training artificial intelligence or machine learning models.
              We actively block known AI training crawlers from accessing user content via{" "}
              <code className="text-sm">robots.txt</code> and monitor for unauthorized scraping. For more details, see
              our <Link href="/ai" className="underline underline-offset-2" style={{ color: "var(--accent)" }}>AI Policy</Link>.
            </li>
          </ul>
        </section>

        {/* 4. Data Retention */}
        <section>
          <h2
            className="text-xl font-semibold mb-3"
            style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}
          >
            4. Data Retention
          </h2>
          <p>
            We retain your data only as long as necessary to provide our services. Here&apos;s how long we keep different
            types of information:
          </p>
          <ul className="list-disc pl-6 mt-3 flex flex-col gap-3">
            <li>
              <strong>Account Data.</strong> Your profile information, journal entries, and other content are retained for
              as long as your account is active. You may delete individual entries at any time, and they are removed
              immediately.
            </li>
            <li>
              <strong>Sessions.</strong> Login sessions expire after 90 days of inactivity. If you use Inkwell regularly,
              your session renews automatically. Sign-in links expire after 30 minutes and can only be used once.
            </li>
            <li>
              <strong>Notifications.</strong> Read notifications are automatically deleted after 90 days. Unread
              notifications are retained until you read or dismiss them.
            </li>
            <li>
              <strong>Drafts.</strong> Drafts are kept until you delete them. Drafts with nothing in them (no title,
              text or pictures) are automatically cleared after 30 days.
            </li>
            <li>
              <strong>Uploaded Images.</strong> Images uploaded to journal entries that are not included in any entry are
              automatically deleted after 24 hours.
            </li>
            <li>
              <strong>Account Deletion.</strong> You may delete your account at any time from your Settings page. When you
              delete your account, we immediately and permanently delete your profile, journal entries, images,
              relationships, notifications, and all other personal data, cancel any Plus subscription, and ask other
              servers that received your public posts to delete them. Community contributions such as roadmap posts and
              comments are preserved in an anonymized form with no personally identifiable information attached.
            </li>
            <li>
              <strong>API Keys.</strong> API keys remain active until you revoke them or they reach their optional expiration
              date. Revoked keys are permanently deleted after 90 days. All API keys are immediately deleted when you delete
              your account.
            </li>
            <li>
              <strong>Automated Cleanup.</strong> We run automated processes daily to remove expired sessions, orphaned
              files, old notifications, empty drafts, and revoked API keys in accordance with the retention periods
              described above.
            </li>
          </ul>
        </section>

        {/* 5. Your Rights and Choices */}
        <section>
          <h2
            className="text-xl font-semibold mb-3"
            style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}
          >
            5. Your Rights and Choices
          </h2>

          <h3 className="font-semibold mt-4 mb-2">5.1 All Users</h3>
          <ul className="list-disc pl-6 flex flex-col gap-3">
            <li>
              <strong>Access and correction:</strong> You can access and update your account information at any time
              through your account settings.
            </li>
            <li>
              <strong>Deletion:</strong> You can delete individual entries and comments, or delete your entire account
              through your account settings.
            </li>
            <li>
              <strong>Data export:</strong> You can export your journal entries, comments, profile data, and account
              information in a standard, machine-readable format through your account settings.
            </li>
            <li>
              <strong>Privacy controls:</strong> You can control the visibility of each journal entry (public,
              friends-only, private, circle members only, or custom friend filters).
            </li>
            <li>
              <strong>Newsletter subscriptions:</strong> If you subscribe to a writer&apos;s newsletter, you can
              unsubscribe at any time via the one-click unsubscribe link included in every newsletter email. Inkwell
              also sends optional emails about activity on your account (footnotes, mentions, unread letters) and may
              send a weekly email of new entries from writers you follow; each can be turned off in Settings → Notifications
              or with the link in the email. Service-critical emails (such as magic link sign-in and account security
              alerts) cannot be opted out of.
            </li>
          </ul>

          <h3 className="font-semibold mt-4 mb-2">5.2 European Economic Area (EEA) and UK Users (GDPR)</h3>
          <p>
            If you are located in the EEA or the United Kingdom, you have additional rights under the General Data
            Protection Regulation (GDPR), including:
          </p>
          <ul className="list-disc pl-6 mt-3 flex flex-col gap-3">
            <li>
              <strong>Legal basis for processing:</strong> We process your personal data based on: (a) your consent
              (e.g., when you create an account); (b) the performance of our contract with you (the Terms of Service);
              (c) our legitimate interests in operating and improving the Service; and (d) compliance with legal
              obligations.
            </li>
            <li>
              <strong>Right to access:</strong> You have the right to request a copy of the personal data we hold about
              you.
            </li>
            <li>
              <strong>Right to rectification:</strong> You have the right to request correction of inaccurate personal
              data.
            </li>
            <li>
              <strong>Right to erasure:</strong> You have the right to request deletion of your personal data, subject to
              certain exceptions.
            </li>
            <li>
              <strong>Right to restrict processing:</strong> You have the right to request that we limit the processing of
              your personal data in certain circumstances.
            </li>
            <li>
              <strong>Right to data portability:</strong> You have the right to receive your personal data in a
              structured, commonly used, machine-readable format.
            </li>
            <li>
              <strong>Right to object:</strong> You have the right to object to our processing of your personal data based
              on our legitimate interests.
            </li>
            <li>
              <strong>Right to lodge a complaint:</strong> You have the right to lodge a complaint with your local data
              protection supervisory authority.
            </li>
          </ul>
          <p className="mt-3">
            To exercise any of these rights, please contact us at{" "}
            <a href="mailto:hello@inkwell.social" className="underline underline-offset-2" style={{ color: "var(--accent)" }}>
              hello@inkwell.social
            </a>. We will respond to your request within 30 days.
          </p>

          <h3 className="font-semibold mt-4 mb-2">5.3 California Users (CCPA/CPRA)</h3>
          <p>
            If you are a California resident, the California Consumer Privacy Act (CCPA), as amended by the California
            Privacy Rights Act (CPRA), provides you with additional rights:
          </p>
          <ul className="list-disc pl-6 mt-3 flex flex-col gap-3">
            <li>
              <strong>Right to know:</strong> You have the right to request information about the categories and specific
              pieces of personal information we have collected about you.
            </li>
            <li>
              <strong>Right to delete:</strong> You have the right to request deletion of your personal information,
              subject to certain exceptions.
            </li>
            <li>
              <strong>Right to correct:</strong> You have the right to request correction of inaccurate personal
              information.
            </li>
            <li>
              <strong>Right to opt out of sale/sharing:</strong> Inkwell does not sell your personal information and does
              not share it for cross-context behavioral advertising purposes.
            </li>
            <li>
              <strong>Non-discrimination:</strong> We will not discriminate against you for exercising your privacy
              rights.
            </li>
          </ul>
          <p className="mt-3">
            To exercise your rights, contact us at{" "}
            <a href="mailto:hello@inkwell.social" className="underline underline-offset-2" style={{ color: "var(--accent)" }}>
              hello@inkwell.social
            </a>.
          </p>
        </section>

        {/* 6. Law Enforcement and Government Requests */}
        <section>
          <h2
            className="text-xl font-semibold mb-3"
            style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}
          >
            6. Law Enforcement and Government Requests
          </h2>
          <p>
            Inkwell is committed to protecting the privacy of its users. We have adopted the following principles
            for handling law enforcement and government requests for user data:
          </p>

          <h3 className="font-semibold mt-4 mb-2">6.1 Warrant Requirement</h3>
          <p>
            We require a valid warrant issued by a judge, or equivalent judicial authorization, before disclosing the
            content of any user&apos;s journal entries, private messages, drafts, or other non-public content. We do not
            treat subpoenas (which do not require judicial approval) as sufficient legal basis to disclose content data.
            For non-content data (such as basic account information or IP address logs), we require at minimum a valid
            subpoena or court order.
          </p>

          <h3 className="font-semibold mt-4 mb-2">6.2 User Notification</h3>
          <p>
            When we receive a legal request for your data, we will notify you before disclosing any information so that
            you have the opportunity to challenge the request, unless we are legally prohibited from doing so (for
            example, by a court-issued gag order or nondisclosure order under 18 U.S.C. &sect; 2705). If we are
            initially prohibited from notifying you, we will notify you as soon as the prohibition is lifted or expires.
          </p>

          <h3 className="font-semibold mt-4 mb-2">6.3 Narrow Scope</h3>
          <p>
            We will carefully review every request to ensure it is legally valid, properly scoped, and specific. We will
            resist requests that are overly broad, vague, or otherwise inappropriate. Any disclosure will be limited to
            the narrowest set of data required by the specific legal instrument.
          </p>

          <h3 className="font-semibold mt-4 mb-2">6.4 Transparency</h3>
          <p>
            We may publish periodic transparency reports summarizing the number and types of government requests we
            receive and how we respond to them. These reports will not include information that identifies individual
            users.
          </p>
        </section>

        {/* 7. Data Security */}
        <section>
          <h2
            className="text-xl font-semibold mb-3"
            style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}
          >
            7. Data Security
          </h2>
          <p>
            We implement reasonable technical and organizational measures to protect your personal information, including
            encryption of data in transit (TLS/HTTPS), cryptographically random authentication tokens, rate limiting on
            sensitive endpoints, and access controls on our infrastructure. Inkwell uses passwordless authentication
            (magic link email), so no passwords are stored.
          </p>
          <p className="mt-3">
            However, no method of transmission over the internet or electronic storage is completely secure. We cannot
            guarantee the absolute security of your information. If we become aware of a security breach that affects your
            personal data, we will notify you and applicable authorities as required by law.
          </p>
        </section>

        {/* 8. Cookies and Similar Technologies */}
        <section>
          <h2
            className="text-xl font-semibold mb-3"
            style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}
          >
            8. Cookies and Similar Technologies
          </h2>
          <p>Inkwell uses the following types of cookies:</p>
          <ul className="list-disc pl-6 mt-3 flex flex-col gap-3">
            <li>
              <strong>Essential cookies:</strong> These are required for the Service to function, including session
              management and authentication. These cookies cannot be disabled.
            </li>
            <li>
              <strong>Preference cookies:</strong> These remember your settings and preferences (such as theme or display
              preferences).
            </li>
            <li>
              <strong>Signup source cookie:</strong> If you aren&apos;t signed in, the first page you visit sets one
              first-party cookie recording the website that linked you here (the site&apos;s name only, not the full
              address), any <code>ref</code> tag in the link, and which Inkwell page you landed on. If you create an
              account, we save those three things with it so we can tell which places bring people to Inkwell, then
              delete the cookie. It expires after 60 days, isn&apos;t shared with anyone, and isn&apos;t used for
              advertising. The optional &ldquo;How did you find Inkwell?&rdquo; question during signup is stored the
              same way, and so is whether you created your account in the Inkwell iPhone or Android app. Only
              Inkwell&apos;s admins can see any of it.
            </li>
          </ul>
          <p className="mt-3">
            Inkwell does not use advertising cookies or tracking pixels. We do not participate in third-party ad networks.
          </p>
        </section>

        {/* 9. Children's Privacy */}
        <section>
          <h2
            className="text-xl font-semibold mb-3"
            style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}
          >
            9. Children&apos;s Privacy
          </h2>
          <p>
            The Service is not directed to children under the age of 16. We do not knowingly collect personal information
            from children under 16. If we become aware that we have collected personal information from a child under 16
            without verification of parental consent, we will take steps to delete that information.
          </p>
          <p className="mt-3">
            If you believe we may have collected information from a child under 16, please contact us at{" "}
            <a href="mailto:hello@inkwell.social" className="underline underline-offset-2" style={{ color: "var(--accent)" }}>
              hello@inkwell.social
            </a>.
          </p>
        </section>

        {/* 10. International Data Transfers */}
        <section>
          <h2
            className="text-xl font-semibold mb-3"
            style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}
          >
            10. International Data Transfers
          </h2>
          <p>
            Inkwell&apos;s servers are located in Chicago, IL, USA, and uploaded images are stored with Tigris, which
            may keep copies in more than one region. If you access the Service from outside this
            jurisdiction, your information may be transferred to, stored, and processed in a country that may not provide
            the same level of data protection as your jurisdiction.
          </p>
        </section>

        {/* 11. Third-Party Links and Federated Content */}
        <section>
          <h2
            className="text-xl font-semibold mb-3"
            style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}
          >
            11. Third-Party Links and Federated Content
          </h2>
          <p>
            The Service may contain links to third-party websites or display content from federated servers. This Privacy
            Policy does not apply to third-party services. We encourage you to review the privacy policies of any
            third-party services you interact with.
          </p>
        </section>

        {/* 12. Changes to This Privacy Policy */}
        <section>
          <h2
            className="text-xl font-semibold mb-3"
            style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}
          >
            12. Changes to This Privacy Policy
          </h2>
          <p>
            We may update this Privacy Policy from time to time. If we make material changes, we will notify you by
            posting a notice on the Service and, where possible, by email at least 14 days before the changes take effect.
          </p>
          <p className="mt-3">
            We encourage you to review this Privacy Policy periodically. The &ldquo;Last Updated&rdquo; date at the top
            of this policy indicates when it was most recently revised.
          </p>
        </section>

        {/* 13. Contact Us */}
        <section>
          <h2
            className="text-xl font-semibold mb-3"
            style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}
          >
            13. Contact Us
          </h2>
          <p>
            If you have questions, concerns, or requests regarding this Privacy Policy or our data practices, please
            contact us at:
          </p>
          <p className="mt-3">
            <strong>Inkwell Social LLC</strong><br />
            Email:{" "}
            <a href="mailto:hello@inkwell.social" className="underline underline-offset-2" style={{ color: "var(--accent)" }}>
              hello@inkwell.social
            </a><br />
            Address: 7625 Station St, Indianapolis, IN 46240
          </p>
        </section>

        {/* Cross-link */}
        <p className="text-sm pt-4 border-t" style={{ borderColor: "var(--border)", color: "var(--muted)" }}>
          See also: <Link href="/terms" className="underline underline-offset-2" style={{ color: "var(--accent)" }}>Terms of Service</Link>
        </p>
      </div>
    </main>
  );
}
