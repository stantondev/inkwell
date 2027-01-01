// Tests for "Download as a website" rewriting. Run: npm run test:arrange -w apps/web
import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { unzipSync, strFromU8 } from "fflate";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { ExportEntries } from "@/app/[username]/export-entry-list";
import type { ProfileStyles } from "@/lib/profile-styles";
import { _forTests as x, buildSiteExport } from "./build";
import type { ExportEntry } from "./collect";

const SITE = "https://inkwell.social";

test("scripts and app-only head links go; the writer's own feed stays", () => {
  const html = `<head><script src="/_next/a.js"></script><script>self.__next_f.push(1)</script><link rel="modulepreload" href="/x.js"/><link rel="manifest" href="/manifest.webmanifest"/><link href="/api/splash?w=1" media="x" rel="apple-touch-startup-image"/><link rel="alternate" type="application/rss+xml" href="https://inkwell.social/api/explore/feed.xml"/><link rel="alternate" type="application/rss+xml" href="https://inkwell.social/api/users/ann/feed.xml"/></head>`;
  const out = x.stripScripts(html);
  assert.ok(!out.includes("<script"));
  assert.ok(!out.includes("modulepreload") && !out.includes("manifest") && !out.includes("apple-touch-startup-image"));
  assert.ok(!out.includes("explore/feed.xml"));
  assert.ok(out.includes("/api/users/ann/feed.xml"));
});

test("pictures, drawings and fonts are found, not ones inside other URLs", () => {
  const html = `<img src="/api/images/abc-123"/><div style="background-image:url(&quot;/api/backgrounds/ann?v=9&quot;)"></div><img src="/stamps/felt.svg"/><img src="/api/stamps/felt.svg?v=1"/><a href="https://other.site/api/images/nope">x</a> url("/_next/static/media/f.woff2")`;
  assert.deepEqual(x.assetPaths(html), ["/api/images/abc-123", "/api/backgrounds/ann?v=9", "/stamps/felt.svg", "/api/stamps/felt.svg?v=1", "/_next/static/media/f.woff2"]);
});

test("files get names and extensions that static hosts serve", () => {
  assert.equal(x.localName("/api/images/abc-123"), "images/abc-123");
  assert.equal(x.localName("/api/avatars/ann?v=7"), "images/avatars-ann");
  assert.equal(x.localName("/_next/static/media/f.woff2"), "assets/media_f.woff2");
  assert.equal(x.localName("/frames/gilded.svg"), "assets/frames/gilded.svg");
  assert.equal(x.withExtension("images/abc-123", "image/avif"), "images/abc-123.avif");
  assert.equal(x.withExtension("images/abc-123", "image/jpeg; charset=binary"), "images/abc-123.jpg");
  assert.equal(x.withExtension("assets/media_f.woff2", "font/woff2"), "assets/media_f.woff2");
});

test("asset links point at the copies; one that couldn't be copied points back at Inkwell", () => {
  const names = new Map([["/api/images/abc", "images/abc.jpg"]]);
  const out = x.rewriteAssets(`<img src="/api/images/abc"/><img src="/api/images/gone"/>`, names, "../", SITE);
  assert.equal(out, `<img src="../images/abc.jpg"/><img src="${SITE}/api/images/gone"/>`);
});

test("links between the pages stay inside the export; the rest go to Inkwell", () => {
  const slugs = new Set(["my-day"]);
  const html = `<a href="/ann">home</a><a href="/ann/my-day#comments">entry</a><a href="/ann/private-one">not exported</a><a href="/tag/rain">tag</a><a href="//cdn.example/x">cdn</a><a href="https://elsewhere.org/">out</a>`;
  assert.equal(
    x.rewriteLinks(html, "ann", slugs, "../", SITE),
    `<a href="../index.html">home</a><a href="../entries/my-day.html#comments">entry</a><a href="${SITE}/ann/private-one">not exported</a><a href="${SITE}/tag/rain">tag</a><a href="//cdn.example/x">cdn</a><a href="https://elsewhere.org/">out</a>`,
  );
});

test("only the Look the page wears brings its type along", () => {
  const face = (name: string) => `@font-face{font-family:${name};src:url("/_next/static/media/${name.replace(/ /g, "")}.woff2")}`;
  const css = [face("Lora"), face("Jost"), face('"VT323"'), face("IM Fell English SC"), face("Caveat"), ".a{color:red}"].join("\n");
  const kept = (look: Parameters<typeof x.onlyThisLook>[1]) => [...x.onlyThisLook(css, look).matchAll(/media\/"?([^".]+)/g)].map((m) => m[1]);
  assert.deepEqual(kept("train"), ["Lora", "Jost", "Caveat"]);
  assert.deepEqual(kept("atlas"), ["Lora", "IMFellEnglishSC", "Caveat"]);
  // A page with no Look carries what it always did.
  assert.deepEqual(kept(null), ["Lora"]);
  assert.ok(x.onlyThisLook(css, null).includes(".a{color:red}"));
  assert.equal(x.localName("/looks/atlas-day.webp?v=1"), "assets/looks/atlas-day.webp");
});

// ── Stickies on the front page ───────────────────────────────────────────

const styles = { muted: "#777" } as ProfileStyles;

function sticky(slug: string, more: Partial<ExportEntry> = {}): ExportEntry {
  return {
    id: `id-${slug}`, slug, kind: "sticky", title: null, body_html: `<p>Words on ${slug}</p>`, mood: null, music: null, tags: [],
    published_at: "2026-12-03T10:00:00Z", sticky_color: "pink", ...more,
  };
}

const frontPage = (stickies: ExportEntry[], entries: ExportEntry[] = []) =>
  renderToStaticMarkup(createElement(ExportEntries, { stickies, entries, username: "ann", styles }));

test("a downloaded site has every sticky on its front page, each opening its own page, photos included", async (t) => {
  // More than the six the live corkboard starts with, and more than one page of the API.
  const plain = Array.from({ length: 58 }, (_, i) => sticky(`note-${i}`));
  const stickies = [
    sticky("with-photo", { cover_image_id: "pic-1", cover_image_alt: "A \"red\" door" }),
    sticky("only-photo", { cover_image_id: "pic-2", body_html: "<p></p>" }),
    sticky("warned", { cover_image_id: "pic-3", is_sensitive: true, content_warning: "Spiders", body_html: "<p>Eight legs</p>" }),
    ...plain,
  ];
  const entry: ExportEntry = { ...sticky("my-day"), kind: "entry", title: "My day", body_html: "<p>It rained.</p>" };

  // The Next server the export reads the page and pictures from…
  const server = http.createServer((req, res) => {
    if (req.url === "/ann") {
      assert.equal(req.headers["x-inkwell-export"], "1");
      res.setHeader("content-type", "text/html");
      res.end(`<html lang="en"><head></head><body>${frontPage(stickies, [entry])}<script>1</script></body></html>`);
    } else if (req.url?.startsWith("/api/images/")) {
      res.setHeader("content-type", "image/png");
      res.end(req.url);
    } else {
      res.statusCode = 404;
      res.end();
    }
  });
  await new Promise<void>((ready) => server.listen(0, "127.0.0.1", ready));
  const port = process.env.PORT;
  process.env.PORT = String((server.address() as AddressInfo).port);
  t.after(() => {
    server.close();
    if (port === undefined) delete process.env.PORT;
    else process.env.PORT = port;
  });
  // …and the API it reads the posts from.
  t.mock.method(globalThis, "fetch", async (url: string) => {
    const q = new URL(url).searchParams;
    const all = q.get("kind") === "sticky" ? stickies : [entry];
    const [page, per] = [Number(q.get("page")), Number(q.get("per_page"))];
    return Response.json({ data: all.slice((page - 1) * per, page * per), pagination: { total: all.length } });
  });

  const zip = unzipSync(new Uint8Array(await new Response(await buildSiteExport("ann", "Ann")).arrayBuffer()));
  const read = (name: string) => {
    assert.ok(zip[`ann-inkwell/${name}`], `${name} is in the zip`);
    return strFromU8(zip[`ann-inkwell/${name}`]);
  };

  const index = read("index.html");
  for (const s of stickies) {
    assert.ok(index.includes(`href="entries/${s.slug}.html"`), `${s.slug} is linked from the front page`);
    assert.ok(read(`entries/${s.slug}.html`).includes("export-sticky"));
  }
  assert.ok(index.indexOf("sticky-board") < index.indexOf("Journal entries"), "stickies come before the entries");

  // Photos: on the board and on the sticky's page, from inside the zip.
  for (const [slug, pic] of [["with-photo", "pic-1"], ["only-photo", "pic-2"]]) {
    assert.ok(index.includes(`src="images/${pic}.png"`));
    assert.ok(read(`entries/${slug}.html`).includes(`src="../images/${pic}.png"`));
    assert.equal(read(`images/${pic}.png`), `/api/images/${pic}`);
  }

  // A warned sticky keeps its words and photo behind the warning on its own page.
  assert.ok(index.includes("Spiders") && !index.includes("Eight legs") && !index.includes("pic-3"));
  const warned = read("entries/warned.html");
  const behind = warned.slice(warned.indexOf("<details"), warned.indexOf("</details>"));
  assert.ok(behind.includes("Eight legs") && behind.includes("../images/pic-3.png"));

  // Nothing that only works with scripts, and dates that stay true.
  assert.ok(!/<button|<script|More stickies|ago</.test(index));
  assert.ok(index.includes("Dec 3, 2026"));
  // The whole note opens its page: the date link is stretched over it.
  // Its layer is set on the link itself, or a pressed (fading) link on a phone drops behind the photo and the tap is lost.
  const css = read("assets/export.css");
  assert.ok(index.includes("export-stickies") && css.includes(".export-stickies .sticky-note-time::after"));
  assert.ok(css.includes(".export-stickies .sticky-note-time { z-index: 1; }"));
});

test("no stickies, no corkboard; only stickies, no empty list of entries", () => {
  const entry: ExportEntry = { ...sticky("my-day"), kind: "entry", title: "My day" };
  assert.ok(!/sticky|Stickies/i.test(frontPage([], [entry])));
  assert.equal(frontPage([], []), "");
  const only = frontPage([sticky("one")]);
  assert.ok(only.includes("/ann/one") && !only.includes("Journal entries"));
});
