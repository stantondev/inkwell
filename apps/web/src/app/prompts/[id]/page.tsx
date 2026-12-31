import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession, getToken } from "@/lib/session";
import { apiFetch } from "@/lib/api";
import { notFoundOrRethrow } from "@/lib/page-errors";
import { JournalFeed } from "@/components/journal-feed";
import type { JournalEntry } from "@/components/journal-entry-card";
import { siteLookOf } from "@/lib/site-look";
import {
  PROMPT_KINDS, earlierWeeklyPrompts, isWeeklyPrompt, lastWeekOf, occasionPage, openPrompt, weekLabel, weeklyPrompt,
} from "@/lib/writing-prompts";

// A writing prompt's own page: the prompt, a way to write from it, and the
// public entries people wrote from it (GET /api/explore?prompt=<id>).
// Weekly prompts change with the calendar, so nothing here is prerendered.
export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}

/** The prompt for this address, or null: unknown, or a weekly prompt whose week hasn't come. */
const visiblePrompt = (id: string) => openPrompt(id);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const prompt = visiblePrompt(id);
  if (!prompt) return { title: "Writing prompt", robots: { index: false, follow: true } };
  return {
    title: `“${prompt.title}” · Writing prompts`,
    description: prompt.prompt,
    // The entries listed here have their own pages; this one stays out of search.
    robots: { index: false, follow: true },
  };
}

export default async function PromptPage({ params, searchParams }: Props) {
  const { id } = await params;
  const prompt = visiblePrompt(id);
  if (!prompt) notFound();

  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);
  const [session, token] = await Promise.all([getSession(), getToken()]);

  let entries: JournalEntry[] = [];
  let total = 0;
  try {
    const [list, count] = await Promise.all([
      apiFetch<{ data: JournalEntry[] }>(`/api/explore?prompt=${prompt.id}&page=${page}`, {}, token),
      apiFetch<{ data: { entries: number } }>(`/api/writing-prompts/${prompt.id}`, {}, token),
    ]);
    entries = list.data ?? [];
    total = count.data?.entries ?? entries.length;
  } catch (err) {
    notFoundOrRethrow(err);
  }

  const weekly = isWeeklyPrompt(prompt.id);
  const occasion = occasionPage(prompt.id);
  const thisWeeks = weekly && weeklyPrompt().id === prompt.id;
  const monday = weekly ? lastWeekOf(prompt.id) : null;
  const kind = PROMPT_KINDS.find((k) => k.id === prompt.kind)?.label ?? "";
  const earlier = weekly ? earlierWeeklyPrompts().filter((e) => e.prompt.id !== prompt.id).slice(0, 6) : [];

  return (
    <div className="prompt-page min-h-screen" style={{ background: "var(--background)", color: "var(--foreground)" }}>
      <div className="prompt-page-top">
        <p className="prompt-page-kicker">
          <Link href="/explore">← Explore</Link>
          <span aria-hidden="true">·</span>
          Writing prompts
        </p>

        <article className="prompt-card prompt-card--page" aria-label="Writing prompt">
          <header className="prompt-card-head">
            <span className="prompt-card-label">
              {occasion ? "New Year" : thisWeeks ? "This week’s prompt" : weekly ? "A weekly prompt" : "A prompt"}
              <span className="prompt-card-aside">{occasion ? null : weekly ? (monday ? weekLabel(monday) : null) : kind}</span>
            </span>
          </header>
          <div className="prompt-card-body">
            <h1 className="prompt-card-title">{prompt.title}</h1>
            <p className="prompt-card-text">{prompt.prompt}</p>
          </div>
          {thisWeeks && <p className="prompt-card-shared">Everyone on Inkwell has this one this week.</p>}
          <div className="prompt-page-write">
            <Link href={occasion ?? `/editor?prompt=${prompt.id}`} className="prompt-page-button">
              {occasion ? "Write your own" : "Write from this prompt"}
            </Link>
            {!thisWeeks && <Link href="/prompts" className="prompt-page-link">See this week&rsquo;s prompt →</Link>}
          </div>
        </article>

        <p className="prompt-page-count">
          {total === 0
            ? occasion ? "Nobody has shared theirs yet." : "No public entries from this prompt yet."
            : occasion
              ? total === 1 ? "One person has shared theirs" : `${total} shared so far`
              : total === 1
                ? "One entry written from this prompt"
                : `${total} entries written from this prompt`}
        </p>
      </div>

      {entries.length > 0 && (
        <JournalFeed
          entries={entries}
          page={page}
          basePath={`/prompts/${prompt.id}`}
          loadMorePath={`/api/explore?prompt=${prompt.id}`}
          look={siteLookOf(session?.user.settings)}
          session={session ? {
            userId: session.user.id,
            username: session.user.username,
            isLoggedIn: true,
            isPlus: session.user.subscription_tier === "plus",
            isAdmin: !!session.user.is_admin,
            preferredLanguage: session.user.preferred_language,
          } : null}
        />
      )}

      {earlier.length > 0 && (
        <nav className="prompt-page-earlier" aria-label="Earlier weekly prompts">
          <h2>Earlier weeks</h2>
          <ul>
            {earlier.map(({ prompt: p, monday: m }) => (
              <li key={p.id}>
                <Link href={`/prompts/${p.id}`}>
                  <span className="prompt-page-earlier-title">{p.title}</span>
                  <span className="prompt-page-earlier-week">{weekLabel(m)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
