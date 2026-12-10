import type { Metadata, Viewport } from "next";
import { Inter, Lora } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/app-shell";
import { ServiceWorkerRegister } from "@/components/sw-register";
import { getSessionSafe } from "@/lib/session";
import { siteLookOf } from "@/lib/site-look";
import { splashStartupImages } from "@/lib/splash-screens";
import { getSite, siteScript } from "@/lib/site";
import { cookies, headers } from "next/headers";
import { NAV_COOKIE, navStyleOf } from "@/lib/nav-style";
import { decorationsOff, SEASON_COOKIE, siteSeason, type SeasonId } from "@/lib/seasons";
import { appPlatformFromUserAgent } from "@/lib/native-app";
import { APP_STORE_ID } from "@/lib/app-stores";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const lora = Lora({ variable: "--font-lora", subsets: ["latin"], display: "swap" });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Android Chrome shrinks the page for the keyboard instead of covering it.
  interactiveWidget: "resizes-content",
  themeColor: [
    // Match the mobile top bar (--surface), so the installed app's status bar
    // and the header read as one strip instead of a blue band over white.
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#1c1917" },
  ],
};

// A function, not a constant, so the address and name are read on the running
// server (a self-hosted image is built once and serves any domain).
export async function generateMetadata(): Promise<Metadata> {
  const site = getSite();
  // The season's own favicon (by date), but not on a writer's own domain or
  // for someone who turned decorations off (the cookie is set either way).
  const h = await headers();
  const current = siteSeason();
  const off = decorationsOff(null, (await cookies()).get(SEASON_COOKIE)?.value, current);
  const season = off || h.get("x-custom-domain") || h.get("x-inkwell-export") === "1" ? null : current;

  return {
    title: { default: site.name, template: `%s · ${site.name}` },
    description: "A federated social journaling platform. Your journal, your friends, your space.",
    metadataBase: new URL(site.url),
    openGraph: {
      siteName: site.name,
      type: "website",
      images: [{ url: "/api/og", width: 1200, height: 630, alt: `${site.name} — Social Journaling` }],
    },
    twitter: {
      ...(site.selfHosted ? {} : { site: "@inkwellsocial" }),
      card: "summary_large_image",
      images: ["/api/og"],
    },
    icons: {
      icon: [{ url: season ? `/favicon-${season}.svg` : "/favicon.svg", type: "image/svg+xml" }],
      apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
    },
    // Safari on iPhone shows a banner offering the Inkwell app (inkwell.social
    // only: not self-hosted servers, writers' own domains or downloaded sites).
    ...(site.selfHosted || h.get("x-custom-domain") || h.get("x-inkwell-export") === "1"
      ? {}
      : { itunes: { appId: APP_STORE_ID } }),
    appleWebApp: {
      capable: true,
      statusBarStyle: "default",
      title: site.name,
      // Launch screens for the installed app, light and dark, per screen size
      // (drawn by /api/splash). Without them iOS opens on a blank white screen.
      startupImage: splashStartupImages(),
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { session, unavailable } = await getSessionSafe();
  const site = getSite();
  const season = await currentSeason(session?.user.settings);
  // Inside the Android/iOS app (apps/mobile): the app draws the tab bar.
  const appPlatform = appPlatformFromUserAgent((await headers()).get("user-agent"));
  // Index tabs instead of the sidebar, for browsers trying it (lib/nav-style.ts).
  const navStyle = session ? navStyleOf((await cookies()).get(NAV_COOKIE)?.value) : "contents";

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* This server's address and name, for client code (lib/site.ts). */}
        <script dangerouslySetInnerHTML={{ __html: siteScript() }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="alternate"
          type="application/rss+xml"
          title={`${site.name} — Latest Entries`}
          href={`${site.url}/api/explore/feed.xml`}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: site.name,
              url: site.url,
              description: "A federated social journaling platform.",
              potentialAction: {
                "@type": "SearchAction",
                target: {
                  "@type": "EntryPoint",
                  urlTemplate: `${site.url}/search?q={search_term_string}`,
                },
                "query-input": "required name=search_term_string",
              },
            }),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: site.name,
              url: site.url,
              logo: `${site.url}/inkwell-logo.svg`,
              ...(site.selfHosted ? {} : { sameAs: ["https://twitter.com/inkwellsocial"] }),
            }),
          }}
        />
      </head>
      <body
        className={`${inter.variable} ${lora.variable} antialiased`}
        data-look={siteLookOf(session?.user.settings) === "classic" ? "classic" : undefined}
        data-season={season ?? undefined}
        data-app={appPlatform ?? undefined}
        data-nav={navStyle === "tabs" ? "tabs" : undefined}
        suppressHydrationWarning
      >
        {/*
          Browser page translation (Chrome's built-in Google Translate, very
          common on Android) replaces text nodes with <font> wrappers. React
          then tries to remove or insert relative to nodes that are no longer
          where it left them and throws "Failed to execute 'removeChild' on
          'Node'", crashing the whole page. This took down /welcome for
          non-English signups. Tolerate the mismatch instead of throwing — the
          worst case is a stale translated string, not a dead page.
          See facebook/react#11538.
        */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){if(typeof Node!=="function"||!Node.prototype)return;var r=Node.prototype.removeChild;Node.prototype.removeChild=function(c){if(c.parentNode!==this){return c}return r.apply(this,arguments)};var i=Node.prototype.insertBefore;Node.prototype.insertBefore=function(n,ref){if(ref&&ref.parentNode!==this){return i.call(this,n,null)}return i.apply(this,arguments)}})();`,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var o=localStorage.getItem("inkwell-sidebar-collapsed");if(o==="true"){localStorage.removeItem("inkwell-sidebar-collapsed");localStorage.setItem("inkwell-sidebar-hidden","true")}if(localStorage.getItem("inkwell-sidebar-hidden")==="true")document.body.setAttribute("data-sidebar-hidden","");if(localStorage.getItem("inkwell-eye-comfort")==="true")document.body.classList.add("eye-comfort")}catch(e){}`,
          }}
        />
        <AppShell user={session?.user ?? null} sessionUnavailable={unavailable} season={season} app={appPlatform} navStyle={navStyle}>
          {children}
        </AppShell>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}

/**
 * The season this page is dressed for (lib/seasons.ts): none on a writer's
 * custom domain or a downloaded site, or for a reader who turned it off.
 */
async function currentSeason(settings: Record<string, unknown> | undefined): Promise<SeasonId | null> {
  const season = siteSeason();
  if (!season) return null;
  const h = await headers();
  if (h.get("x-custom-domain") || h.get("x-inkwell-export") === "1") return null;
  const c = await cookies();
  return decorationsOff(settings, c.get(SEASON_COOKIE)?.value, season) ? null : season;
}
