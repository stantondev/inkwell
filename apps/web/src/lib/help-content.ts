export interface HelpEntry {
  id: string;
  title: string;
  snippet: string;
  keywords: string[];
  category: string;
  href: string;
}

export const HELP_CATEGORIES = [
  { id: "getting-started", label: "Getting Started", number: "I", description: "Create your account, write your first entry, and find your way around Inkwell." },
  { id: "writing", label: "Writing & Publishing", number: "II", description: "The editor, drafts, visibility, categories, series, cover images, and Post by Email." },
  { id: "social", label: "Social & Connections", number: "III", description: "Pen pals, stamps, inks, reprints, letters, circles, and bookmarks." },
  { id: "fediverse", label: "The Fediverse", number: "IV", description: "What ActivityPub is, cross-platform following, and how federation works." },
  { id: "customization", label: "Customization", number: "V", description: "Themes, custom HTML/CSS, custom domains, avatar builder, and profile music." },
  { id: "billing", label: "Billing & Plus", number: "VI", description: "Plus features, trials, Founding Members, gifts, canceling and support links." },
  { id: "safety", label: "Privacy & Safety", number: "VII", description: "Blocking, reporting, redactions, content warnings, and account deletion." },
  { id: "technical", label: "Technical", number: "VIII", description: "API keys, data export and import, RSS feeds, and developer documentation." },
];

export const HELP_ENTRIES: HelpEntry[] = [
  // ── Getting Started ──
  { id: "gs-account", title: "Creating your account", snippet: "Sign up with a magic link — no password needed.", keywords: ["signup", "register", "magic link", "email", "login"], category: "getting-started", href: "/help/getting-started#first-entry" },
  { id: "gs-onboarding", title: "Setting up your account", snippet: "Move in: a name, what you're into, a picture, a Look or your own colors, the house rules and a first page.", keywords: ["onboarding", "setup", "wizard", "welcome", "move in", "interests"], category: "getting-started", href: "/help/getting-started#first-entry" },
  { id: "gs-first-entry", title: "Writing your first entry", snippet: "Open the editor, write something, set visibility, and hit Publish.", keywords: ["first", "write", "publish", "editor", "entry"], category: "getting-started", href: "/help/getting-started#first-entry" },
  { id: "gs-search", title: "Searching Inkwell", snippet: "The magnifying glass (or / and ⌘K) finds writers, posts, tags, series and pages.", keywords: ["search", "find", "lookup", "magnifying", "shortcut", "cmd k", "user", "writer"], category: "getting-started", href: "/help/faq#search" },
  { id: "gs-feed", title: "Understanding Feed vs Explore", snippet: "Feed shows entries from people you follow, plus new writers' first entries. Explore shows everything.", keywords: ["feed", "explore", "discover", "timeline"], category: "getting-started", href: "/help/getting-started#finding-people" },
  { id: "gs-follow", title: "Following writers", snippet: "Visit a profile and click Follow to add them as a pen pal.", keywords: ["follow", "pen pal", "friend", "connection"], category: "getting-started", href: "/help/getting-started#finding-people" },

  // ── Writing & Publishing ──
  { id: "w-editor", title: "Using the rich text editor", snippet: "Formatting, the / menu, checklists, links (⌘K), pictures, tables and more.", keywords: ["editor", "formatting", "bold", "italic", "toolbar", "slash", "checklist", "todo", "link", "shortcut", "markdown", "drag", "drop", "paste", "picture", "image", "photo", "gallery", "screenshot", "draw", "drawing", "sketch", "doodle", "tape"], category: "writing", href: "/help/faq#write-entry" },
  { id: "w-drafts", title: "Saving drafts", snippet: "Save work-in-progress entries and publish when you're ready.", keywords: ["draft", "save", "unpublished"], category: "writing", href: "/help/faq#drafts" },
  { id: "w-visibility", title: "Entry visibility settings", snippet: "Public, friends-only, private, or a custom list of people.", keywords: ["visibility", "privacy", "public", "private", "friends"], category: "writing", href: "/help/faq#visibility" },
  { id: "w-stickies", title: "Stickies (short thoughts)", snippet: "Jot a titleless note of up to 500 characters, with a photo if you like; grow it into an entry later.", keywords: ["sticky", "stickies", "short", "note", "jot", "microblog", "photo", "picture", "image"], category: "writing", href: "/help/faq#stickies" },
  { id: "w-userpics", title: "Userpics", snippet: "Pictures with keywords, chosen per entry and footnote.", keywords: ["userpic", "icon", "picture", "avatar", "keyword", "gif"], category: "customization", href: "/help/faq#userpics" },
  { id: "w-classic", title: "Classic view (2004)", snippet: "See Feed and Explore the way journals looked in 2004.", keywords: ["classic", "2004", "retro", "old look", "early web", "look and feel", "theme"], category: "customization", href: "/help/faq#classic-view" },
  { id: "s-calling-cards", title: "Calling cards", snippet: "Rest the pointer on a name to see who they are and their latest entry.", keywords: ["hover", "card", "calling card", "popup", "preview", "profile card", "name", "turn off"], category: "social", href: "/help/faq#calling-cards" },
  { id: "w-moods", title: "Moods, music and location", snippet: "Pick a mood and its face, choose ink drops, emoji or pixel icons, and add where you are.", keywords: ["mood", "feeling", "icon", "face", "smiley", "current mood", "location", "music"], category: "writing", href: "/help/faq#moods" },
  { id: "w-prompts", title: "Writing prompts", snippet: "Stuck for an idea? Take out this week\u2019s prompt, or draw another, above a new entry.", keywords: ["prompt", "prompts", "idea", "ideas", "inspiration", "stuck", "what to write", "writer's block", "weekly prompt"], category: "writing", href: "/help/faq#writing-prompts" },
  { id: "w-schedule", title: "Scheduling and backdating", snippet: "Pick a date in the editor: a future one schedules, a past one backdates.", keywords: ["schedule", "later", "date", "backdate", "time"], category: "writing", href: "/help/faq#schedule" },
  { id: "w-readers", title: "Reader stats", snippet: "See how many people read your entries, without tracking them.", keywords: ["readers", "stats", "analytics", "views", "reads"], category: "writing", href: "/help/faq#readers" },
  { id: "w-bulk", title: "Managing many posts at once", snippet: "Change privacy, tags or category, publish or delete in bulk from Posts.", keywords: ["bulk", "manage", "posts", "many", "select all"], category: "writing", href: "/help/faq#bulk-posts" },
  { id: "w-categories", title: "Categories and tags", snippet: "Organize entries by topic for better discovery.", keywords: ["category", "tag", "organize", "topic"], category: "writing", href: "/help/faq#categories-tags" },
  { id: "w-series", title: "Series and collections", snippet: "Group related entries into an ordered series.", keywords: ["series", "collection", "group", "order"], category: "writing", href: "/help/faq#series" },
  { id: "w-entry-page", title: "Entry page style", snippet: "Choose your entries' first letter (Blackletter, Inkwell Illuminated…), its ink, the colour of your writing (Plus), the paper and the ending in Settings → Entry pages.", keywords: ["drop cap", "first letter", "initial", "blackletter", "old english", "illuminated", "illumination", "vines", "night sky", "garden", "quill", "paper", "parchment", "signature", "text colour", "text color", "writing ink", "font colour"], category: "writing", href: "/settings/entry-page" },
  { id: "w-cover", title: "Cover images", snippet: "Upload a hero image that appears on feed cards and entry pages.", keywords: ["cover", "image", "photo", "hero"], category: "writing", href: "/help/faq#cover-image" },
  { id: "w-email", title: "Post by Email", snippet: "Publish entries by sending an email to your unique address.", keywords: ["email", "post", "publish"], category: "writing", href: "/help/faq#post-by-email" },

  // ── Social & Connections ──
  { id: "s-penpals", title: "Pen pals and following", snippet: "Mutual follows create pen pal connections with extra features.", keywords: ["pen pal", "follow", "friend", "mutual"], category: "social", href: "/help/faq#pen-pals" },
  { id: "s-new-year", title: "New Year page", snippet: "Look back at the year, let go of what you\u2019re done carrying, and put the next one on paper. Private, and brought back to you next December if you ask.", keywords: ["new year", "2027", "resolutions", "intentions", "goals", "let go", "moon", "numerology", "ceremony", "reflect", "year ahead"], href: "/new-year", category: "writing" },
  { id: "s-birth-chart", title: "Birth chart", snippet: "The sky when you were born, read a chapter at a time in plain words, with a name and a short film. Show it on your page with one switch, and write about any part of it. Free and private.", keywords: ["birth chart", "astrology", "zodiac", "horoscope", "sun sign", "moon sign", "rising sign", "planets", "sky", "natal", "chapters", "write about", "show my chart", "chart card"], href: "/chart", category: "social" },
  { id: "s-stamps", title: "Stamps (reactions)", snippet: "Send a writer a postage stamp, with an optional private note. Yours are kept in your Stamp album.", keywords: ["stamp", "reaction", "like", "felt", "beautifully said", "album", "postage", "note"], category: "social", href: "/help/faq#stamps" },
  { id: "s-inks", title: "Inks (discovery signal)", snippet: "Ink entries to help surface great writing for the community.", keywords: ["ink", "trending", "discovery", "recommend"], category: "social", href: "/help/faq#stamps-vs-inks" },
  { id: "s-reprints", title: "Reprints (sharing)", snippet: "Share entries with your followers like a repost or boost.", keywords: ["reprint", "boost", "share", "repost", "quote"], category: "social", href: "/help/faq#reprints" },
  { id: "s-pen-pal-exchange", title: "The pen pal exchange", snippet: "Ask Inkwell to introduce you to another member to trade letters with.", keywords: ["pen pal", "exchange", "introduce", "introduction", "match", "find", "meet", "letter", "friend"], category: "social", href: "/help/faq#pen-pal-exchange" },
  { id: "s-letters", title: "Letters (private messages)", snippet: "Private letters with pen pals and fediverse friends; archive, mute, search, requests.", keywords: ["letter", "message", "dm", "private", "letterbox", "archive", "mute", "request", "picture", "image", "photo", "paste", "drag"], category: "social", href: "/help/faq#letters" },
  { id: "s-guestbook", title: "Guestbooks", snippet: "Leave a public hello on someone's profile; they're notified.", keywords: ["guestbook", "sign", "profile", "hello"], category: "social", href: "/help/faq#guestbook" },
  { id: "s-translate", title: "Translating entries", snippet: "Read writing in other languages with the Translate button.", keywords: ["translate", "language", "spanish", "deepl"], category: "social", href: "/help/faq#translate" },
  { id: "s-circles", title: "Circles (writing communities)", snippet: "Join a circle, start threads with journal entries, and answer other members' threads.", keywords: ["circle", "group", "community", "thread", "prompt", "members only", "reddit", "forum", "rename circle", "delete circle", "circle owner", "transfer"], category: "social", href: "/help/faq#circles" },
  { id: "s-comments", title: "Comments (marginalia)", snippet: "Leave threaded comments with @mentions on entries.", keywords: ["comment", "reply", "mention", "marginalia", "thread"], category: "social", href: "/guide#interaction" },

  // ── The Fediverse ──
  { id: "f-what", title: "What is the fediverse?", snippet: "A network of independent platforms connected through ActivityPub.", keywords: ["fediverse", "activitypub", "federation", "decentralized"], category: "fediverse", href: "/help/faq#what-is-fediverse" },
  { id: "f-mastodon", title: "Following from Mastodon", snippet: "Mastodon users can follow you at @username@inkwell.social.", keywords: ["mastodon", "follow", "handle", "fediverse"], category: "fediverse", href: "/help/faq#mastodon-follow" },
  { id: "f-crosspost", title: "Sharing entries to Mastodon or Bluesky", snippet: "Post a short preview from your own account when you publish.", keywords: ["crosspost", "mastodon", "bluesky", "share"], category: "fediverse", href: "/help/faq#cross-post" },
  { id: "f-bluesky-replies", title: "Bluesky replies as footnotes", snippet: "Replies, likes and reposts on your shared posts come back to Inkwell.", keywords: ["bluesky", "replies", "likes", "reposts", "footnotes"], category: "fediverse", href: "/help/faq#bluesky-replies" },
  { id: "f-bluesky-signin", title: "Sign in with Bluesky", snippet: "Use your Bluesky or Mastodon account to sign in.", keywords: ["bluesky", "sign in", "login", "mastodon", "account"], category: "fediverse", href: "/help/faq#bluesky-sign-in" },
  { id: "f-handle", title: "Your fediverse handle", snippet: "Your handle is @username@inkwell.social — share it anywhere.", keywords: ["handle", "address", "identity", "fediverse"], category: "fediverse", href: "/help/faq#fediverse-handle" },

  // ── Customization ──
  { id: "c-decorate", title: "Decorate your page", snippet: "Swipe through twelve Looks and put stickers on your page with a finger.", keywords: ["decorate", "look", "looks", "theme", "skin", "design", "phone", "mobile", "sticker", "stickers", "evening", "day", "background", "swipe"], category: "customization", href: "/help/faq#customize-profile" },
  { id: "c-arrange", title: "Arrange your page", snippet: "Drag things around your profile, add notes, photos, quotes and stickers, pick a layout or Shuffle.", keywords: ["arrange", "sticker", "stickers", "decorate", "upload", "own sticker", "cut out", "background", "remove background", "subject", "find the subject", "gift", "give a sticker", "envelopes", "postcards", "guestbook look", "stationery", "layout", "widgets", "drag", "scrapbook", "photo", "note", "columns", "sidebar", "move"], category: "customization", href: "/help/faq#customize-profile" },
  { id: "c-look-or-own", title: "My theme isn't showing", snippet: "A page wears a Look or your own design, one at a time. How to switch.", keywords: ["theme", "not showing", "nothing happened", "look", "own design", "colors", "css", "wallpaper", "background"], category: "customization", href: "/help/faq#theme-not-showing" },
  { id: "c-themes", title: "Profile themes", snippet: "Choose from 8 structural themes with unique typography and style.", keywords: ["theme", "customize", "design", "appearance"], category: "customization", href: "/help/faq#themes" },
  { id: "c-html", title: "Custom HTML/CSS on your profile", snippet: "Plus users can restyle their profile with CSS and add a card of their own HTML.", keywords: ["html", "css", "custom", "template", "myspace"], category: "customization", href: "/help/faq#custom-html" },
  { id: "c-domain", title: "Custom domains", snippet: "Point your own domain at your Inkwell profile.", keywords: ["domain", "custom", "url", "dns"], category: "customization", href: "/help/faq#custom-domain" },
  { id: "c-avatar", title: "Avatar builder", snippet: "Create a hand-drawn avatar character without uploading a photo.", keywords: ["avatar", "builder", "character", "croodles"], category: "customization", href: "/help/faq#avatar-builder" },

  // ── Billing & Plus ──
  { id: "b-plus", title: "Inkwell Plus features", snippet: "Your own domain, reader stats, custom colors and fonts, Keepsake stamps, and more for $5/mo.", keywords: ["plus", "subscription", "premium", "features", "upgrade"], category: "billing", href: "/help/faq#plus-features" },
  { id: "b-cancel", title: "Canceling your subscription", snippet: "Cancel from Settings → Billing; Plus lasts until the paid period ends.", keywords: ["cancel", "unsubscribe", "stop", "billing"], category: "billing", href: "/help/faq#cancel" },
  { id: "b-support", title: "Support links", snippet: "Add a Ko-fi, Patreon or other payment link to your profile and entries.", keywords: ["support", "tip", "ko-fi", "patreon", "money", "postage"], category: "billing", href: "/help/faq#support-link" },
  { id: "b-donor", title: "Support Inkwell without Plus", snippet: "Give a one-time gift of any amount, with nothing to renew.", keywords: ["donor", "donation", "gift", "support", "give"], category: "billing", href: "/help/faq#ink-donor" },
  { id: "b-founding", title: "Founding Members", snippet: "Pay once for Plus as long as Inkwell runs. 50 seats.", keywords: ["founding", "lifetime", "once", "badge", "support"], category: "billing", href: "/help/faq#founding" },

  // ── Privacy & Safety ──
  { id: "p-block", title: "Blocking users", snippet: "Block users from your profile to prevent all interaction.", keywords: ["block", "ban", "prevent", "hide"], category: "safety", href: "/help/faq#block-user" },
  { id: "p-report", title: "Reporting content", snippet: "Report spam, harassment, or other violations.", keywords: ["report", "flag", "abuse", "spam", "harassment"], category: "safety", href: "/help/faq#report-content" },
  { id: "p-redactions", title: "Redactions (keyword muting)", snippet: "Hide entries containing specific words from your feeds.", keywords: ["redact", "mute", "filter", "keyword", "hide"], category: "safety", href: "/help/faq#redactions" },
  { id: "p-cw", title: "Content warnings", snippet: "Label sensitive content and control what you see.", keywords: ["content warning", "sensitive", "nsfw", "trigger"], category: "safety", href: "/help/faq#content-warnings" },
  { id: "p-delete", title: "Deleting your account", snippet: "Permanently remove your account and all associated data.", keywords: ["delete", "remove", "account", "data", "permanent"], category: "safety", href: "/help/faq#delete-account" },
  { id: "p-export", title: "Data export", snippet: "Download all your entries, comments, and account data.", keywords: ["export", "download", "data", "backup", "website", "static site", "neocities", "host", "zip"], category: "safety", href: "/help/faq#data-export" },

  // ── Technical ──
  { id: "t-api", title: "API documentation", snippet: "Programmatic access with API keys and REST endpoints.", keywords: ["api", "developer", "key", "endpoint", "rest"], category: "technical", href: "/developers" },
  { id: "t-import", title: "Importing content", snippet: "Import from WordPress, Medium, Substack, LiveJournal and Dreamwidth.", keywords: ["import", "wordpress", "medium", "substack", "livejournal", "dreamwidth", "lj", "migrate"], category: "technical", href: "/switch" },
  { id: "x-whats-new", title: "What's new on Inkwell", snippet: "Recent features in plain words, with where to find them.", keywords: ["new", "changelog", "updates", "features", "release"], category: "getting-started", href: "/whats-new" },
  { id: "t-rss", title: "RSS feeds", snippet: "Subscribe to any profile or tag via RSS.", keywords: ["rss", "feed", "subscribe", "xml"], category: "technical", href: "/guide#feed-explore" },
  { id: "t-newsletter", title: "Newsletter delivery", snippet: "Send published entries to email subscribers.", keywords: ["newsletter", "email", "subscriber", "send", "digest", "weekly", "batch"], category: "technical", href: "/settings/newsletter" },

  // ── Links to existing pages ──
  { id: "x-guide", title: "The Reader's Guide", snippet: "A full walkthrough of Inkwell's features.", keywords: ["guide", "tutorial", "walkthrough", "how"], category: "getting-started", href: "/guide" },
  { id: "x-guidelines", title: "Community Guidelines", snippet: "Inkwell's rules for respectful, creative community participation.", keywords: ["guidelines", "rules", "policy", "community", "behavior"], category: "safety", href: "/guidelines" },
  { id: "x-about", title: "About Inkwell", snippet: "Our mission, values, and what we believe in.", keywords: ["about", "mission", "values", "inkwell"], category: "getting-started", href: "/about" },
  { id: "x-roadmap", title: "Roadmap & Feedback", snippet: "See what's being built and what's shipped, vote, search, and flip through every idea with the arrow keys.", keywords: ["roadmap", "feedback", "feature", "bug", "request", "planned", "shipped", "vote"], category: "getting-started", href: "/roadmap" },
];
