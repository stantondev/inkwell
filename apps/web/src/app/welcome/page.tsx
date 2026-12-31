"use client";

/**
 * Setup for a new member: moving in.
 *
 * A street at dusk with one dark house on it. Each screen asks one light
 * thing and the house answers: a name goes on the mailbox and the lights come
 * on, what they're into appears around it, their picture goes in the attic
 * window, the Look (or the colours) they pick for their page paints it. Then the house rules on one screen,
 * a first page written right here, people to meet, the one membership ask,
 * and the door opens onto their own page.
 *
 * Why it is built this way (2026-12-30): about half of real signups never
 * finished the earlier eight-screen form, nothing was saved until its last
 * screen (so leaving lost everything and nobody could see where people
 * stopped), and most who finished never wrote. So: every screen saves as you
 * leave it, the furthest screen reached is recorded
 * (`settings.onboarding_step`, shown in Admin → Growth), a returning visitor
 * carries on where they stopped, and the first page is written inside setup.
 *
 * Payments are in membership-step.tsx, unchanged in what they call.
 * `/welcome?again=1` replays setup for a member who has already finished.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getSite } from "@/lib/site";
import { useInApp } from "@/lib/use-in-app";
import { SiteLogo } from "@/components/seasonal/site-logo";
import { hand } from "@/app/stamp-album/fonts";
import { pagePattern, type PagePattern, type ProfileHome } from "@/lib/profile-home";
import { PROFILE_THEMES } from "@/lib/profile-themes";
import { lookOf, type LookId } from "@/lib/page-looks";
import { looksFor } from "@/lib/setup-looks";
import { wear } from "@/lib/wear";
import type { AvatarConfig } from "@/lib/avatar-builder-config";
import {
  aboutToHtml,
  cameraFor,
  cleanInterests,
  cleanReasons,
  firstPage,
  firstPagePrivacy,
  furthest,
  htmlToAbout,
  isSetupStep,
  MAX_INTERESTS,
  openingLines,
  progressOf,
  readingMs,
  SETUP_STEPS,
  stepAfter,
  stepBefore,
  stepsFor,
  suggestAbout,
  textToHtml,
  thingShot,
  thingsToTry,
  validHandle,
  type FreeArea,
  type SetupStep,
} from "@/lib/onboarding";
import { Scene, SHOTS, type Neighbour } from "./scene";
import { MembershipStep, type CheckoutReturn } from "./membership-step";
import {
  FaceStep,
  Head,
  HomeStep,
  InterestsStep,
  NameStep,
  PagePreview,
  PageStep,
  PeopleStep,
  RulesStep,
  WallsStep,
  type HandleState,
  type Posted,
  type Writer,
} from "./steps";
import styles from "./welcome.module.css";

const FOLLOW_COOKIE = "inkwell_follow";
/** Set by /get-started?for=chart or ?for=new-year: what this person joined to do, which setup ends on. */
const FOR_COOKIE = "inkwell_for";

function cookie(name: string): string | null {
  const c = document.cookie.split("; ").find((x) => x.startsWith(`${name}=`));
  return c ? decodeURIComponent(c.slice(name.length + 1)) : null;
}

function clearCookie(name: string) {
  document.cookie = `${name}=; path=/; max-age=0`;
}

async function patchMe(body: Record<string, unknown>): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch("/api/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) return { ok: true };
    const data = await res.json().catch(() => ({}));
    return { ok: false, error: typeof data.error === "string" ? data.error : undefined };
  } catch {
    return { ok: false };
  }
}

const KICKERS: Record<SetupStep, string> = {
  arrive: "",
  name: "Moving in",
  interests: "Unpacking",
  face: "Who lives here",
  walls: "Make it yours",
  rules: "On the door",
  page: "Your first page",
  people: "The neighbours",
  lamps: "One last thing",
  home: "You're home",
};

export default function WelcomePage() {
  const router = useRouter();
  const appMode = useInApp();
  const site = getSite();
  const steps = useMemo(() => stepsFor({ selfHosted: site.selfHosted }), [site.selfHosted]);

  const [loaded, setLoaded] = useState(false);
  const [step, setStep] = useState<SetupStep>("arrive");
  // The opening: which line is showing, and where the camera is (sky, street, house).
  const [line, setLine] = useState(0);
  const [arrival, setArrival] = useState(0);
  const opening = useMemo(() => openingLines({ selfHosted: site.selfHosted }), [site.selfHosted]);
  const reachedRef = useRef<SetupStep | null>(null);
  const [still, setStill] = useState(false);
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);

  // Who they are
  const [username, setUsername] = useState("");
  const savedUsernameRef = useRef("");
  const [handleState, setHandleState] = useState<HandleState>(null);
  const [displayName, setDisplayName] = useState("");
  const [heardFrom, setHeardFrom] = useState<string | null>(null);
  const [heardFromDetail, setHeardFromDetail] = useState("");
  const [reasons, setReasons] = useState<string[]>([]);
  const [interests, setInterests] = useState<string[]>([]);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig | null>(null);
  const avatarDirtyRef = useRef(false);
  const [about, setAbout] = useState("");
  // The line as it was loaded. A bio is only saved from here once it has
  // been changed, so a longer or formatted one is never flattened by a visit.
  const savedAboutRef = useRef("");
  const [pronouns, setPronouns] = useState("");

  // Their page: a Look, or their own theme and wallpaper. One at a time.
  const [wearing, setWearing] = useState<LookId | null>(null);
  const [themeId, setThemeId] = useState("default");
  const savedThemeRef = useRef("default");
  const [painted, setPainted] = useState(false);
  const [pattern, setPattern] = useState<PagePattern>("none");
  const savedDressRef = useRef<{ look: LookId | null; pattern: PagePattern }>({ look: null, pattern: "none" });
  const [status, setStatus] = useState("");
  const [agreed, setAgreed] = useState(false);

  // Their first page
  const [pageTitle, setPageTitle] = useState("Hello, Inkwell");
  const [pageText, setPageText] = useState("");
  const [pagePrivacy, setPagePrivacy] = useState<"public" | "private">("public");
  const privacyTouchedRef = useRef(false);
  const titleTouchedRef = useRef(false);
  const [posted, setPosted] = useState<Posted | null>(null);

  // People
  const [writers, setWriters] = useState<Writer[] | null>(null);
  const [followed, setFollowed] = useState<Set<string>>(new Set());
  const [followBusy, setFollowBusy] = useState<Set<string>>(new Set());
  const [followNote, setFollowNote] = useState<{ code: string; message: string } | null>(null);
  const [exchange, setExchange] = useState<"hidden" | "offer" | "asking" | "waiting" | "introduced">("hidden");
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);

  // Membership
  const [tier, setTier] = useState("free");
  const [plan, setPlan] = useState<"free" | "plus" | "founding">("free");
  const [checkout, setCheckout] = useState<CheckoutReturn | null>(null);
  const [cameForChart, setCameForChart] = useState(false);
  const [cameForYear, setCameForYear] = useState(false);
  const arrivedRef = useRef<{ again: boolean; plan: "plus" | "founding" | null; returned: CheckoutReturn | null } | null>(null);

  // ---- Load ---------------------------------------------------------------

  useEffect(() => {
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    setCameForChart(cookie(FOR_COOKIE) === "chart");
    setCameForYear(cookie(FOR_COOKIE) === "new-year");

    // Read the address once. React runs this twice in development, and the
    // second pass would find the address already tidied and miss a return
    // from checkout.
    if (!arrivedRef.current) {
      const planCookie = cookie("inkwell_plan");
      if (planCookie) clearCookie("inkwell_plan");
      const params = new URLSearchParams(window.location.search);
      const back = params.get("checkout");
      arrivedRef.current = {
        again: params.get("again") === "1",
        plan: planCookie === "plus" || planCookie === "founding" ? planCookie : null,
        returned: back === "success" || back === "canceled" ? { state: back, type: params.get("type") } : null,
      };
      if (arrivedRef.current.returned) window.history.replaceState({}, "", "/welcome");
    }
    const { again, plan: chosenPlan, returned } = arrivedRef.current;
    if (chosenPlan) setPlan(chosenPlan);
    if (returned) setCheckout(returned);

    fetch("/api/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const user = data?.data;
        if (!user) return;
        const settings = (user.settings ?? {}) as Record<string, unknown>;

        // Already moved in: this page has nothing for them.
        if (settings.onboarded === true && !again && !returned) {
          router.replace("/feed");
          return;
        }

        if (user.username) {
          setUsername(user.username);
          savedUsernameRef.current = user.username;
        }
        if (user.display_name && user.display_name !== user.username) setDisplayName(user.display_name);
        if (user.avatar_url) setAvatarUrl(user.avatar_url);
        if (user.avatar_config) setAvatarConfig(user.avatar_config);
        if (user.pronouns) setPronouns(user.pronouns);
        const line = htmlToAbout(user.bio_html ?? user.bio);
        setAbout(line);
        savedAboutRef.current = line;
        if (user.profile_status) setStatus(user.profile_status);
        if (user.profile_theme) {
          setThemeId(user.profile_theme);
          savedThemeRef.current = user.profile_theme;
          if (user.profile_theme !== "default") setPainted(true);
        }
        if (user.profile_home) {
          const home = user.profile_home as ProfileHome;
          savedDressRef.current = { look: lookOf(home), pattern: pagePattern(home) };
          setPattern(savedDressRef.current.pattern);
          setWearing(savedDressRef.current.look);
          if (savedDressRef.current.look) setPainted(true);
        }
        const mine = cleanInterests(settings.interests);
        const why = cleanReasons(settings.here_for);
        setInterests(mine);
        setReasons(why);
        setPagePrivacy(firstPagePrivacy(why));
        setPageTitle(firstPage(mine, why).title);
        if (settings.guidelines_accepted === true) setAgreed(true);
        if (user.subscription_tier) setTier(user.subscription_tier);
        if (user.subscription_tier === "plus") setPlan("plus");

        const reached = isSetupStep(settings.onboarding_step) ? settings.onboarding_step : null;
        reachedRef.current = reached;
        if (returned && steps.includes("lamps")) {
          setStep("lamps");
        } else if (!again && reached && reached !== "arrive" && steps.includes(reached)) {
          // Come back to where they stopped. "home" is only reached by finishing.
          setStep(reached === "home" ? stepBefore(steps, "home") : reached);
          if (SETUP_STEPS.indexOf(reached) > SETUP_STEPS.indexOf("walls")) setPainted(true);
        }
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- The opening -------------------------------------------------------

  // Each line stays up long enough to read (`readingMs`), then the next
  // takes its place. The camera drifts down to the street under the first
  // line and starts toward the house just before the last one.
  useEffect(() => {
    if (!loaded || step !== "arrive") return;
    if (still || line >= opening.length) {
      setLine(opening.length);
      setArrival(2);
      return;
    }
    const stay = readingMs(opening[line]);
    const timers = [setTimeout(() => setLine(line + 1), stay)];
    if (line === 0) {
      timers.push(setTimeout(() => setArrival((n) => Math.max(n, 1)), 900));
    } else {
      setArrival((n) => Math.max(n, 1));
    }
    if (line === opening.length - 1) timers.push(setTimeout(() => setArrival(2), Math.max(0, stay - 1500)));
    return () => timers.forEach(clearTimeout);
  }, [loaded, step, still, line, opening]);

  // ---- Where the scene is free of the card -------------------------------

  const shellRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [free, setFree] = useState<FreeArea>({ x: 0, y: 0, w: 1, h: 1 });
  // On a small screen the whole yard is too small to see what a tap added,
  // so the camera goes to the new thing for a moment and comes back.
  const [look, setLook] = useState<string | null>(null);
  const lookTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function lookAt(key: string) {
    if (still || cameraFor(SHOTS.yard, free).z >= 0.85) return;
    if (lookTimer.current) clearTimeout(lookTimer.current);
    setLook(key);
    lookTimer.current = setTimeout(() => setLook(null), 2100);
  }
  useEffect(() => () => { if (lookTimer.current) clearTimeout(lookTimer.current); }, []);

  const measure = useCallback(() => {
    const shell = shellRef.current;
    if (!shell) return;
    const w = shell.clientWidth;
    const h = shell.clientHeight;
    setSize((s) => (s && s.w === w && s.h === h ? s : { w, h }));
    const card = cardRef.current;
    let next: FreeArea;
    if (!card) {
      next = { x: 0, y: h * 0.06, w, h: h * 0.62 };
    } else {
      // The card's settled place, not where an entrance animation has it.
      const left = card.offsetLeft;
      const top = card.offsetTop - (w > 860 ? card.offsetHeight / 2 : 0);
      next = w > 860
        ? { x: 24, y: 24, w: Math.max(1, left - 48), h: h - 48 }
        : { x: 8, y: 52, w: w - 16, h: Math.max(1, top - 60) };
    }
    setFree((f) => (f.x === next.x && f.y === next.y && f.w === next.w && f.h === next.h ? f : next));
  }, []);

  useEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (shellRef.current) ro.observe(shellRef.current);
    if (cardRef.current) ro.observe(cardRef.current);
    return () => ro.disconnect();
  }, [measure, step, loaded]);

  // ---- Handle check ------------------------------------------------------

  useEffect(() => {
    if (!username) {
      setHandleState(null);
      return;
    }
    if (!validHandle(username)) {
      setHandleState("invalid");
      return;
    }
    if (username === savedUsernameRef.current) {
      setHandleState("free");
      return;
    }
    setHandleState("checking");
    let stale = false;
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/username-available?username=${encodeURIComponent(username)}`);
        if (stale) return;
        if (res.ok) {
          const data = await res.json();
          setHandleState(data.available ? "free" : "taken");
        } else {
          // The server checks again on save; an unreachable check must not block.
          setHandleState(null);
        }
      } catch {
        if (!stale) setHandleState(null);
      }
    }, 350);
    return () => {
      stale = true;
      clearTimeout(t);
    };
  }, [username]);

  // ---- Saving ------------------------------------------------------------

  /** The furthest screen reached, for Admin and for coming back later. */
  function mark(next: SetupStep): SetupStep {
    reachedRef.current = furthest(reachedRef.current, next);
    return reachedRef.current;
  }

  async function saveName(next: SetupStep): Promise<boolean> {
    const handle = username.trim();
    if (handle && handle !== savedUsernameRef.current) {
      try {
        const res = await fetch("/api/me/username", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: handle }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setError(data.errors?.username?.[0] ?? data.error ?? "That address didn't save. Try another.");
          return false;
        }
        savedUsernameRef.current = handle;
      } catch {
        setError("We couldn't reach Inkwell just now. Please try again.");
        return false;
      }
    }
    const res = await patchMe({
      ...(displayName.trim() ? { display_name: displayName.trim() } : {}),
      settings: { onboarding_step: mark(next) },
    });
    if (!res.ok) {
      setError(res.error ?? "That didn't save. Please try again.");
      return false;
    }
    return true;
  }

  async function uploadAvatar(): Promise<void> {
    if (!avatarDirtyRef.current || !avatarUrl || !avatarUrl.startsWith("data:")) return;
    avatarDirtyRef.current = false;
    try {
      const res = await fetch("/api/me/avatar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: avatarUrl }),
      });
      if (!res.ok) avatarDirtyRef.current = true;
    } catch {
      avatarDirtyRef.current = true;
    }
  }

  /** The Look or wallpaper, if it changed. The rest of the page is left as it is. */
  async function saveDress(): Promise<void> {
    const was = savedDressRef.current;
    const changes = {
      ...(wearing !== was.look ? { look: wearing } : {}),
      ...(pattern !== was.pattern ? { pattern } : {}),
    };
    if (Object.keys(changes).length === 0) return;
    const res = await wear(changes);
    // If it didn't save, the next save tries again; it can also be set from Decorate.
    if (res.home) savedDressRef.current = { look: wearing, pattern };
  }

  /**
   * A newly picked theme, with its own colours and type: a member going through
   * setup again may have others saved, which would show over the new theme.
   */
  function themeFields(): Record<string, unknown> {
    if (themeId === savedThemeRef.current) return {};
    return {
      profile_theme: themeId,
      profile_background_color: null,
      profile_accent_color: null,
      profile_foreground_color: null,
      profile_font: PROFILE_THEMES.find((t) => t.id === themeId)?.defaultFont ?? null,
    };
  }

  /** Everything setup has gathered. Used before a checkout and at the end. */
  async function saveAll(opts: { next: SetupStep; onboarded?: boolean }): Promise<boolean> {
    await uploadAvatar();
    await saveDress();
    const theme = themeId;
    const res = await patchMe({
      ...(displayName.trim() ? { display_name: displayName.trim() } : {}),
      ...(about.trim() && about.trim() !== savedAboutRef.current ? { bio_html: aboutToHtml(about) } : {}),
      ...(pronouns.trim() ? { pronouns: pronouns.trim() } : {}),
      ...(status.trim() ? { profile_status: status.trim() } : {}),
      ...themeFields(),
      ...(avatarConfig ? { avatar_config: avatarConfig } : {}),
      settings: {
        onboarding_step: mark(opts.next),
        interests,
        here_for: reasons,
        // Written only once they have agreed on the rules screen.
        ...(agreed ? { guidelines_accepted: true } : {}),
        ...(opts.onboarded ? { onboarded: true } : {}),
      },
    });
    if (res.ok) savedThemeRef.current = theme;
    return res.ok;
  }

  /** Saves the screen being left. Quietly: `saveAll` sends it all again later. */
  function saveLeaving(from: SetupStep, next: SetupStep) {
    const settings: Record<string, unknown> = { onboarding_step: mark(next) };
    const body: Record<string, unknown> = { settings };
    if (from === "interests") {
      settings.interests = interests;
      settings.here_for = reasons;
    } else if (from === "face") {
      void uploadAvatar();
      if (about.trim() && about.trim() !== savedAboutRef.current) body.bio_html = aboutToHtml(about);
      if (pronouns.trim()) body.pronouns = pronouns.trim();
      if (avatarConfig) body.avatar_config = avatarConfig;
    } else if (from === "walls") {
      void saveDress();
      Object.assign(body, themeFields());
      if (status.trim()) body.profile_status = status.trim();
    }
    const theme = themeId;
    void patchMe(body).then((res) => {
      if (res.ok && "profile_theme" in body) savedThemeRef.current = theme;
    });
  }

  // ---- Moving between screens --------------------------------------------

  function show(next: SetupStep) {
    setError("");
    setStep(next);
  }

  async function forward() {
    if (working) return;
    const next = stepAfter(steps, step);
    setError("");

    if (step === "name") {
      setWorking(true);
      const ok = await saveName(next);
      setWorking(false);
      if (!ok) return;
    } else if (step === "rules") {
      // Agreement is a record: it has to be saved before going on.
      setWorking(true);
      const res = await patchMe({ settings: { guidelines_accepted: true, onboarding_step: mark(next) } });
      setWorking(false);
      if (!res.ok) {
        setError(res.error ?? "That didn't save. Please try again.");
        return;
      }
      setAgreed(true);
    } else if (next === "home") {
      setWorking(true);
      const ok = await saveAll({ next, onboarded: true });
      setWorking(false);
      if (!ok) {
        setError("We couldn't save the last of it. Please try again.");
        return;
      }
    } else {
      saveLeaving(step, next);
    }

    if (step === "interests") {
      if (!privacyTouchedRef.current) setPagePrivacy(firstPagePrivacy(reasons));
      if (!titleTouchedRef.current) setPageTitle(firstPage(interests, reasons).title);
    }
    if (step === "walls") setPainted(true);
    show(next);
  }

  /** On without doing this screen's thing. Still recorded as reached. */
  function skip() {
    const next = stepAfter(steps, step);
    void patchMe({ settings: { onboarding_step: mark(next) } });
    show(next);
  }

  function back() {
    show(stepBefore(steps, step));
  }

  // ---- First page --------------------------------------------------------

  async function post(kind: "publish" | "draft") {
    if (working) return;
    const html = textToHtml(pageText);
    if (!html) return;
    setWorking(true);
    setError("");
    try {
      const res = await fetch("/api/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: pageTitle.trim() || prompt.title,
          body_html: html,
          privacy: kind === "draft" ? "private" : pagePrivacy,
          ...(kind === "draft" ? { status: "draft" } : {}),
          ...(kind === "publish" && pagePrivacy === "public" ? { tags: ["introduction"], category: "personal" } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const first = data.errors ? Object.values(data.errors as Record<string, string[]>)[0]?.[0] : null;
        setError(typeof data.error === "string" ? data.error : first ?? "That didn't save. Please try again.");
        return;
      }
      const slug = data?.data?.slug as string | undefined;
      setPosted({
        kind: kind === "draft" ? "draft" : pagePrivacy === "public" ? "published" : "private",
        path: slug ? `/${savedUsernameRef.current}/${slug}` : null,
      });
    } catch {
      setError("We couldn't reach Inkwell just now. Please try again.");
    } finally {
      setWorking(false);
    }
  }

  // ---- People ------------------------------------------------------------

  useEffect(() => {
    if (step !== "people") return;
    let stale = false;
    const first = cookie(FOLLOW_COOKIE);
    const query = new URLSearchParams({ limit: "6" });
    if (interests.length) query.set("interests", interests.join(","));
    if (first && /^[A-Za-z0-9_]{1,30}$/.test(first)) query.set("first", first);
    fetch(`/api/discover/writers?${query}`)
      .then((r) => (r.ok ? r.json() : { data: [] }))
      .then((d) => !stale && setWriters(Array.isArray(d.data) ? d.data.slice(0, 7) : []))
      .catch(() => !stale && setWriters([]));

    fetch("/api/pen-pal-exchange")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (stale) return;
        const s = d?.data;
        if (!s) return;
        if (s.state === "waiting") setExchange("waiting");
        else if (s.state === "introduced") setExchange("introduced");
        else if (s.can_join) setExchange("offer");
      })
      .catch(() => {});

    fetch("/api/invite-code")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => !stale && typeof d?.url === "string" && setInviteUrl(d.url))
      .catch(() => {});
    return () => {
      stale = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // The writer they tried to follow before they had a line about themselves.
  const waitingFollowRef = useRef<Writer | null>(null);

  async function saveAboutThenFollow(line: string) {
    const clean = line.replace(/\s+/g, " ").trim();
    if (!clean) return;
    const res = await patchMe({ bio_html: aboutToHtml(clean) });
    if (!res.ok) {
      setFollowNote({ code: "", message: res.error ?? "That didn't save. Please try again." });
      return;
    }
    setAbout(clean);
    savedAboutRef.current = clean;
    setFollowNote(null);
    const w = waitingFollowRef.current;
    waitingFollowRef.current = null;
    if (w) await follow(w);
  }

  async function follow(w: Writer) {
    if (followed.has(w.id) || followBusy.has(w.id)) return;
    setFollowBusy((s) => new Set(s).add(w.id));
    setFollowNote(null);
    try {
      const res = await fetch(`/api/follow/${w.username}`, { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data.code === "bio_required") waitingFollowRef.current = w;
        setFollowNote({
          code: typeof data.code === "string" ? data.code : "",
          message: typeof data.error === "string" ? data.error : "That didn't go through. You can follow writers later from Explore.",
        });
        return;
      }
      setFollowed((s) => new Set(s).add(w.id));
      if (w.brought_you) clearCookie(FOLLOW_COOKIE);
    } catch {
      setFollowNote({ code: "", message: "That didn't go through. You can follow writers later from Explore." });
    } finally {
      setFollowBusy((s) => {
        const next = new Set(s);
        next.delete(w.id);
        return next;
      });
    }
  }

  async function askForPenPal() {
    setExchange("asking");
    try {
      const res = await fetch("/api/pen-pal-exchange", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) setExchange(data.matched ? "introduced" : "waiting");
      else setExchange(data.code === "waiting" ? "waiting" : "hidden");
    } catch {
      setExchange("offer");
    }
  }

  // ---- What the scene shows ----------------------------------------------

  const neighbours: Neighbour[] = useMemo(() => {
    if (step !== "people" && step !== "lamps" && step !== "home") return [];
    return (writers ?? []).slice(0, 4).map((w) => ({
      name: w.display_name ?? w.username,
      avatarUrl: w.avatar_url,
      followed: followed.has(w.id),
    }));
  }, [writers, followed, step]);

  const order = SETUP_STEPS.indexOf(step);
  const past = (s: SetupStep) => order > SETUP_STEPS.indexOf(s);
  const lit = step !== "arrive" && (displayName.trim().length > 0 || past("name"));
  const prompt = useMemo(() => firstPage(interests, reasons), [interests, reasons]);
  const pointers = useMemo(
    () => thingsToTry(interests, reasons, { cameForChart, selfHosted: site.selfHosted, wearing: !!wearing }),
    [interests, reasons, cameForChart, site.selfHosted, wearing]
  );
  const looks = useMemo(() => looksFor(interests), [interests]);
  const shownName = displayName.trim() || username;
  const canName = handleState !== "taken" && handleState !== "invalid" && handleState !== "checking" && !!username;

  // ---- Render ------------------------------------------------------------

  const head = (title: string, lede?: React.ReactNode) => (
    <Head key={step} kicker={KICKERS[step]} title={title}>{lede}</Head>
  );

  const foot = (opts: { next: string; disabled?: boolean; skip?: string | null; onNext?: () => void; back?: boolean }) => (
    <div className={styles.foot}>
      {opts.back === false ? <span /> : <button type="button" className={styles.quiet} onClick={back}>Back</button>}
      <div className={styles.footRight}>
        {opts.skip && <button type="button" className={styles.quiet} onClick={skip}>{opts.skip}</button>}
        <button type="button" className={styles.next} onClick={opts.onNext ?? forward} disabled={opts.disabled || working}>
          {working ? "Saving…" : opts.next}
        </button>
      </div>
    </div>
  );

  return (
    <div ref={shellRef} data-welcome className={`${styles.shell} ${hand.variable} ${step === "arrive" ? styles.slow : ""}`}>
      {size && (
        <Scene
          step={step}
          arrival={arrival}
          size={size}
          free={free}
          name={step === "arrive" ? "" : shownName}
          lit={lit}
          avatarUrl={past("interests") ? avatarUrl : null}
          interests={step === "arrive" || step === "name" ? [] : interests}
          reasons={step === "arrive" || step === "name" ? [] : reasons}
          pattern={painted || step === "walls" ? pattern : "none"}
          themeId={painted || step === "walls" ? themeId : null}
          wearing={wearing}
          rules={agreed && past("rules") ? "agreed" : step === "rules" ? (agreed ? "agreed" : "pinned") : "none"}
          wrote={!!posted}
          sent={posted?.kind === "published"}
          neighbours={neighbours}
          doorOpen={step === "home"}
          still={still}
          shot={step === "interests" && look ? thingShot(look) ?? undefined : undefined}
          quick={step === "interests" && !!look}
        />
      )}
      <div className={styles.brand}><SiteLogo className={styles.brandLogo} /></div>

      {!loaded && <p className={styles.loading}>Finding your street…</p>}

      {loaded && step === "arrive" && (
        // A tap anywhere moves to the next line; Skip goes straight to the end.
        <div className={styles.arrival} onClick={() => setLine((n) => Math.min(opening.length, n + 1))}>
          <p key={line} className={styles.arrivalLine} aria-live="polite">
            {line < opening.length ? opening[line] : <>One house is still dark. <em>It&rsquo;s yours.</em></>}
          </p>
          <div className={styles.arrivalActions}>
            {line >= opening.length ? (
              <>
                <button type="button" className={styles.enter} onClick={(e) => { e.stopPropagation(); mark("name"); void patchMe({ settings: { onboarding_step: reachedRef.current } }); show("name"); }}>
                  Move in
                </button>
                <p className={styles.arrivalSub} style={{ margin: 0 }}>About two minutes. You can skip most of it.</p>
              </>
            ) : (
              <button type="button" className={styles.skipIntro} onClick={(e) => { e.stopPropagation(); setLine(opening.length); }}>
                Skip
              </button>
            )}
          </div>
        </div>
      )}

      {loaded && step !== "arrive" && (
        <div ref={cardRef} className={`${styles.card} ${step === "lamps" ? styles.cardWide : ""}`} role="region" aria-label="Setting up your account">
          <div className={styles.progress} role="progressbar" aria-label="Setup" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progressOf(steps, step) * 100)}>
            <div className={styles.progressFill} style={{ width: `${progressOf(steps, step) * 100}%` }} />
          </div>

          {step === "name" && (
            <>
              <div key="name" className={styles.body}>
                {head("First, a name for the mailbox", cameForChart
                  ? "Your birth chart is waiting at the end. This takes about two minutes."
                  : cameForYear
                  ? "The page you wrote is waiting at the end. This takes about two minutes."
                  : "This is how people here will know you. You can change it later.")}
                <NameStep
                  displayName={displayName}
                  onDisplayName={setDisplayName}
                  username={username}
                  onUsername={setUsername}
                  handleState={handleState}
                  host={site.host}
                  heardFrom={heardFrom}
                  heardFromDetail={heardFromDetail}
                  onHeardFrom={(id, detail) => {
                    setHeardFrom(id);
                    setHeardFromDetail(detail);
                    // Saved the moment it's picked, so it counts even if they leave.
                    if (id) void patchMe({ heard_from: id, heard_from_detail: id === "other" ? detail.trim().slice(0, 200) : "" });
                  }}
                />
                {error && <p className={styles.error} role="alert">{error}</p>}
              </div>
              {foot({ next: "Next", disabled: !canName, back: false })}
            </>
          )}

          {step === "interests" && (
            <>
              <div key="interests" className={styles.body}>
                {head(`What should we unpack${displayName.trim() ? `, ${displayName.trim().split(/\s+/)[0]}` : ""}?`, "Tap whatever fits. Watch the house.")}
                <InterestsStep
                  reasons={reasons}
                  interests={interests}
                  onReason={(id) => {
                    if (!reasons.includes(id)) lookAt(`reason:${id}`);
                    setReasons((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
                  }}
                  onInterest={(id) => {
                    if (!interests.includes(id) && interests.length < MAX_INTERESTS) lookAt(id);
                    setInterests((list) =>
                      list.includes(id) ? list.filter((x) => x !== id) : list.length >= MAX_INTERESTS ? list : [...list, id]
                    );
                  }}
                />
              </div>
              {foot({ next: interests.length + reasons.length ? "Next" : "Skip" })}
            </>
          )}

          {step === "face" && (
            <>
              <div key="face" className={styles.body}>
                {head("A face for the window", "A photo, or an alien drawn in ink. Roll until one feels like you.")}
                <FaceStep
                  name={shownName}
                  avatarUrl={avatarUrl}
                  avatarConfig={avatarConfig}
                  onAvatar={(uri, config) => {
                    setAvatarUrl(uri);
                    setAvatarConfig(config);
                    avatarDirtyRef.current = !!uri;
                  }}
                  about={about}
                  aboutSuggestion={suggestAbout(interests)}
                  onAbout={setAbout}
                  pronouns={pronouns}
                  onPronouns={setPronouns}
                />
              </div>
              {foot({ next: "Next" })}
            </>
          )}

          {step === "walls" && (
            <>
              <div key="walls" className={styles.body}>
                {head("Now make it yours", "Your page can look any way you like. Put on a ready-made Look or pick your own colors, and change your mind whenever you want.")}
                <WallsStep
                  preview={
                    <PagePreview
                      host={site.host}
                      username={username}
                      name={shownName}
                      avatarUrl={avatarUrl}
                      status={status}
                      about={about}
                      wearing={wearing}
                      themeId={themeId}
                      pattern={pattern}
                    />
                  }
                  looks={looks}
                  wearing={wearing}
                  onWear={(id) => { setWearing(id); if (id) setPainted(true); }}
                  ownFirst={savedThemeRef.current !== "default" || savedDressRef.current.pattern !== "none" || (painted && !wearing)}
                  themeId={themeId}
                  onTheme={(id) => { setThemeId(id); setPainted(true); }}
                  pattern={pattern}
                  onPattern={setPattern}
                  status={status}
                  onStatus={setStatus}
                />
              </div>
              {foot({ next: "Next" })}
            </>
          )}

          {step === "rules" && (
            <>
              <div key="rules" className={styles.body}>
                {head("The house rules", `${site.name} stays a good place because the people in it agree to a few things.`)}
                <RulesStep />
                {error && <p className={styles.error} role="alert">{error}</p>}
              </div>
              {foot({ next: agreed ? "Next" : "I agree" })}
            </>
          )}

          {step === "page" && (
            <>
              <div key="page" className={styles.body}>
                {head(posted ? "The chimney's going" : "Write the first page", posted ? undefined : "Start right here. A few lines is plenty, and a page with something on it is what makes this place yours.")}
                <PageStep
                  prompt={prompt}
                  title={pageTitle}
                  onTitle={(v) => { titleTouchedRef.current = true; setPageTitle(v); }}
                  text={pageText}
                  onText={setPageText}
                  privacy={pagePrivacy}
                  onPrivacy={(p) => { privacyTouchedRef.current = true; setPagePrivacy(p); }}
                  posted={posted}
                />
                {!posted && pageText.trim() && (
                  <button type="button" className={styles.linkish} onClick={() => post("draft")} disabled={working}>
                    Keep it as a draft instead
                  </button>
                )}
                {error && <p className={styles.error} role="alert">{error}</p>}
              </div>
              {posted
                ? foot({ next: "Next" })
                : foot({
                    next: pagePrivacy === "public" ? "Publish it" : "Save it",
                    disabled: !pageText.trim(),
                    onNext: () => post("publish"),
                    skip: "Not yet",
                  })}
            </>
          )}

          {step === "people" && (
            <>
              <div key="people" className={styles.body}>
                {head("Meet the street", "Follow someone and their public entries come to your Feed. If they follow back, you're pen pals and can write each other letters.")}
                <PeopleStep
                  writers={writers}
                  followed={followed}
                  busy={followBusy}
                  onFollow={follow}
                  followNote={followNote}
                  aboutSuggestion={about || suggestAbout(interests)}
                  onAbout={saveAboutThenFollow}
                  exchange={exchange}
                  onExchange={askForPenPal}
                  inviteUrl={inviteUrl}
                />
              </div>
              {foot({ next: "Next" })}
            </>
          )}

          {step === "lamps" && (
            <MembershipStep
              key="lamps"
              appMode={appMode}
              initialTier={plan}
              currentTier={tier}
              checkout={checkout}
              beforeCheckout={() => saveAll({ next: "lamps" })}
              onBack={back}
              onDone={forward}
              head={head("Who keeps the lamps lit", `Writing on ${site.name} is free. It has no ads and no investors: the people who live here pay the bills.`)}
            />
          )}

          {step === "home" && (
            <>
              <div key="home" className={styles.body}>
                {head(`Welcome home${displayName.trim() ? `, ${displayName.trim().split(/\s+/)[0]}` : ""}`, `Your page is at ${site.host}/${savedUsernameRef.current || username}. The door's open.`)}
                <HomeStep pointers={pointers} />
              </div>
              <div className={styles.homeFoot}>
                {cameForChart ? (
                  <button type="button" className={styles.next} onClick={() => { clearCookie(FOR_COOKIE); window.location.href = "/chart"; }}>
                    Make your birth chart
                  </button>
                ) : cameForYear ? (
                  <button type="button" className={styles.next} onClick={() => { clearCookie(FOR_COOKIE); window.location.href = "/new-year"; }}>
                    Seal your New Year page
                  </button>
                ) : (
                  <button type="button" className={styles.next} onClick={() => { window.location.href = `/${savedUsernameRef.current || username}`; }}>
                    Go to my page
                  </button>
                )}
                <button type="button" className={styles.nextGhost} onClick={() => { window.location.href = "/feed"; }}>
                  See what people are writing
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
