import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { getSite } from "@/lib/site";
import { OperatorPolicy } from "@/components/operator-policy";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Inkwell Terms of Service — the rules that govern your use of the platform.",
  openGraph: {
    title: "Terms of Service — Inkwell",
    description: "The rules that govern your use of Inkwell.",
    url: "/terms",
  },
  alternates: { canonical: "/terms" },
};

const ADDRESS = "7625 Station St, Indianapolis, IN 46240";

const linkStyle = { color: "var(--accent)" };

function Mail() {
  return (
    <a href="mailto:hello@inkwell.social" className="underline underline-offset-2" style={linkStyle}>
      hello@inkwell.social
    </a>
  );
}

function A({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="underline underline-offset-2" style={linkStyle}>
      {children}
    </Link>
  );
}

function H2({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-xl font-semibold mb-3" style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}>
      {children}
    </h2>
  );
}

function H3({ children }: { children: ReactNode }) {
  return <h3 className="font-semibold mt-5 mb-2">{children}</h3>;
}

export default async function TermsPage() {
  // inkwell.social's own policy; a self-hosted server publishes its own.
  if (getSite().selfHosted) return <OperatorPolicy kind="terms" />;

  return (
    <main className="mx-auto max-w-3xl px-4 py-12" style={{ color: "var(--foreground)" }}>
      <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}>
        Terms of Service
      </h1>
      <p className="text-sm mb-10" style={{ color: "var(--muted)" }}>
        Last Updated: December 1, 2026
      </p>

      <div className="prose-legal flex flex-col gap-8 text-base leading-relaxed">
        <p>
          Welcome to Inkwell (&ldquo;Inkwell,&rdquo; &ldquo;we,&rdquo; &ldquo;us,&rdquo; or &ldquo;our&rdquo;).
          Inkwell is a federated social journaling platform operated by Inkwell Social LLC, an Indiana limited
          liability company. These Terms of Service (&ldquo;Terms&rdquo;) govern your access to and use of Inkwell,
          including our website at inkwell.social, our mobile apps, and all related services (together, the
          &ldquo;Service&rdquo;).
        </p>
        <p>
          By creating an account or using the Service, you agree to these Terms and to our{" "}
          <A href="/privacy">Privacy Policy</A> and <A href="/guidelines">Community Guidelines</A>. If you do not
          agree, please do not use the Service.
        </p>

        {/* 1. Eligibility */}
        <section>
          <H2>1. Eligibility</H2>
          <p>
            You must be at least 16 years old to use the Service. If you are under 18 (or the age of majority where you
            live), you confirm that a parent or legal guardian has reviewed and agreed to these Terms on your behalf.
          </p>
          <p className="mt-3">
            By using the Service, you confirm that you are able to enter into a binding agreement and that your use of
            the Service does not violate any law that applies to you.
          </p>
        </section>

        {/* 2. Your Account */}
        <section>
          <H2>2. Your Account</H2>
          <p>
            You can create an account with your email address, or by signing in with a Mastodon (or other fediverse)
            account or a Bluesky account. You agree to give accurate information and to keep it up to date.
          </p>
          <p className="mt-3">
            Inkwell signs you in with links sent to your email address, so keeping your email account secure is part of
            keeping your Inkwell account secure. You are responsible for all activity under your account. If you think
            someone else has used your account, tell us right away at <Mail />.
          </p>
          <p className="mt-3">
            Some usernames are reserved and can&apos;t be registered. These include any username beginning with
            &ldquo;inkwell&rdquo; (such as &ldquo;inkwell123&rdquo; or &ldquo;inkwellofficial&rdquo;), names that
            imitate platform roles (such as &ldquo;admin&rdquo; or &ldquo;moderator&rdquo;), and names that conflict
            with pages on the site. The Inkwell name is reserved for official use. We may reclaim a username that
            breaks these rules or was registered before a reservation was added; if we do, we&apos;ll tell you and let
            you choose a new one.
          </p>
          <p className="mt-3">
            We may suspend or close an account if the information on it is false, or if we have reasonable grounds to
            believe these Terms have been broken.
          </p>
        </section>

        {/* 3. The Service */}
        <section>
          <H2>3. The Service</H2>
          <p>
            The Service is provided &ldquo;as is&rdquo; and &ldquo;as available.&rdquo; Inkwell is a growing platform:
            features may be added, changed, or removed. We work to keep it running reliably and to protect your data,
            but we can&apos;t promise it will always be available.
          </p>
          <p className="mt-3">
            We will make reasonable efforts to tell you about significant changes, but we are not required to keep any
            particular feature.
          </p>
        </section>

        {/* 4. Content Ownership and Licenses */}
        <section>
          <H2>4. Content Ownership and Licenses</H2>

          <H3>4.1 Your Content</H3>
          <p>
            You keep full ownership of everything you write, upload, or post on the Service (&ldquo;Your
            Content&rdquo;). Inkwell does not claim ownership of Your Content.
          </p>

          <H3>4.2 License to Inkwell</H3>
          <p>
            By posting on the Service, you give Inkwell a worldwide, non-exclusive, royalty-free license to host, store,
            display, copy, and distribute Your Content only as needed to run the Service. This includes sending Your
            Content to other servers over ActivityPub when you publish it publicly, emailing it to your newsletter
            subscribers when you choose to, and sharing it to accounts or services you connect (see Section 5).
          </p>
          <p className="mt-3">
            This license ends when you delete Your Content from the Service, subject to Section 5 and reasonable backup
            retention periods.
          </p>

          <H3>4.3 Responsibility for Your Content</H3>
          <p>
            You confirm that you own or have the rights to everything you post, and that it does not infringe anyone
            else&apos;s intellectual property, privacy, or other rights.
          </p>
        </section>

        {/* 5. Federation and the Open Social Web */}
        <section>
          <H2>5. Federation and the Open Social Web</H2>
          <p>
            Inkwell uses the ActivityPub protocol to connect with other platforms on the open social web (such as
            Mastodon and many others), and can connect to Bluesky. You understand and agree that:
          </p>
          <ul className="list-disc pl-6 mt-3 flex flex-col gap-3">
            <li>
              <strong>Public content travels.</strong> When you publish something publicly, it may be sent to and
              stored by servers we do not own or control.
            </li>
            <li>
              <strong>Deleted content may linger elsewhere.</strong> When you delete or hide content, we ask other
              servers to delete their copies, but we can&apos;t guarantee they will. Other servers keep copies under
              their own policies.
            </li>
            <li>
              <strong>Letters to fediverse accounts.</strong> A private letter you send to someone on another server is
              delivered to that server, which keeps its own copy.
            </li>
            <li>
              <strong>Bluesky.</strong> If you turn on sharing to Bluesky (through the Bridgy Fed bridge, or by
              connecting your own Bluesky account), your public entries are sent to Bluesky and are subject to Bluesky&apos;s
              terms (and, for the bridge, Bridgy Fed&apos;s). Replies and likes may be brought back to Inkwell.
            </li>
            <li>
              <strong>Content from other servers.</strong> Posts from people on other platforms may appear in your
              Feed, in Explore, or as replies. That content is governed by the terms and moderation of the server it
              came from, and Inkwell is not responsible for its accuracy, legality, or appropriateness.
            </li>
            <li>
              <strong>Privacy settings apply on Inkwell.</strong> Friends-only, private, circle-only, and custom-list
              entries are never sent to other servers. Public entries, once sent, are displayed according to each
              receiving server&apos;s own rules.
            </li>
          </ul>
        </section>

        {/* 6. Acceptable Use */}
        <section>
          <H2>6. Acceptable Use</H2>
          <p>You agree not to use the Service to:</p>
          <ol className="list-[lower-alpha] pl-6 mt-3 flex flex-col gap-2">
            <li>
              Post or share content that is unlawful, defamatory, obscene, abusive, threatening, or harassing, or that
              promotes violence, hatred, or discrimination against any person or group;
            </li>
            <li>
              Post or share child sexual abuse material (CSAM) or any content that sexually exploits or endangers
              minors;
            </li>
            <li>Impersonate any person or organization, or misrepresent your connection to one;</li>
            <li>Dox, stalk, or share another person&apos;s private information without their consent;</li>
            <li>Distribute spam, malware, viruses, or other harmful code;</li>
            <li>
              Create or use accounts to advertise a business, product, service, or website, or to publish SEO content
              or build backlinks;
            </li>
            <li>
              Try to gain unauthorized access to other people&apos;s accounts, to the Service&apos;s infrastructure, or
              to any connected systems;
            </li>
            <li>Interfere with, disrupt, or place an unreasonable burden on the Service;</li>
            <li>
              Use bots, scrapers, or other automated tools to access the Service beyond reasonable use without our
              written permission, including to train artificial intelligence or machine learning models;
            </li>
            <li>Break any applicable local, state, national, or international law.</li>
          </ol>
          <p className="mt-3">
            We may remove content and suspend or close accounts that break this Section, at our discretion. Spam and
            promotional accounts may be suspended, and their content hidden, without prior notice. We report apparent
            child sexual abuse material to the National Center for Missing &amp; Exploited Children (NCMEC). See
            our <A href="/child-safety">Child Safety Standards</A> for more.
          </p>
        </section>

        {/* 7. Artificial Intelligence and Machine Learning */}
        <section>
          <H2>7. Artificial Intelligence and Machine Learning</H2>

          <H3>7.1 No AI Training on Your Content</H3>
          <p>
            Inkwell does not use your content to train artificial intelligence or machine learning models, and does not
            sell, license, or give your content to anyone for that purpose.
          </p>

          <H3>7.2 No AI Scraping</H3>
          <p>
            Collecting data from Inkwell to train AI or machine learning models is prohibited, by any automated means
            &mdash; crawling, scraping, API use, or otherwise &mdash; even if the data is publicly visible.
          </p>

          <H3>7.3 AI-Generated Content</H3>
          <p>
            If you post content that was substantially generated by AI, we encourage you to say so. Accounts that
            publish AI-generated content without meaningful human involvement may be removed at our discretion.
          </p>

          <H3>7.4 Inkwell&apos;s Use of AI</H3>
          <p>
            Inkwell uses AI tools in building and running the platform. Our practices are described in
            our <A href="/ai">AI Policy</A>.
          </p>
        </section>

        {/* 8. Profile Customization */}
        <section>
          <H2>8. Profile Customization</H2>
          <p>
            You can personalize your profile with themes, layouts, widgets, photos, and stickers, and Inkwell Plus
            members can add custom CSS and HTML. Custom CSS is limited to your profile, and custom HTML is cleaned on
            our servers to remove anything harmful. Everything on your profile, including stickers and pictures you
            upload, must follow these Terms and our Community Guidelines. You agree not to use customization to run
            malicious code, imitate Inkwell&apos;s interface, or mislead visitors.
          </p>
          <p className="mt-3">
            We may disable or reset customizations that we decide are harmful, deceptive, or disruptive.
          </p>
        </section>

        {/* 9. Inkwell Plus and Payments */}
        <section>
          <H2>9. Inkwell Plus and Payments</H2>

          <H3>9.1 Plans</H3>
          <p>
            Inkwell Plus is an optional paid membership. The current plans are:
          </p>
          <ul className="list-disc pl-6 mt-3 flex flex-col gap-2">
            <li>
              <strong>Member:</strong> $5.00 USD per month or $50.00 USD per year.
            </li>
            <li>
              <strong>Supporter:</strong> $10.00 USD per month or $100.00 USD per year. Supporters get the same Plus
              features as Members; the higher price helps cover Inkwell&apos;s costs.
            </li>
          </ul>
          <p className="mt-3">
            The price you pay is the one shown at checkout. Prices in the Android and iPhone apps are set through
            Google Play and the App Store and may be shown in your local currency.
          </p>

          <H3>9.2 Free Trial</H3>
          <p>
            Eligible accounts may try Plus free for 14 days, once per account, without entering a card. The trial ends
            on its own and your account returns to the free tier unless you choose to subscribe.
          </p>

          <H3>9.3 Founding Members</H3>
          <p>
            For a limited time, a one-time payment makes you a numbered Founding Member, with Plus for as long as
            Inkwell runs the Service. Founding Membership is limited to 50 people, does not renew, and is not a
            subscription. If you had a monthly or yearly Plus subscription, it is cancelled when you become a Founding
            Member.
          </p>

          <H3>9.4 Renewal and Missed Payments</H3>
          <p>
            Monthly and yearly plans renew automatically at the end of each billing period until you cancel. If a
            renewal payment isn&apos;t made, Plus keeps working for 14 days. If the payment is still outstanding after
            that, we cancel the subscription and your account returns to the free tier.
          </p>

          <H3>9.5 Cancellation</H3>
          <p>
            You can cancel at any time. Plans bought on the website are cancelled from Settings &rarr; Billing. Plans
            bought in the Android app are managed and cancelled in Google Play, and plans bought in the iPhone app in
            your iPhone&apos;s Settings &rarr; your name &rarr; Subscriptions. After you cancel, you keep Plus until
            the end of the period you&apos;ve paid for, and then your account returns to the free tier. Your Plus
            customizations are saved and come back if you subscribe again.
          </p>

          <H3>9.6 Refunds</H3>
          <p>
            Payments are generally non-refundable, but we may give refunds at our discretion. If you believe you should
            receive one, contact us at <Mail />. Purchases made through Google Play or the App Store are also covered
            by Google Play&apos;s and Apple&apos;s refund policies (Apple handles refunds of App Store purchases
            itself, at reportaproblem.apple.com).
          </p>

          <H3>9.7 Price Changes</H3>
          <p>
            We may change Plus prices from time to time. We&apos;ll tell existing subscribers at least 30 days before a
            new price applies to them. If you keep your subscription after the change takes effect, you agree to the
            new price.
          </p>

          <H3>9.8 Payment Processing</H3>
          <p>
            Payments on the website are processed by Square. Purchases in the Android app are processed by Google Play.
            Your payment details are handled directly by those companies under their own terms and privacy policies.
            Inkwell never sees or stores your full card number.
          </p>

          <H3>9.9 One-Time Gifts</H3>
          <p>
            You may give a one-time gift to support Inkwell. Gifts do not unlock features and are not subscriptions.
          </p>

          <H3>9.10 External Support Links</H3>
          <p>
            Writers may link to outside support services (such as Ko-fi, Buy Me a Coffee, or Patreon) on their
            profiles. These services are run by independent companies, not Inkwell. Inkwell does not process,
            endorse, or guarantee payments made through them, and is not responsible for any dispute or loss that
            arises from using them. Those payments are subject to the outside service&apos;s own terms.
          </p>

          <H3>9.11 Features Not Currently Offered</H3>
          <p>
            Postage (readers sending money to writers through Inkwell) and paid writer subscription plans are not
            currently offered. If we offer them again, we will update these Terms first.
          </p>
        </section>

        {/* 10. Feature Limits */}
        <section>
          <H2>10. Feature Limits</H2>

          <H3>10.1 Newsletters</H3>
          <p>
            Writers can email their published entries to subscribers. To keep the Service sustainable, individual
            newsletter sends are limited each calendar month (UTC):
          </p>
          <ul className="list-disc pl-6 mt-3 flex flex-col gap-2">
            <li>
              <strong>Free:</strong> up to 2 sends per month and up to 500 subscribers.
            </li>
            <li>
              <strong>Inkwell Plus:</strong> up to 8 sends per month, with unlimited subscribers.
            </li>
          </ul>
          <p className="mt-3">
            Weekly and every-few-posts digests don&apos;t count toward these limits, and neither do sends that are
            cancelled or fail. Subscribers must confirm their address, and every email includes a one-click way to
            unsubscribe. You may only add people who asked to receive your newsletter. We may change these limits with
            30 days&apos; notice to the writers affected.
          </p>

          <H3>10.2 API Access</H3>
          <p>
            Inkwell has a public API for working with your own content using API keys. Keys are created in your
            settings and shown only once, so store them securely.
          </p>
          <ul className="list-disc pl-6 mt-3 flex flex-col gap-2">
            <li>
              <strong>Free:</strong> read-only access (100 requests per 15 minutes per key).
            </li>
            <li>
              <strong>Inkwell Plus:</strong> read and write access (300 read requests and 60 write requests per 15
              minutes per key).
            </li>
          </ul>
          <p className="mt-3">
            Each account may have up to 10 keys. Anything created through the API follows the same rules as content
            created on the website. Don&apos;t share your keys publicly or put them in code that runs in a browser. We
            may revoke keys used in breach of these Terms or that put the Service at risk, and may adjust rate limits
            with notice.
          </p>

          <H3>10.3 Custom Domains (Inkwell Plus)</H3>
          <p>
            Plus members can connect their own domain (for example, <code className="text-sm">alice-writes.com</code>)
            to show their profile, entries, and subscribe page. A custom domain is an address for your pages; it does
            not change your identity on Inkwell or the fediverse, which stays{" "}
            <code className="text-sm">@username@inkwell.social</code>.
          </p>
          <ul className="list-disc pl-6 mt-3 flex flex-col gap-2">
            <li>
              <strong>DNS:</strong> You set up the DNS records at your domain registrar. Inkwell gives instructions in
              Settings &rarr; Custom Domain but does not manage your DNS.
            </li>
            <li>
              <strong>HTTPS:</strong> Inkwell issues and renews the security certificate for your domain
              automatically.
            </li>
            <li>
              <strong>Signing in:</strong> You manage your account at inkwell.social. Visitors to your domain see your
              pages as readers.
            </li>
            <li>
              <strong>When Plus ends:</strong> Your custom domain stops working and its certificate is removed. The
              setting is kept so subscribing again restores it. You can remove your domain at any time, and it is
              removed when you delete your account.
            </li>
            <li>
              <strong>Limits:</strong> One custom domain per account. We may disable a domain that breaks these Terms or
              points to harmful content.
            </li>
          </ul>
        </section>

        {/* 11. Copyright and DMCA Policy */}
        <section>
          <H2>11. Copyright and DMCA Policy</H2>
          <p>
            Inkwell respects the intellectual property rights of others and expects its members to do the same. If you
            believe your copyrighted work has been copied in a way that is infringement, send our designated DMCA agent
            the following:
          </p>
          <ol className="list-[lower-alpha] pl-6 mt-3 flex flex-col gap-2">
            <li>A physical or electronic signature of the copyright owner or someone authorized to act for them;</li>
            <li>Identification of the copyrighted work you say has been infringed;</li>
            <li>Identification of the infringing material and enough information for us to find it on the Service;</li>
            <li>Your contact information, including address, telephone number, and email address;</li>
            <li>
              A statement that you believe in good faith that the use is not authorized by the copyright owner, its
              agent, or the law;
            </li>
            <li>
              A statement, made under penalty of perjury, that the information in your notice is accurate and that you
              are the copyright owner or authorized to act for the copyright owner.
            </li>
          </ol>
          <p className="mt-3">
            <strong>DMCA Agent:</strong> Stanton Melvin, Inkwell Social LLC, {ADDRESS}, <Mail />
          </p>
          <p className="mt-3">
            When we receive a valid notice, we will remove or disable the material and tell the member who posted it.
            Members may send a counter-notice if they believe the material was removed by mistake. We may close the
            accounts of repeat infringers.
          </p>
        </section>

        {/* 12. Termination */}
        <section>
          <H2>12. Termination</H2>

          <H3>12.1 By You</H3>
          <p>
            You can delete your account at any time in Settings &rarr; Account (see{" "}
            <A href="/delete-account">Deleting your account</A>). Deleting your account removes your profile and
            content from Inkwell and cancels any Plus subscription, including one bought through Google Play. A few
            things you contributed to shared spaces, such as roadmap posts and comments, may remain without your name,
            as described in our <A href="/privacy">Privacy Policy</A>. Copies of public content on other servers are
            covered by Section 5.
          </p>

          <H3>12.2 By Inkwell</H3>
          <p>
            We may suspend or close your account, including for a breach of these Terms. Where practical, we will give
            notice and a chance to export your data first, unless the breach is serious (such as posting CSAM or
            threatening others) or the account exists to send spam.
          </p>

          <H3>12.3 Effect of Termination</H3>
          <p>
            When your account ends, your right to use the Service ends. Sections 4, 5, 13, 14, 15, and 16 continue to
            apply.
          </p>
        </section>

        {/* 13. Disclaimers */}
        <section>
          <H2>13. Disclaimers</H2>
          <p className="uppercase text-sm">
            The Service is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo; without warranties of any kind,
            express or implied, including implied warranties of merchantability, fitness for a particular purpose, and
            non-infringement. Inkwell does not warrant that the Service will be uninterrupted, error-free, or secure, or
            that any defects will be corrected.
          </p>
          <p className="uppercase text-sm mt-3">
            Inkwell does not endorse or take responsibility for content posted by members or received from other
            servers.
          </p>
        </section>

        {/* 14. Limitation of Liability */}
        <section>
          <H2>14. Limitation of Liability</H2>
          <p className="uppercase text-sm">
            To the fullest extent permitted by law, Inkwell Social LLC and its members, managers, employees, and agents
            will not be liable for any indirect, incidental, special, consequential, or punitive damages, or for any
            loss of profits, data, use, or goodwill, arising out of or related to your use of or inability to use the
            Service, under any theory of liability.
          </p>
          <p className="uppercase text-sm mt-3">
            In no event will Inkwell&apos;s total liability to you for all claims arising out of or related to these
            Terms or the Service exceed the greater of (a) the amount you paid Inkwell in the twelve (12) months before
            the claim, or (b) fifty U.S. dollars ($50.00).
          </p>
        </section>

        {/* 15. Indemnification */}
        <section>
          <H2>15. Indemnification</H2>
          <p>
            You agree to indemnify, defend, and hold harmless Inkwell Social LLC and its members, managers, employees,
            and agents from any claims, liabilities, damages, losses, and expenses (including reasonable attorneys&apos;
            fees) arising out of or connected with: (a) your use of the Service; (b) Your Content; (c) your breach of
            these Terms; or (d) your violation of anyone else&apos;s rights.
          </p>
        </section>

        {/* 16. Governing Law and Disputes */}
        <section>
          <H2>16. Governing Law and Disputes</H2>
          <p>
            These Terms are governed by the laws of the State of Indiana, without regard to its conflict of law rules.
            Any dispute arising under or in connection with these Terms will be heard only in the state and federal
            courts located in Marion County, Indiana, and you agree to the jurisdiction of those courts.
          </p>
        </section>

        {/* 17. Changes to These Terms */}
        <section>
          <H2>17. Changes to These Terms</H2>
          <p>
            We may update these Terms from time to time, and the date at the top of this page shows when they last
            changed. If we make significant changes, we will post a notice on the Service and, where possible, email
            you. If you keep using the Service after the updated Terms take effect, you accept them.
          </p>
        </section>

        {/* 18. Your Data */}
        <section>
          <H2>18. Your Data</H2>
          <p>
            Your writing is yours. You can export your entries, comments, profile, and account information at any time
            from Settings &rarr; Data export, and can also download your public page as a website you can host
            anywhere. See our <A href="/privacy">Privacy Policy</A> for details.
          </p>
        </section>

        {/* 19. Open Source Software */}
        <section>
          <H2>19. Open Source Software</H2>
          <p>
            The Inkwell software is open source under the GNU Affero General Public License v3.0 (AGPL-3.0) and is
            available on{" "}
            <a
              href="https://github.com/stantondev/inkwell"
              className="underline underline-offset-2"
              style={linkStyle}
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
            . These Terms cover the Inkwell service at inkwell.social, which is separate from the open source license
            for the code. Other people may run their own servers with the software; those servers are not operated by
            Inkwell and have their own terms.
          </p>
        </section>

        {/* 20. Contact Information */}
        <section>
          <H2>20. Contact Information</H2>
          <p>If you have questions about these Terms, please contact us:</p>
          <p className="mt-3">
            <strong>Inkwell Social LLC</strong>
            <br />
            Email: <Mail />
            <br />
            Address: {ADDRESS}
          </p>
        </section>
      </div>
    </main>
  );
}
