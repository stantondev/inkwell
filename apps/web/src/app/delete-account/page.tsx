import type { Metadata } from "next";
import Link from "next/link";
import { getSite } from "@/lib/site";

/**
 * How to delete an Inkwell account. Public, so Google Play (and anyone who
 * no longer has the app) can link to it. Deleting itself happens in
 * Settings → Account; this page only explains it.
 */

export function generateMetadata(): Metadata {
  const { name } = getSite();
  return {
    title: "Delete your account",
    description: `How to delete your ${name} account, and what happens to your writing and subscriptions.`,
    alternates: { canonical: "/delete-account" },
  };
}

export default function DeleteAccountPage() {
  const { name, contactEmail } = getSite();

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-semibold mb-3" style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}>
        Delete your account
      </h1>
      <p className="mb-8 leading-relaxed" style={{ color: "var(--muted)" }}>
        You can delete your {name} account yourself at any time, on the website or in the app. It takes a minute and
        can&rsquo;t be undone.
      </p>

      <Section title="How to delete it">
        <ol className="list-decimal pl-5 space-y-2">
          <li>
            Sign in on <Link href="/login" className="underline underline-offset-2" style={{ color: "var(--accent)" }}>the website</Link> or
            in the app.
          </li>
          <li>
            Open{" "}
            <Link href="/settings/account" className="underline underline-offset-2" style={{ color: "var(--accent)" }}>
              Settings → Account
            </Link>
            .
          </li>
          <li>
            At the bottom, under <strong>Danger Zone</strong>, choose <strong>Delete Account</strong>.
          </li>
          <li>Type your username to confirm. Your account is deleted straight away.</li>
        </ol>
      </Section>

      <Section title="What is deleted">
        <p>
          Your profile, entries and drafts, pictures, letters, stamps, inks, bookmarks, follows, notifications,
          newsletter subscribers, settings and sign-in sessions are deleted immediately.
        </p>
      </Section>

      <Section title="What stays, without your name">
        <p>
          Footnotes you left on other people&rsquo;s entries, guestbook notes you signed, and posts and comments on the
          roadmap stay where they are so conversations still make sense, but they are no longer linked to you or your
          name. Copies other fediverse servers made of your public posts are asked to delete them too.
        </p>
      </Section>

      <Section title="Subscriptions">
        <p>
          A Plus membership paid through the website or through Google Play is canceled when you delete your account,
          so you won&rsquo;t be charged again. A Founding Membership ends with the account. Apple doesn&rsquo;t let
          us cancel a membership bought in the iPhone app: before you delete your account, turn it off in your
          iPhone&rsquo;s Settings &rarr; your name &rarr; Subscriptions.
        </p>
      </Section>

      <Section title="Can't sign in?">
        <p>
          Email{" "}
          <a href={`mailto:${contactEmail}?subject=Delete%20my%20account`} className="underline underline-offset-2" style={{ color: "var(--accent)" }}>
            {contactEmail}
          </a>{" "}
          from the address on your account, and we&rsquo;ll delete it for you, usually within two days.
        </p>
      </Section>

      <p className="mt-10 text-sm" style={{ color: "var(--muted)" }}>
        More about what we keep and for how long is in the{" "}
        <Link href="/privacy" className="underline underline-offset-2" style={{ color: "var(--accent)" }}>
          Privacy Policy
        </Link>
        .
      </p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-7">
      <h2 className="text-lg font-semibold mb-2" style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}>
        {title}
      </h2>
      <div className="leading-relaxed">{children}</div>
    </section>
  );
}
