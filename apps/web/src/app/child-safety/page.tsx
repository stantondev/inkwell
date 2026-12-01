import type { Metadata } from "next";
import Link from "next/link";
import { getSite } from "@/lib/site";

/**
 * Child safety standards: what Inkwell does about child sexual abuse and
 * exploitation (CSAE). Public and permanent, as Google Play requires for
 * social apps (Play Console → App content → Child safety standards).
 */

export function generateMetadata(): Metadata {
  const { name } = getSite();
  return {
    title: "Child safety standards",
    description: `${name}'s standards against child sexual abuse and exploitation, and how to report it.`,
    alternates: { canonical: "/child-safety" },
  };
}

export default function ChildSafetyPage() {
  const { name, contactEmail } = getSite();
  const link = "underline underline-offset-2";

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-semibold mb-3" style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}>
        Child safety standards
      </h1>
      <p className="mb-8 leading-relaxed" style={{ color: "var(--muted)" }}>
        {name} has zero tolerance for child sexual abuse and exploitation. This page says what isn&rsquo;t allowed, how
        to report it, and what we do when it&rsquo;s reported.
      </p>

      <Section title="What isn't allowed">
        <p className="mb-3">Anywhere on {name}, including posts, comments, letters, profiles and pictures:</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Child sexual abuse material (CSAM) of any kind, including drawn, edited or computer-generated images.</li>
          <li>Sexualising minors in words or pictures.</li>
          <li>Grooming: contacting a minor to build trust for sexual purposes, or asking a minor for sexual images.</li>
          <li>Sextortion, trafficking, or arranging to meet a minor for sexual purposes.</li>
          <li>Sharing links to, or asking for, any of the above.</li>
        </ul>
      </Section>

      <Section title="Who can use Inkwell">
        <p>
          You must be at least 16 to have an account. Accounts we learn belong to someone younger are closed.
        </p>
      </Section>

      <Section title="How to report it">
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            Use <strong>Report</strong> on the entry or the profile (on a profile it&rsquo;s in the <strong>⋯</strong>{" "}
            menu) and pick <strong>CSAM / Illegal content</strong>. This works on the website and in the app.
          </li>
          <li>Block the account so it can&rsquo;t contact you.</li>
          <li>
            Or email{" "}
            <a href={`mailto:${contactEmail}?subject=Child%20safety%20report`} className={link} style={{ color: "var(--accent)" }}>
              {contactEmail}
            </a>{" "}
            with a link to what you saw. Please don&rsquo;t send the material itself.
          </li>
        </ul>
        <p className="mt-3">
          If a child is in immediate danger, contact your local police first. In the United States you can also report
          to the National Center for Missing &amp; Exploited Children at{" "}
          <a href="https://report.cybertip.org" className={link} style={{ color: "var(--accent)" }}>
            report.cybertip.org
          </a>
          .
        </p>
      </Section>

      <Section title="What we do">
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Every child safety report alerts our team straight away and is reviewed as our first priority.</li>
          <li>
            Reported content is hidden from everyone at once when the report comes from an established member or when a
            second person reports it, before anyone has reviewed it.
          </li>
          <li>Confirmed material is removed and the account is closed permanently, without a warning first.</li>
          <li>
            We report apparent child sexual abuse material to the National Center for Missing &amp; Exploited Children
            (NCMEC) through its CyberTipline, as United States law requires, and work with law enforcement. We keep what
            the law requires us to preserve for an investigation, and nothing else.
          </li>
        </ul>
      </Section>

      <Section title="Contact">
        <p>
          Our point of contact for child safety is{" "}
          <a href={`mailto:${contactEmail}`} className={link} style={{ color: "var(--accent)" }}>
            {contactEmail}
          </a>
          . We can speak about our prevention practices and how we comply with the law.
        </p>
      </Section>

      <p className="mt-10 text-sm" style={{ color: "var(--muted)" }}>
        See also our{" "}
        <Link href="/guidelines" className={link} style={{ color: "var(--accent)" }}>
          Community Guidelines
        </Link>{" "}
        and{" "}
        <Link href="/terms" className={link} style={{ color: "var(--accent)" }}>
          Terms of Service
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
