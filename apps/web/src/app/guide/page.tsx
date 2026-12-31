import type { Metadata } from "next";
import Link from "next/link";
import { getSite } from "@/lib/site";

export const metadata: Metadata = {
  title: "How Inkwell Works — The Reader's Guide",
  description:
    "A walkthrough of Inkwell's journal, pen pals, stamps, inks, and the fediverse.",
  openGraph: {
    title: "How Inkwell Works — The Reader's Guide",
    description:
      "A walkthrough of Inkwell's journal, pen pals, stamps, inks, and the fediverse.",
    url: "/guide",
  },
  alternates: { canonical: "/guide" },
};

/* ── section wrapper ──────────────────────────────────────────────── */
function Section({
  id,
  number,
  title,
  children,
}: {
  id: string;
  number: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24">
      <div
        className="rounded-xl border p-6 sm:p-8"
        style={{ borderColor: "var(--border)", background: "var(--surface)" }}
      >
        <p
          className="text-xs uppercase tracking-widest mb-1"
          style={{ color: "var(--accent)", fontFamily: "var(--font-lora, Georgia, serif)" }}
        >
          {number}
        </p>
        <h2
          className="text-xl font-bold mb-4"
          style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}
        >
          {title}
        </h2>
        <div className="space-y-3 text-sm leading-relaxed" style={{ color: "var(--foreground)" }}>
          {children}
        </div>
      </div>
    </section>
  );
}

/* ── page ─────────────────────────────────────────────────────────── */
export default function GuidePage() {
  return (
    <main
      className="mx-auto max-w-3xl px-4 py-12"
      style={{ color: "var(--foreground)" }}
    >
      {/* Header */}
      <h1
        className="text-3xl font-bold mb-2"
        style={{ fontFamily: "var(--font-lora, Georgia, serif)" }}
      >
        The Reader&rsquo;s Guide to Inkwell
      </h1>
      <p className="text-sm mb-10" style={{ color: "var(--muted)" }}>
        A walkthrough of Inkwell&rsquo;s journal, pen pals, stamps, inks, and the fediverse
      </p>

      <div className="space-y-6">
        {/* I. Feed & Explore */}
        <Section id="feed-explore" number="I" title="Your Feed & Explore">
          <p>
            Inkwell has two main places to read entries:{" "}
            <strong>Feed</strong> and <strong>Explore</strong>.
          </p>
          <p>
            <strong>Your Feed</strong> is personal: the people you follow,
            newest first, like letters arriving. Follow a writer and their
            public entries start arriving right away; once they accept, you&rsquo;re
            pen pals and their pen-pals-only entries arrive too. Accounts you
            follow on Mastodon and other fediverse platforms show up here as
            well. There&rsquo;s no sorting or ranking. Entries that arrived since
            your last visit are marked <strong>New</strong>, the top of the Feed
            says how many there are, and it tells you when you&rsquo;ve reached the
            end. The <strong>Everyone · Inkwell · Fediverse</strong> switch
            narrows it to one or the other.
          </p>
          <p>
            When someone new to Inkwell publishes their <strong>first entry</strong>,
            it also appears in everyone&rsquo;s Feed for a week, marked{" "}
            <strong>New to Inkwell</strong>, so newcomers aren&rsquo;t writing to an
            empty room. You can leave them out in Settings &rarr; Content safety. If
            you like welcoming people, Settings &rarr; Notifications can tell you
            whenever a new writer posts their first entry.
          </p>
          <p>
            <strong>Explore</strong> is public: writing from everyone on
            Inkwell, whether you follow them or not. Think of it as a bookshop.
            It opens on the newest writing. The <strong>ribbon bookmark</strong>{" "}
            (on the book&rsquo;s top edge, or beside the search box on a
            phone) opens <strong>writers to meet</strong>, the
            month&rsquo;s <strong>most inked</strong> entries and{" "}
            <strong>popular tags</strong>. Use <strong>Topics</strong> to browse one subject,{" "}
            <strong>Most inked</strong> to see community favourites,{" "}
            <strong>Waiting for a reply</strong> for recent entries nobody has
            written back to yet (first entries come first), and the{" "}
            <strong>Fediverse</strong> tab for public posts from Mastodon and
            other servers. The search box finds writers, entries, and
            fediverse accounts by their @handle. From any other page, the
            magnifying glass beside the logo (or <strong>/</strong> and{" "}
            <strong>⌘K</strong>) opens a quick search over the page you&rsquo;re on.
          </p>
          <p>
            <strong>Turning pages.</strong> On a computer, Feed and Explore read
            like an open book, two pages at a time. Turn the page with the
            arrow button on the right, the <kbd>←</kbd> <kbd>→</kbd> keys, or by
            scrolling sideways; the page number sits at the top, between the
            pages. On a phone, swipe sideways to turn the page and scroll down
            to read the rest of it. Double-tap a page to ink it.
          </p>
          <p style={{ color: "var(--muted)" }}>
            Tip: If your Feed is empty, it suggests writers to follow, and
            there are more on{" "}
            <Link href="/explore" className="underline" style={{ color: "var(--accent)" }}>
              Explore
            </Link>
            .
          </p>
        </Section>

        {/* II. Writing & Publishing */}
        <Section id="writing" number="II" title="Writing & Publishing">
          <p>
            Open the editor from the sidebar (or the Write button on your phone)
            to start writing. Select words to bold, italicise or link them, and
            on a new line type <strong>/</strong> for a menu of headings, lists,
            checklists, quotes, pictures, galleries and more. Markdown works as
            you type too: start a line with <code>#</code>, <code>-</code>,{" "}
            <code>1.</code>, <code>[ ]</code> or <code>&gt;</code>. Press{" "}
            <strong>⌘K</strong> (Ctrl+K on Windows) to add a link and{" "}
            <strong>⌘S</strong> to save.
          </p>
          <p>
            Not sure what to write about? Choose <strong>Need an idea?</strong>{" "}
            beside the date on a new entry. A card appears above your page with
            this week&rsquo;s prompt, the same one for everyone on Inkwell, and
            you can draw another if it isn&rsquo;t for you. The{" "}
            <Link href="/prompts" className="underline">prompt&rsquo;s page</Link>{" "}
            lists what other people wrote from it.
          </p>
          <p>
            Click a picture to make it small, column-width or wide, and to add{" "}
            <strong>alt text</strong> (a short description for people who
            can&rsquo;t see it); type a caption right under it. To move a
            paragraph, list or picture, drag the ⋮⋮ handle that appears in the
            margin beside it, or press <strong>⌘⇧↑</strong> /{" "}
            <strong>⌘⇧↓</strong>. Pasting from Google Docs or Word keeps bold,
            italics, links and lists and leaves their fonts and colours behind.
          </p>
          <p>
            In the editor&rsquo;s <strong>Settings</strong>, <em>Who can read it</em>{" "}
            controls the entry&rsquo;s visibility:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Public</strong> — everyone can see it, including people on
              the fediverse (Mastodon, Pixelfed, etc.)
            </li>
            <li>
              <strong>Pen Pals only</strong> — only your pen pals can read it
            </li>
            <li>
              <strong>Private</strong> — only you can see it
            </li>
            <li>
              <strong>Custom</strong> — choose specific people using a friend
              filter
            </li>
          </ul>
          <p>
            Not ready to publish? Save your work as a <strong>draft</strong> and
            come back to it later. You can also add a category, tags, a mood
            (shown as a little ink drop with feelings, or colour emoji or pixel smileys if you prefer), what you&rsquo;re
            listening to, where you are, a cover image, and an excerpt to give
            readers context. To publish later,
            press the clock next to <strong>Publish</strong> and pick a time;
            a past date in the editor&rsquo;s settings backdates the entry.
            Before anything goes out, <strong>Publish</strong> shows who will be
            able to read it and whether it will be emailed, cross-posted or put
            in a circle. To share an entry in one of your circles, choose the
            circle under <em>Sharing</em> in Settings.
          </p>
          <p>
            For a quick thought that doesn&rsquo;t need a title, <strong>jot a
            sticky</strong> (up to 500 characters, with a photo if you like). Stickies live on your
            profile&rsquo;s corkboard and in Feed, and any sticky can grow into a
            full entry later.
          </p>
          <p>
            Every entry page has a <strong>Translate</strong> button, and the{" "}
            <Link href="/readers" className="underline" style={{ color: "var(--accent)" }}>
              Readers
            </Link>{" "}
            page shows how many people read you. Bringing an old journal over?
            See{" "}
            <Link href="/switch" className="underline" style={{ color: "var(--accent)" }}>
              Switch to Inkwell
            </Link>{" "}
            (WordPress, Substack, Medium, LiveJournal and Dreamwidth), then tidy
            everything at once on the{" "}
            <Link href="/manage" className="underline" style={{ color: "var(--accent)" }}>
              Posts
            </Link>{" "}
            page.
          </p>
        </Section>

        {/* III. Pen Pals & Following */}
        <Section id="pen-pals" number="III" title="Pen Pals & Following">
          <p>
            On Inkwell, connections are called <strong>pen pals</strong> — like
            exchanging letters. Following someone asks to be their pen pal;
            when they accept, you both are.
          </p>
          <p>
            Don&rsquo;t know anyone yet? On <strong>Letters</strong>, press{" "}
            <strong>Find me a pen pal</strong>. Inkwell introduces you to one
            other member who asked too, and the two of you can write to each
            other straight away.
          </p>
          <p>
            To follow a writer, press <strong>Follow</strong> on their profile,
            on Explore, or in your Feed&rsquo;s suggestions. The button reads{" "}
            <strong>Following</strong> while you wait, and their public entries
            are in your Feed straight away. Once they accept it says{" "}
            <strong>Pen Pals ✓</strong>, and their pen-pals-only entries arrive
            too. Pressing it again (Unfollow) takes their entries out of your
            Feed.
          </p>
          <p>
            Once they&rsquo;ve accepted, you get a notice when they publish a
            new entry: one a day at most, on Inkwell only, never by email.
            Turn it off in Settings → Notifications.
          </p>
          <p>
            <strong>Letters</strong> are private messages between pen pals (and
            fediverse accounts you follow). Open{" "}
            <Link href="/letters" className="underline" style={{ color: "var(--accent)" }}>
              Letters
            </Link>{" "}
            and press <em>New letter</em>. From there you can archive, mute or
            search conversations, and choose whether people who aren&rsquo;t
            your pen pals yet may send you one letter request. You can put a
            stamp on each letter&rsquo;s envelope (the button beside the reply
            box); it shows in the letter&rsquo;s corner, postmarked with the day
            you sent it.
          </p>
          <p>
            Every profile has a <strong>guestbook</strong> — sign it to leave a
            public hello on someone&rsquo;s page. They get a notification.
          </p>
          <p>
            <strong>Circles</strong> are small communities of writers, organised
            in threads. Join one on{" "}
            <Link href="/circles" className="underline" style={{ color: "var(--accent)" }}>
              Circles
            </Link>
            , then press <em>New thread</em> to start one with a journal entry,
            or open a thread and press <em>Write your answer</em>. Answers
            appear under the thread, and every post stays on its writer&rsquo;s
            journal and shows in members&rsquo; Feeds, publicly or for members
            only.
          </p>
          <p>
            You can follow writers from other fediverse platforms too — just
            search for their full handle (like{" "}
            <span style={{ fontFamily: "monospace", fontSize: "13px" }}>
              @user@mastodon.social
            </span>
            ) in the search bar on Explore.
          </p>
        </Section>

        {/* IV. Stamps, Inks, Reprints & Interaction */}
        <Section id="interaction" number="IV" title="Stamps, Inks, Reprints & Interaction">
          <p>
            <strong>Stamps</strong> are postage you send a writer. Choose one
            from the sheet (&ldquo;I felt this,&rdquo; &ldquo;Rooting for
            you,&rdquo; &ldquo;Made me laugh&rdquo; and more, plus a seasonal
            issue) and it lands in the entry&rsquo;s top-right corner with a
            postmark and the day you sent it, like stamps on an envelope.
          </p>
          <p>
            You can send one stamp per entry, and change it or take it back
            later. On the back you can write one line to the writer, up to 140
            characters. Readers see the stamps and their dates, never who sent
            them; the writer sees who sent each one and what they wrote, and
            keeps them all in their <strong>Stamp album</strong> (Your journal
            → Stamp album), a stockbook where you can drag them into any
            order, name the pages and turn a stamp over to read its note. Plus
            members also get a sheet of Keepsakes.
          </p>
          <p>
            <strong>Inks</strong> are a way to signal &ldquo;more people should
            read this.&rdquo; Click the ink drop icon on any entry to ink it.
            Unlike stamps (which express how something made you feel), inks are
            a discovery signal — they help surface great writing on Inkwell.
            The most-inked entries appear in the{" "}
            <strong>Most inked this month</strong> row on Explore, and you can
            sort Explore by &ldquo;Most Inked&rdquo; to find community favorites.
            Inks are an Inkwell-native feature and stay within the platform;
            when someone on Mastodon favorites your entry, it counts as an ink.
            On a phone, <strong>double-tap a page</strong> to ink it.
          </p>
          <p>
            <strong>Reprints</strong> are how you share someone else&rsquo;s
            writing with your followers — like a repost or boost. Click the
            reprint icon (↻) on any public entry to reprint it. Your followers
            will see it in their feed with a &ldquo;reprinted&rdquo; label.
            Reprints are federated — they appear as boosts on Mastodon and
            other fediverse platforms. You can also <strong>reprint with your
            thoughts</strong> by clicking the dropdown arrow, which lets you
            add your own commentary while embedding the original post.
          </p>
          <p>
            <strong>Comments</strong> support @mentions — type{" "}
            <strong>@</strong> and start typing a username to mention someone.
            They&rsquo;ll get a notification. You can edit your comments within
            24 hours of posting.
          </p>
          <p>
            <strong>Bookmarks</strong> save entries to your private reading
            list. Click the ribbon icon on any entry to save it for later.
          </p>
        </Section>

        {/* V. The Fediverse */}
        <Section id="fediverse" number="V" title="The Fediverse">
          <p>
            Inkwell is part of the <strong>fediverse</strong> — a network of
            independent platforms connected through a protocol called
            ActivityPub. Think of it like email: you can send a message from
            Gmail to Outlook because they speak the same protocol. Similarly,
            Inkwell can talk to Mastodon, Pixelfed, Ghost, and hundreds of
            other platforms.
          </p>
          <p>
            <strong>What this means for you:</strong>
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              You can follow writers on Mastodon and other fediverse platforms
              directly from Inkwell. Their posts show up in your Feed.
            </li>
            <li>
              Your public entries are visible to people on other fediverse
              platforms. They can follow your Inkwell account from Mastodon
              using{" "}
              <span style={{ fontFamily: "monospace", fontSize: "13px" }}>
                @yourusername@{getSite().host}
              </span>
              .
            </li>
            <li>
              When you see a handle like{" "}
              <span style={{ fontFamily: "monospace", fontSize: "13px" }}>
                @alice@mastodon.social
              </span>{" "}
              on Explore, that&rsquo;s a writer on Mastodon whose entries appear
              in Inkwell.
            </li>
          </ul>
          <p>
            <strong>One thing to know:</strong> if someone has accounts on both
            Inkwell and Mastodon (or another platform), those are separate
            identities. Following their Inkwell account shows you their Inkwell
            entries, and following their Mastodon account shows you their
            Mastodon posts. They&rsquo;re like two different mailboxes.
          </p>
          <p style={{ color: "var(--muted)" }}>
            You don&rsquo;t need to understand ActivityPub to use Inkwell — it
            all works automatically. But if you&rsquo;re curious, the fediverse
            is an open alternative to centralized social media where no single
            company controls the network.
          </p>
        </Section>

        {/* VI. Customizing Your Space */}
        <Section id="customizing" number="VI" title="Customizing Your Space">
          <p>
            Your profile is your home on Inkwell, and you decide what it&apos;s
            like. On your profile, choose{" "}
            <Link href="/decorate" className="underline" style={{ color: "var(--accent)" }}>
              Decorate
            </Link>
            . Swipe the page sideways to try twelve Looks on it, and pull
            stickers onto it with a finger. Each Look has a scene at the top that
            goes from day to evening with your reader&apos;s own clock, and shows
            the evening to anyone whose screen is in dark mode.
          </p>
          <p>
            To change what&apos;s on the page, go on to{" "}
            <Link href="/arrange" className="underline" style={{ color: "var(--accent)" }}>
              Arrange
            </Link>{" "}
            to drag things where you want them, change how many columns a row
            has, and add your own notes, photos, quotes, a &ldquo;Currently&rdquo;
            list, countdowns and links. Start from a layout (Scrapbook,
            Writer&apos;s desk, Magazine…) or press Shuffle for a surprise, and
            decorate it with stickers (stamps, tape, pressed flowers, or ones you
            make from your own pictures); Undo
            puts anything back. Nothing changes for visitors until you Save.
            Pen pals can give each other stickers (the gift button on their
            profile), your guestbook can be envelopes or postcards, and{" "}
            <Link href="/settings/export#website" className="underline" style={{ color: "var(--accent)" }}>
              Download as a website
            </Link>{" "}
            takes your page with you as plain files.
          </p>
          <p>
            In{" "}
            <Link href="/settings/customize" className="underline" style={{ color: "var(--accent)" }}>
              Settings &rarr; Customize
            </Link>{" "}
            you can wear your own design instead of a Look. A page wears one or
            the other, and the one you&rsquo;re not wearing is kept. Everyone gets:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>8 themes (Manuscript, Broadsheet, Midnight Library, and more) and a set of wallpapers, for your own design</li>
            <li>A status message (like an AIM away message)</li>
            <li>A bio with rich text formatting</li>
            <li>Social links (X, Bluesky, Mastodon, GitHub, website)</li>
            <li>A banner image and avatar</li>
            <li>Guestbook for visitors to sign</li>
          </ul>
          <p>
            <Link href="/settings/billing" className="underline" style={{ color: "var(--accent)" }}>
              Plus members
            </Link>{" "}
            ($5/mo) also get custom colors, backgrounds, fonts, a music player,
            avatar animations, custom HTML/CSS, and a custom domain for your
            profile.
          </p>
        </Section>
      </div>

        {/* VII. Earning From Your Writing */}
        <Section id="earning" number="VII" title="Earning From Your Writing">
          <p>
            Two ways to get support from your readers today, both free:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>A support link</strong> — add your Ko-fi, Patreon, Buy Me
              a Coffee or any payment page in{" "}
              <Link href="/settings/support" className="underline" style={{ color: "var(--accent)" }}>
                Settings &rarr; Support link
              </Link>
              . A button appears on your profile and under every entry.
            </li>
            <li>
              <strong>Newsletter</strong> — build an email subscriber list and
              send your published entries directly to readers&rsquo; inboxes,
              one at a time or gathered into a weekly digest.
            </li>
          </ul>
          <p>
            Learn more on the{" "}
            <Link href="/for-writers" className="underline" style={{ color: "var(--accent)" }}>
              For Writers
            </Link>{" "}
            page.
          </p>
        </Section>

      {/* Bottom links */}
      <div className="mt-12 pt-6 border-t" style={{ borderColor: "var(--border)" }}>
        <p className="text-xs mb-3" style={{ color: "var(--muted)" }}>
          More about Inkwell
        </p>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <Link href="/guidelines" className="hover:underline" style={{ color: "var(--accent)" }}>
            Community Guidelines
          </Link>
          <Link href="/terms" className="hover:underline" style={{ color: "var(--accent)" }}>
            Terms of Service
          </Link>
          <Link href="/privacy" className="hover:underline" style={{ color: "var(--accent)" }}>
            Privacy Policy
          </Link>
          <Link href="/developers" className="hover:underline" style={{ color: "var(--accent)" }}>
            API Documentation
          </Link>
          <Link href="/roadmap" className="hover:underline" style={{ color: "var(--accent)" }}>
            Roadmap
          </Link>
        </div>
      </div>
    </main>
  );
}
