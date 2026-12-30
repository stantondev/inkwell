"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Glyph } from "@/components/astro/glyph";
import { SIGNS } from "@/lib/astro/chart";
import { birthDayText, birthMoment } from "@/lib/astro/deep";
import { readChapters, readChart, readTransits, type ChapterReading, type ReadKey, type Reading } from "@/lib/astro/read";
import { skyPromptFor } from "@/lib/astro/sky-prompt-text";
import { skyPartId, skyPointId, type SkyPart } from "@/lib/astro/sky-prompts";
import { standoutsOf } from "@/lib/astro/standouts";
import { loadTrio } from "@/lib/astro/trio";
import { DIGNITY_WORDS } from "@/lib/astro/words";
import type { Named } from "@/lib/astro/words/trios/types";
import { trackFeature } from "@/lib/usage";
import { CHAPTER_KEY, chaptersFor, keyTarget, neighbour, parseHash, type ChapterId } from "./chapters";
import {
  AspectsChapter, HousesChapter, NowChapter, OpenAll, OverviewChapter, PatternsChapter, PlanetsChapter,
  PortraitChapter, YearsChapter, type ChapterCtx,
} from "./chart-chapters";
import { ChartFilm } from "./chart-film";
import { ChartFilmShare } from "./chart-film-share";
import { PointBody, PointGlyph, where } from "./chart-parts";
import { ChartSky, type SkyMark } from "./chart-sky";
import { ChartWheel } from "./chart-wheel";
import type { ChartData, PageBody, SaveBody } from "./chart-room";
import { PageControl } from "./page-control";
import { SkyPrompts, WriteAbout } from "./write-about";
import styles from "./chart.module.css";

interface Props {
  data: ChartData;
  username: string;
  save: (body: SaveBody) => Promise<string | null>;
  setPage: (body: PageBody) => Promise<string | null>;
  remove: () => Promise<string | null>;
  onRedo: () => void;
  /** The chart was made a moment ago: offer its film straight away. */
  fresh?: boolean;
}

/** Chapters whose long lists start folded, and so get an "Open them all". */
const FOLDED: ChapterId[] = ["portrait", "planets", "houses", "years"];
/** The part of the chart each chapter is written about (lib/astro/sky-prompts.ts). */
const WRITE_PART: Partial<Record<ChapterId, SkyPart>> = {
  portrait: "portrait", planets: "planets", aspects: "aspects", houses: "houses", patterns: "patterns", now: "now", years: "years",
};

export function ChartView({ data, username, save, setPage, remove, onRedo, fresh = false }: Props) {
  const { chart } = data;
  const [selected, setSelected] = useState<ReadKey | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [flat, setFlat] = useState(false);
  const [film, setFilm] = useState(fresh);
  const [trio, setTrio] = useState<Named | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  const [years, setYears] = useState<ChapterReading[] | null>(null);
  const [jump, setJump] = useState<{ t: number; n: number } | null>(null);
  const [enterSky, setEnterSky] = useState(0);
  const [sharing, setSharing] = useState(false);
  // The chapter being read. The server and the first draw in the browser both show the first one; the address
  // and the chapter you were on last are applied after that (see the effect below).
  const [chapter, setChapter] = useState<ChapterId>("overview");
  const [openRow, setOpenRow] = useState<string | null>(null);
  const [turn, setTurn] = useState(0);
  const [pageOpen, setPageOpen] = useState(false);
  const heroRef = useRef<HTMLElement>(null);
  const chapterRef = useRef<HTMLElement>(null);
  const pageRef = useRef<HTMLElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  // What to do once a chapter has been drawn: bring it into view, and where to put the keyboard.
  const after = useRef<{ scroll: boolean; focus: "chapter" | "tab" | null; part?: string } | null>(null);

  const reading = useMemo(() => readChart(chart), [chart]);
  const born = useMemo(() => birthMoment(chart), [chart]);
  const bornOn = useMemo(() => birthDayText(chart), [chart]);
  const { byKey, aspects, portrait, houses, patterns } = reading;
  const standouts = useMemo(() => standoutsOf(reading), [reading]);
  const sun = byKey.get("sun")!;
  const moon = byKey.get("moon")!;
  const rising = byKey.get("asc");
  const picked = selected ? byKey.get(selected) ?? null : null;
  const transits = useMemo(() => (now ? readTransits(chart, now) : []), [chart, now]);
  const unsure = !!(sun.either || moon.either);
  const risingSign = rising ? rising.sign : null;

  const chapters = useMemo(
    () => chaptersFor({ houses: !!houses, patterns: patterns.length > 0, years: !!born }),
    [houses, patterns.length, born]
  );
  const at = Math.max(0, chapters.findIndex((c) => c.id === chapter));
  const current = chapters[at];
  const previous = neighbour(chapters, current.id, -1);
  const next = neighbour(chapters, current.id, 1);

  // Anything that depends on today's date waits until the page is in the browser.
  useEffect(() => {
    const id = window.setTimeout(() => {
      const today = new Date();
      setNow(today);
      setYears(readChapters(chart, today));
    }, 60);
    return () => window.clearTimeout(id);
  }, [chart]);

  useEffect(() => {
    let live = true;
    const naming = unsure ? Promise.resolve(null) : loadTrio(sun.sign, moon.sign, risingSign);
    naming.then((named) => { if (live) setTrio(named); });
    return () => { live = false; };
  }, [sun.sign, moon.sign, risingSign, unsure]);

  const marks = useMemo<SkyMark[]>(
    () => (years ?? []).flatMap((c) => c.times.map((t) => ({ key: c.key, name: c.name, at: t.from.getTime(), age: t.age }))),
    [years]
  );

  /**
   * Turn to a chapter. `quiet` leaves the address alone (it is already right: we got here from it). A planet's
   * row can be opened on arrival, and `part` brings one piece of the chapter into view instead of its top.
   */
  const go = useCallback((id: ChapterId, how: { scroll?: boolean; focus?: "chapter" | "tab" | null; open?: string; part?: "writing"; quiet?: boolean } = {}) => {
    setChapter(id);
    setOpenRow(how.open ?? null);
    try { window.localStorage.setItem(CHAPTER_KEY, id); } catch { /* private mode: nothing to remember */ }
    if (!how.quiet) {
      const hash = how.open ? `#planet-${how.open}` : how.part ? `#${how.part}` : id === "overview" ? "" : `#${id}`;
      window.history.replaceState(null, "", hash || window.location.pathname + window.location.search);
    }
    after.current = { scroll: how.scroll !== false, focus: how.focus ?? null, part: how.part };
    setTurn((n) => n + 1);
    if (id !== "overview") trackFeature("chart_chapters");
  }, []);

  // Once the chapter is drawn: bring it into view and hand over the keyboard.
  useEffect(() => {
    const todo = after.current;
    after.current = null;
    if (!todo) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (todo.scroll) {
      // The first chapter is the sky and what stands out, so it starts at the sky.
      const target = todo.part ? document.getElementById(todo.part) : chapter === "overview" ? heroRef.current : chapterRef.current;
      target?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    }
    if (todo.focus === "chapter") chapterRef.current?.focus({ preventScroll: true });
    if (todo.focus === "tab") document.getElementById(`chart-tab-${chapter}`)?.focus({ preventScroll: true });
  }, [turn]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep the chapter you're on in view on the bar (it scrolls sideways on a phone).
  useEffect(() => {
    const list = tabsRef.current;
    const tab = document.getElementById(`chart-tab-${current.id}`);
    if (!list || !tab) return;
    const left = tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2;
    list.scrollTo({ left: Math.max(0, left), behavior: "auto" });
  }, [current.id]);

  // The address decides the chapter (`/chart#planets`, `#planet-mars`, `#your-page`); with none, pick up where
  // you left off. In-page links are plain anchors, so they arrive here too. This runs once, on arrival, and then
  // only when the address changes: saving a setting must never move the page.
  const chaptersNow = useRef(chapters);
  useEffect(() => { chaptersNow.current = chapters; }, [chapters]);
  useEffect(() => {
    const apply = (arriving: boolean) => {
      const list = chaptersNow.current;
      const target = parseHash(window.location.hash, list);
      if (target?.kind === "page") {
        setPageOpen(true);
        window.setTimeout(() => pageRef.current?.scrollIntoView({ block: "start" }), 60);
      } else if (target?.kind === "chapter") {
        go(target.chapter, { open: target.open, part: target.part, quiet: true });
      } else if (arriving) {
        let kept: string | null = null;
        try { kept = window.localStorage.getItem(CHAPTER_KEY); } catch { /* fine */ }
        const found = list.find((c) => c.id === kept);
        // Back on the chapter, but the page stays at the top: the reader scrolls down to it when ready.
        if (found && found.id !== "overview") go(found.id, { scroll: false, quiet: true });
      }
    };
    apply(true);
    const onHash = () => apply(false);
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [go]);

  async function change(body: SaveBody, done = "Saved") {
    setBusy(true);
    setNote(null);
    const error = await save(body);
    setBusy(false);
    setNote(error ?? done);
  }

  const show = useCallback((key: ReadKey) => {
    setSelected(key);
    heroRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const seeSky = useCallback((t: number) => {
    setFlat(false);
    setJump((j) => ({ t, n: (j?.n ?? 0) + 1 }));
    heroRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const promptFor = useCallback((id: string) => skyPromptFor(id, reading, trio), [reading, trio]);

  const ctx: ChapterCtx = { chart, reading, now, transits, years, born, busy, change, show, seeSky, openRow, username };

  return (
    <SkyPrompts.Provider value={promptFor}>
    <article className={styles.view}>
      <header className={styles.head}>
        <div>
          <p className={styles.kicker}>Your birth chart</p>
          <h1 className={styles.title}>
            {trio ? trio.name : `${sun.signName} Sun, ${moon.signName} Moon${rising ? `, ${rising.signName} rising` : ""}`}
          </h1>
          <p className={styles.trioSigns}>
            <span><Glyph name="sun" size={15} /> {sun.signName} Sun</span>
            <span><Glyph name="moon" size={15} /> {moon.signName} Moon</span>
            {rising && <span><PointGlyph k="asc" size={15} /> {rising.signName} rising</span>}
          </p>
          {trio && <p className={styles.trioLine}>{trio.line}</p>}
          <p className={styles.sub}>
            Only you can see this page.{" "}
            {chart.has_time ? "" : "Made without a birth time, so two things are missing: your rising sign (the sign on the horizon when you were born) and the twelve areas of life, which both depend on the hour. "}
            {bornOn && (
              <>
                Worked out for a birth on <strong>{bornOn}</strong>.{" "}
                <button type="button" className={styles.linkButton} onClick={onRedo}>Not right? Enter it again</button>
              </>
            )}
          </p>
        </div>
        <div className={styles.headActions}>
          <button type="button" className={styles.filmButton} onClick={() => setFilm(true)}>
            <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M4.5 2.5v11l9-5.5z" fill="currentColor" /></svg>
            Play your film
          </button>
          <button type="button" className={styles.secondary} onClick={() => setSharing(true)}>Share your sky</button>
        </div>
      </header>

      <PageControl
        ref={pageRef}
        data={data}
        username={username}
        hasRising={chart.asc != null}
        save={save}
        setPage={setPage}
        open={pageOpen}
        onOpen={setPageOpen}
      />

      <nav className={styles.chapterBar} aria-label="Chapters of your chart">
        <div
          className={styles.chapterTabs}
          role="tablist"
          aria-label="Chapters"
          ref={tabsRef}
          onKeyDown={(e) => {
            const to = keyTarget(chapters, current.id, e.key);
            if (!to) return;
            e.preventDefault();
            go(to, { focus: "tab" });
          }}
        >
          {chapters.map((c, i) => (
            <a
              key={c.id}
              id={`chart-tab-${c.id}`}
              role="tab"
              href={`#${c.id}`}
              aria-selected={c.id === current.id}
              aria-controls="chart-chapter"
              tabIndex={c.id === current.id ? 0 : -1}
              className={styles.chapterTab}
              onClick={(e) => { e.preventDefault(); go(c.id); }}
            >
              <span className={styles.chapterTabNo} aria-hidden="true">{i + 1}</span>
              {c.tab}
            </a>
          ))}
        </div>
        <span className={styles.chapterCount}>{at + 1} of {chapters.length}</span>
      </nav>

      <section className={styles.stage} ref={heroRef} aria-label="Your sky">
        <div className={styles.skyWrap}>
          {flat ? (
            <ChartWheel chart={chart} selected={selected} onSelect={setSelected} />
          ) : (
            <ChartSky
              chart={chart}
              selected={selected}
              onSelect={setSelected}
              born={born}
              marks={marks}
              jump={jump}
              caption={picked ? { title: picked.title, sub: where(picked), text: picked.lead } : null}
              enterSignal={enterSky}
              resting={sharing}
            />
          )}
          <div className={styles.viewSwitch}>
            <div className={styles.segment} role="group" aria-label="How to draw the chart">
              <button type="button" aria-pressed={!flat} onClick={() => setFlat(false)}>The sky</button>
              <button type="button" aria-pressed={flat} onClick={() => setFlat(true)}>The flat wheel</button>
            </div>
            {!flat && (
              <button type="button" className={styles.secondary} onClick={() => setEnterSky((n) => n + 1)}>
                Explore the sky full screen
              </button>
            )}
          </div>
        </div>

        <div className={styles.panel} aria-live="polite">
          {picked ? (
            <>
              <button type="button" className={styles.linkButton} onClick={() => setSelected(null)}>
                ← The whole chart
              </button>
              <h2 className={styles.panelTitle}>
                <PointGlyph k={picked.key} size={24} /> {picked.title}
              </h2>
              <p className={styles.meta}>
                {picked.short[0].toUpperCase() + picked.short.slice(1)}
                {picked.dignity && <span className={styles.tag} title={DIGNITY_WORDS[picked.dignity].about}>{DIGNITY_WORDS[picked.dignity].name}</span>}
              </p>
              <p className={styles.termLine} title="Its exact position, for people who read charts">{where(picked)}</p>
              <PointBody r={picked} aspects={aspects.filter((a) => a.a === picked.key || a.b === picked.key)} />
              <WriteAbout id={skyPointId(picked.key)} />
            </>
          ) : (
            <>
              <h2 className={styles.panelTitle}>At a glance</h2>
              <div className={styles.three}>
                {[sun, moon, rising].filter((r): r is Reading => !!r).map((r) => (
                  <button key={r.key} type="button" className={styles.threeItem} onClick={() => setSelected(r.key)}>
                    <span className={styles.threeLabel}>
                      <PointGlyph k={r.key} size={15} /> {r.key === "asc" ? "Rising" : r.name}
                    </span>
                    <span className={styles.threeSign}>
                      {!r.either && <Glyph name={SIGNS[r.sign]} size={22} />} {r.signName}
                    </span>
                    <span className={styles.threeShort}>{r.short}</span>
                  </button>
                ))}
              </div>
              {portrait.blend && <p className={styles.lead}>{portrait.blend}</p>}
              <h3 className={styles.small}>What stands out</h3>
              <ul className={styles.standouts}>
                {standouts.map((s) => (
                  <li key={s.kind}>
                    {s.text}{" "}
                    {s.planet ? (
                      <button type="button" className={styles.term} onClick={() => setSelected(s.planet!)}>
                        <Glyph name={s.planet} size={12} /> {s.term}
                      </button>
                    ) : (
                      <a className={styles.term} href={s.href}>{s.term}</a>
                    )}
                  </li>
                ))}
              </ul>
              <p className={styles.fine}>Pick any planet in the sky to read it, or take the chapters below one at a time.</p>
            </>
          )}
        </div>
      </section>

      <section
        className={`${styles.block} ${styles.chapter}`}
        id={current.id}
        key={current.id}
        ref={chapterRef}
        role="tabpanel"
        aria-labelledby={`chart-tab-${current.id}`}
        tabIndex={-1}
      >
        <header className={styles.chapterHead}>
          <div>
            <p className={styles.chapterKicker}>Chapter {at + 1} of {chapters.length}</p>
            <h2 className={styles.h2}>
              {current.title}
              {current.id === "houses" && <span className={styles.term}>houses</span>}
            </h2>
          </div>
          {FOLDED.includes(current.id) && <OpenAll scope={chapterRef} />}
        </header>

        {current.id === "overview" && <OverviewChapter ctx={ctx} chapters={chapters} go={go} />}
        {current.id === "portrait" && <PortraitChapter ctx={ctx} />}
        {current.id === "planets" && <PlanetsChapter ctx={ctx} />}
        {current.id === "aspects" && <AspectsChapter ctx={ctx} />}
        {current.id === "houses" && <HousesChapter ctx={ctx} />}
        {current.id === "patterns" && <PatternsChapter ctx={ctx} />}
        {current.id === "now" && <NowChapter ctx={ctx} />}
        {current.id === "years" && <YearsChapter ctx={ctx} />}

        <footer className={styles.chapterFoot}>
          {WRITE_PART[current.id] && <WriteAbout id={skyPartId(WRITE_PART[current.id]!)} what="this chapter" />}
          <nav className={styles.chapterNav} aria-label="Previous and next chapter">
            {previous ? (
              <a href={`#${previous.id}`} className={styles.chapterStep} onClick={(e) => { e.preventDefault(); go(previous.id, { focus: "chapter" }); }}>
                <span aria-hidden="true">←</span>
                <span><span className={styles.chapterStepWord}>Previous</span>{previous.tab}</span>
              </a>
            ) : <span />}
            {next ? (
              <a href={`#${next.id}`} className={`${styles.chapterStep} ${styles.chapterStepNext}`} onClick={(e) => { e.preventDefault(); go(next.id, { focus: "chapter" }); }}>
                <span><span className={styles.chapterStepWord}>Next</span>{next.tab}</span>
                <span aria-hidden="true">→</span>
              </a>
            ) : (
              <a href="#overview" className={`${styles.chapterStep} ${styles.chapterStepNext}`} onClick={(e) => { e.preventDefault(); go("overview", { focus: "chapter" }); }}>
                <span><span className={styles.chapterStepWord}>The end</span>Back to the start</span>
                <span aria-hidden="true">↑</span>
              </a>
            )}
          </nav>
        </footer>
      </section>

      <footer className={styles.foot}>
        <div className={styles.footActions}>
          <button type="button" className={styles.secondary} onClick={onRedo}>Enter my birth details again</button>
          {confirmDelete ? (
            <span className={styles.confirm}>
              Delete your chart and its card?
              <button type="button" className={styles.danger} disabled={busy} onClick={async () => { setBusy(true); const e = await remove(); setBusy(false); if (e) setNote(e); }}>
                Yes, delete it
              </button>
              <button type="button" className={styles.linkButton} onClick={() => setConfirmDelete(false)}>Keep it</button>
            </span>
          ) : (
            <button type="button" className={styles.linkButton} onClick={() => setConfirmDelete(true)}>Delete my chart</button>
          )}
        </div>
        <p className={styles.credit}>
          For people who read charts: tropical zodiac. Positions from Astronomy Engine, checked against Swiss Ephemeris; Chiron from a Swiss Ephemeris
          table. Fixed stars moved to your birth year. The words are Inkwell&apos;s own, written ahead of time for reflection,
          not prediction; nothing on this page is generated. Inkwell keeps the planet positions above, which only you can
          see. The time bar and the dated years are worked out from those positions on your own device.
        </p>
        <p role="status" className={styles.status}>{note}</p>
      </footer>

      {film && (
        <ChartFilm
          chart={chart}
          reading={reading}
          trio={trio}
          born={born}
          onClose={() => setFilm(false)}
          onExplore={() => { setFilm(false); setFlat(false); setEnterSky((n) => n + 1); }}
          onShare={() => { setFilm(false); setSharing(true); }}
        />
      )}
      {sharing && <ChartFilmShare chart={chart} reading={reading} trio={trio} onClose={() => setSharing(false)} />}
    </article>
    </SkyPrompts.Provider>
  );
}
