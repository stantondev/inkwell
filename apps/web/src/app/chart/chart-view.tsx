"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChartCard } from "@/components/astro/chart-card";
import { Glyph, type GlyphName } from "@/components/astro/glyph";
import { PLANETS, SIGNS, hasPlacidus, type AspectKey, type HouseSystem } from "@/lib/astro/chart";
import { birthDayText, birthMoment, whyLine } from "@/lib/astro/deep";
import {
  ORDINALS, readChapters, readChart, readTransits,
  type AspectReading, type ChapterReading, type Nature, type ReadKey, type Reading,
} from "@/lib/astro/read";
import { ASPECT_PLAIN, MODE_PLAIN, STRENGTH } from "@/lib/astro/plain";
import { standoutsOf } from "@/lib/astro/standouts";
import { loadTrio } from "@/lib/astro/trio";
import { DIGNITY_WORDS, POINT_WORDS } from "@/lib/astro/words";
import { ASPECT_KINDS, ORB_WORDS } from "@/lib/astro/words/aspects-points";
import { TRANSIT_INTRO } from "@/lib/astro/words/transits";
import type { Named } from "@/lib/astro/words/trios/types";
import { ChartFilm } from "./chart-film";
import { ChartFilmShare } from "./chart-film-share";
import { ChartSky, type SkyMark } from "./chart-sky";
import { ChartWheel } from "./chart-wheel";
import type { ChartData, SaveBody } from "./chart-room";
import styles from "./chart.module.css";

interface Props {
  data: ChartData;
  username: string;
  save: (body: SaveBody) => Promise<string | null>;
  remove: () => Promise<string | null>;
  onRedo: () => void;
  /** The chart was made a moment ago: offer its film straight away. */
  fresh?: boolean;
}

const CARD_PARTS: { key: string; label: string; needsTime?: boolean }[] = [
  { key: "sun", label: "Sun sign" },
  { key: "moon", label: "Moon sign" },
  { key: "rising", label: "Rising sign", needsTime: true },
  { key: "element", label: "Strongest element" },
  { key: "life_path", label: "Life Path number" },
  { key: "planets", label: "The other planets’ signs" },
];

const WHO: { key: ChartData["visibility"]; label: string; note: string }[] = [
  { key: "only_me", label: "Only me", note: "The card isn't on your page for anyone else." },
  { key: "pen_pals", label: "My pen pals", note: "People you're pen pals with see the card on your page." },
  { key: "everyone", label: "Anyone who visits my page", note: "The card is on your page for every visitor." },
];

const NATURE_WORD: Record<Nature, string> = { blend: "Joined", ease: "Flowing", friction: "At odds" };
const ASPECT_ORDER: AspectKey[] = ["conjunction", "trine", "sextile", "square", "opposition", "quincunx"];

/** A small drawn mark for each kind of aspect. */
function AspectMark({ type, size = 14 }: { type: AspectKey; size?: number }) {
  const shapes: Record<AspectKey, React.ReactNode> = {
    conjunction: <><circle cx="9" cy="15" r="5" /><path d="M12.5 11.5L20 4" /></>,
    sextile: <path d="M12 3V21M4.2 7.5L19.8 16.5M19.8 7.5L4.2 16.5" />,
    square: <rect x="5" y="5" width="14" height="14" />,
    trine: <path d="M12 4L20.5 19H3.5Z" />,
    opposition: <><circle cx="6.5" cy="17.5" r="3.5" /><circle cx="17.5" cy="6.5" r="3.5" /><path d="M9 15L15 9" /></>,
    quincunx: <path d="M4 6H20M12 6V13M12 13L5 20M12 13L19 20" />,
  };
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={styles[`mark_${type}`]} style={{ display: "inline-block", flex: "none", verticalAlign: "-0.15em" }}>
      {shapes[type]}
    </svg>
  );
}

function PointGlyph({ k, size = 18 }: { k: ReadKey; size?: number }) {
  return k === "asc" || k === "mc"
    ? (
      // The rising sign (an arrow coming up over the horizon) and the top of the sky (an arrow up to a line).
      <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ display: "inline-block", flex: "none", verticalAlign: "-0.15em" }}>
        {k === "asc" ? <path d="M3 18h18M12 14V5M8 9l4-4 4 4" /> : <path d="M5 5h14M12 20V9M8 13l4-4 4 4" />}
      </svg>
    )
    : <Glyph name={k as GlyphName} size={size} />;
}

/** The exact position, for people who read charts: "14° 58′ Capricorn · 3rd house · retrograde". */
function where(r: Reading): string {
  return [
    r.either ? null : `${r.degree} ${r.signName}`,
    r.house ? `${ORDINALS[r.house - 1]} house` : null,
    r.retro ? "retrograde" : null,
  ].filter(Boolean).join(" · ");
}

function AspectCard({ a }: { a: AspectReading }) {
  return (
    <li className={`${styles.aspectCard} ${styles[`nature_${a.nature}`]}`}>
      <span className={styles.aspectHead}>
        <AspectMark type={a.type} /> {ASPECT_PLAIN[a.type].name}
        <span className={styles.orb} title={ORB_WORDS[a.band]}>{STRENGTH[a.band]}</span>
      </span>
      <strong className={styles.plain}>{a.plain}</strong>
      <span>{a.text}</span>
      <span className={styles.termLine} title={`${a.orb.toFixed(1)}° from the exact angle. ${ORB_WORDS[a.band]}`}>
        Astrologers call this {a.title}, {a.orb < 0.1 ? "exact" : `${a.orb.toFixed(1)}° from exact`}.
      </span>
    </li>
  );
}

/** Everything written about one point: its sign, its finer notes and its aspects. */
function PointBody({ r, aspects }: { r: Reading; aspects: AspectReading[] }) {
  return (
    <>
      <p className={styles.about}>{r.about}</p>
      <p className={styles.lead}>{r.lead}</p>
      {r.alt?.map((option) => (
        <p key={option.sign}><strong>If it is in {option.sign}:</strong> {option.text}</p>
      ))}
      {r.notes.length > 0 && (
        <dl className={styles.notes}>
          {r.notes.map((note) => (
            <div key={note.label} className={styles[`note_${note.kind}`]}>
              <dt>{note.label}</dt>
              <dd>{note.text}</dd>
              {note.term && (
                <dd className={styles.noteWhy}>
                  {note.hint ? (
                    <details>
                      <summary>Astrologers call this {note.term}. What is that?</summary>
                      {note.hint}
                    </details>
                  ) : (
                    <>Astrologers call this the {note.term}.</>
                  )}
                </dd>
              )}
            </div>
          ))}
        </dl>
      )}
      {aspects.length > 0 && (
        <>
          <h3 className={styles.small}>How it gets along with the rest of you</h3>
          <ul className={styles.aspectStack}>
            {aspects.map((a) => <AspectCard key={`${a.a}-${a.b}`} a={a} />)}
          </ul>
        </>
      )}
    </>
  );
}

export function ChartView({ data, username, save, remove, onRedo, fresh = false }: Props) {
  const { chart } = data;
  const [selected, setSelected] = useState<ReadKey | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [flat, setFlat] = useState(false);
  const [film, setFilm] = useState(fresh);
  const [trio, setTrio] = useState<Named | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  const [chapters, setChapters] = useState<ChapterReading[] | null>(null);
  const [jump, setJump] = useState<{ t: number; n: number } | null>(null);
  const [enterSky, setEnterSky] = useState(0);
  const [sharing, setSharing] = useState(false);
  const [filter, setFilter] = useState<Nature | "all">("all");
  const [allAspects, setAllAspects] = useState(false);
  const heroRef = useRef<HTMLElement>(null);

  const reading = useMemo(() => readChart(chart), [chart]);
  const born = useMemo(() => birthMoment(chart), [chart]);
  const bornOn = useMemo(() => birthDayText(chart), [chart]);
  const { points, byKey, aspects, portrait, houses, patterns } = reading;
  const standouts = useMemo(() => standoutsOf(reading), [reading]);
  const sun = byKey.get("sun")!;
  const moon = byKey.get("moon")!;
  const rising = byKey.get("asc");
  const picked = selected ? byKey.get(selected) ?? null : null;
  const aspectsOfPoint = (key: ReadKey) => aspects.filter((a) => a.a === key || a.b === key);
  const transits = useMemo(() => (now ? readTransits(chart, now) : []), [chart, now]);
  const shown = aspects.filter((a) => filter === "all" || a.nature === filter);
  const unsure = !!(sun.either || moon.either);
  const risingSign = rising ? rising.sign : null;

  // Anything that depends on today's date waits until the page is in the browser.
  useEffect(() => {
    const id = window.setTimeout(() => {
      const today = new Date();
      setNow(today);
      setChapters(readChapters(chart, today));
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
    () => (chapters ?? []).flatMap((c) => c.times.map((t) => ({ key: c.key, name: c.name, at: t.from.getTime(), age: t.age }))),
    [chapters]
  );
  const month = useMemo(() => new Intl.DateTimeFormat(undefined, { month: "short", year: "numeric", timeZone: "UTC" }), []);

  async function change(body: SaveBody, done = "Saved") {
    setBusy(true);
    setNote(null);
    const error = await save(body);
    setBusy(false);
    setNote(error ?? done);
  }

  function show(key: ReadKey) {
    setSelected(key);
    heroRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function seeSky(t: number) {
    setFlat(false);
    setJump((j) => ({ t, n: (j?.n ?? 0) + 1 }));
    heroRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const sections: [string, string][] = [
    ["portrait", "The big picture"], ["planets", "Your planets"], ["aspects", "How they get along"],
    ...(houses ? ([["houses", "Areas of life"]] as [string, string][]) : []),
    ...(patterns.length ? ([["patterns", "Shapes"]] as [string, string][]) : []),
    ["now", "The sky now"], ...(born ? ([["years", "Your years"]] as [string, string][]) : []),
    ["your-page", "On your page"],
  ];

  return (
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
            <a href="#your-page">Choose what your page shows</a>.
          </p>
          {bornOn && (
            <p className={styles.sub}>
              Worked out for a birth on <strong>{bornOn}</strong>.{" "}
              <button type="button" className={styles.linkButton} onClick={onRedo}>Not right? Enter it again</button>
            </p>
          )}
        </div>
        <div className={styles.headActions}>
          <button type="button" className={styles.filmButton} onClick={() => setFilm(true)}>
            <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M4.5 2.5v11l9-5.5z" fill="currentColor" /></svg>
            Play your film
          </button>
          <button type="button" className={styles.secondary} onClick={() => setSharing(true)}>Share your sky</button>
        </div>
      </header>

      <section className={styles.stage} ref={heroRef}>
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
              <PointBody r={picked} aspects={aspectsOfPoint(picked.key)} />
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
              <p className={styles.fine}>Pick any planet in the sky to read it, or read on below.</p>
            </>
          )}
        </div>
      </section>

      <nav className={styles.tabs} aria-label="Parts of your chart">
        {sections.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
      </nav>

      <section className={styles.block} id="portrait">
        <h2 className={styles.h2}>The big picture</h2>
        <p className={styles.sectionLead}>
          Your chart as a whole, before any single planet. A birth chart is a map of the sky at the minute you were
          born: where the Sun, the Moon and the planets stood, seen from your birthplace. Astrologers read each planet
          as a part of you, and its place in the sky as how that part behaves.
        </p>
        <div className={styles.cards}>
          {portrait.blend && (
            <div className={`${styles.cardBox} ${styles.cardWide}`}>
              <h3>{sun.signName} Sun with a {moon.signName} Moon</h3>
              <p>{portrait.blend}</p>
            </div>
          )}
          {portrait.sunRising && rising && (
            <div className={styles.cardBox}>
              <h3>Who you are and how you come across</h3>
              <p className={styles.meta}>{sun.signName} Sun, {rising.signName} rising</p>
              <p>{portrait.sunRising}</p>
            </div>
          )}
          {portrait.strongest && (
            <div className={styles.cardBox}>
              <h3><Glyph name={portrait.strongest.planet} size={17} /> The planet that shapes you most: {POINT_WORDS[portrait.strongest.planet].name}</h3>
              {portrait.strongest.reasons.length > 0 && <p className={styles.meta}>Why this one? {whyLine(portrait.strongest.reasons)}</p>}
              <p>{portrait.strongest.text}</p>
              <p className={styles.fine}>
                Next strongest:{" "}
                {portrait.runnersUp.map((s, i) => (
                  <span key={s.planet}>
                    {i > 0 && ", "}
                    <button type="button" className={styles.linkButton} onClick={() => show(s.planet)}>{POINT_WORDS[s.planet].name}</button>
                  </span>
                ))}
                .
              </p>
            </div>
          )}
          <div className={styles.cardBox}>
            <h3>How your planets are spread <span className={styles.term}>{portrait.shape.name} shape</span></h3>
            <p className={styles.meta}>
              Look at the sky above: are your planets bunched together, split in two, or scattered all round? Astrologers
              read the overall spread as a clue to how you go at life.
              {portrait.shape.lead ? ` The planet to watch in yours is ${POINT_WORDS[portrait.shape.lead].name}.` : ""}
            </p>
            <p>{portrait.shape.about}</p>
          </div>
          {portrait.sect && (
            <div className={styles.cardBox}>
              <h3>{portrait.sect.plain} <span className={styles.term}>{portrait.sect.name}</span></h3>
              <p className={styles.meta}>
                The oldest astrology treats day births and night births differently, and it changes which planets
                help you most.
              </p>
              <p>{portrait.sect.about}</p>
            </div>
          )}
          <div className={styles.cardBox}>
            <h3>Fire, earth, air and water <span className={styles.term}>elements</span></h3>
            <p className={styles.meta}>
              Each of the twelve signs belongs to one of four temperaments. Fire signs act, earth signs build, air signs
              think and talk, water signs feel. The bars show how much of your chart sits in each, counting your ten
              planets, your rising sign and the top of your chart. The Sun, the Moon and the rising sign count double.
            </p>
            {portrait.elements.map((row) => (
              <div key={row.key} className={styles.bar}>
                <span>{row.name}</span>
                <span className={styles.barTrack}><span className={`${styles.barFill} ${styles[`fill_${row.key}`]}`} style={{ width: `${Math.round(row.share * 100)}%` }} /></span>
                <span className={styles.barNum}>{Math.round(row.share * 100)}%</span>
              </div>
            ))}
            {portrait.elements.filter((row) => row.text).map((row) => (
              <p key={row.key}><strong>{row.verdict === "missing" ? `No ${row.name.toLowerCase()}` : `Mostly ${row.name.toLowerCase()}`}.</strong> {row.text}</p>
            ))}
          </div>
          <div className={styles.cardBox}>
            <h3>Starting, holding and adapting <span className={styles.term}>modes</span></h3>
            <p className={styles.meta}>
              Signs also differ in how they move. Four start things, four hold steady and four adapt. The bars show
              which of the three you have most of.
            </p>
            {portrait.modes.map((row) => (
              <div key={row.key} className={styles.bar}>
                <span title={MODE_PLAIN[row.key]?.term}>{MODE_PLAIN[row.key]?.name ?? row.name}</span>
                <span className={styles.barTrack}><span className={styles.barFill} style={{ width: `${Math.round(row.share * 100)}%` }} /></span>
                <span className={styles.barNum}>{Math.round(row.share * 100)}%</span>
              </div>
            ))}
            {portrait.modes.filter((row) => row.text).map((row) => (
              <p key={row.key}><strong>{row.verdict === "missing" ? `Little ${(MODE_PLAIN[row.key]?.name ?? row.name).toLowerCase()}` : `Mostly ${(MODE_PLAIN[row.key]?.name ?? row.name).toLowerCase()}`}.</strong> {row.text}</p>
            ))}
          </div>
          {portrait.hemispheres.length > 0 && (
            <div className={styles.cardBox}>
              <h3>Which half of the sky your planets were in</h3>
              <p className={styles.meta}>
                Above the horizon or below it, on the rising side or the setting side. When most of your planets share
                one half, astrologers read it as a leaning.
              </p>
              {portrait.hemispheres.map((text) => <p key={text}>{text}</p>)}
            </div>
          )}
          {portrait.moonPhase && (
            <div className={styles.cardBox}>
              <h3>Born under a {portrait.moonPhase.name}</h3>
              <p className={styles.meta}>The shape of the Moon in the sky on the day you were born.</p>
              <p>{portrait.moonPhase.about}</p>
            </div>
          )}
          {portrait.lifePath && (
            <div className={styles.cardBox}>
              <h3>Life Path {portrait.lifePath.number}: {portrait.lifePath.title}</h3>
              <p className={styles.meta}>From numerology: the digits of your birth date, added down.</p>
              <p>{portrait.lifePath.about}</p>
            </div>
          )}
          {(portrait.receptions.length > 0 || portrait.dispositor) && (
            <div className={styles.cardBox}>
              <h3>Which planets work for which</h3>
              <p className={styles.meta}>
                Every sign has a planet in charge of it. So each of your planets is a guest in a sign that another
                planet looks after, and you can follow that chain to see who runs things.
              </p>
              {portrait.receptions.map(({ pair, text }) => (
                <p key={pair.join()}>
                  <strong>{POINT_WORDS[pair[0]].name} and {POINT_WORDS[pair[1]].name} are in each other&apos;s signs.</strong> {text}
                </p>
              ))}
              {portrait.dispositor && (
                <p>
                  <strong>Every planet answers, in the end, to {POINT_WORDS[portrait.dispositor.planet].name}.</strong> {portrait.dispositor.text}
                </p>
              )}
            </div>
          )}
          {portrait.stars.length > 0 && (
            <div className={styles.cardBox}>
              <h3>Bright stars beside your planets <span className={styles.term}>fixed stars</span></h3>
              <p className={styles.meta}>
                The planets move, and the stars behind them stay put. A few dozen of the brightest stars have carried
                meanings since Babylon and Egypt. When one of your planets stood within a degree of such a star at your
                birth, astrologers read the star&apos;s story into that planet. These are yours.
              </p>
              <ul className={styles.plainList}>
                {portrait.stars.map((star) => (
                  <li key={`${star.name}${star.with}`}>
                    Your {star.with} stood beside <strong>{star.name}</strong>.{" "}
                    <button type="button" className={styles.linkButton} onClick={() => show(star.key)}>Read what that means</button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      <section className={styles.block} id="planets">
        <h2 className={styles.h2}>Your planets, one by one</h2>
        <p className={styles.sectionLead}>
          Each planet is a part of you: the Moon your feelings, Mercury your mind, Mars your drive. Each row shows
          the sign it was in (how that part of you behaves), exactly where in that sign, and which of the twelve areas
          of life it fell in (where it shows up). Open any row to read it. The last few rows are points worked out
          from the sky, not planets, and each one says what it is.
        </p>
        <div className={styles.table}>
          {points.map((r) => (
            <details key={r.key} className={styles.row}>
              <summary>
                <span className={styles.rowName}>
                  <span className={styles.rowNameTop}><PointGlyph k={r.key} /> {r.name}</span>
                  <span className={styles.rowShort}>{r.short}</span>
                </span>
                <span className={styles.rowSign}>{!r.either && <Glyph name={SIGNS[r.sign]} size={16} />} {r.signName}</span>
                <span className={styles.rowDeg}>{r.either ? "" : r.degree}</span>
                <span className={styles.rowHouse}>{r.house ? `${ORDINALS[r.house - 1]} house` : ""}</span>
                <span className={styles.rowTags}>
                  {r.retro && <span className={styles.tag} title="It seemed to be moving backward across the sky when you were born. Astrologers call this retrograde.">Moving backward</span>}
                  {r.dignity && <span className={styles.tag} title={DIGNITY_WORDS[r.dignity].about}>{DIGNITY_WORDS[r.dignity].name}</span>}
                </span>
              </summary>
              <div className={styles.rowBody}>
                <PointBody r={r} aspects={aspectsOfPoint(r.key)} />
                <button type="button" className={styles.linkButton} onClick={() => show(r.key)}>Show it in the sky ↑</button>
              </div>
            </details>
          ))}
        </div>
        <details className={styles.glossary}>
          <summary>What the small tags and numbers mean</summary>
          <ul className={styles.plainList}>
            {(Object.keys(DIGNITY_WORDS) as (keyof typeof DIGNITY_WORDS)[]).map((key) => (
              <li key={key}><strong>{DIGNITY_WORDS[key].name}</strong> <span className={styles.term}>{DIGNITY_WORDS[key].term}</span> {DIGNITY_WORDS[key].about}</li>
            ))}
            <li>
              <strong>Moving backward</strong> <span className={styles.term}>retrograde</span> A few times a year the Earth overtakes a
              planet, and for some weeks it seems to drift backward across the sky. A planet caught doing that at your
              birth is read as turned inward: it works things out privately before showing them.
            </li>
            <li>
              <strong>The numbers</strong> <span className={styles.term}>degrees</span> Each sign is a twelfth of the sky&apos;s circle, 30 degrees
              wide. &ldquo;14° 58′ Capricorn&rdquo; means almost halfway through Capricorn. Two planets close in degrees are close in the sky.
            </li>
          </ul>
        </details>
      </section>

      <section className={styles.block} id="aspects">
        <h2 className={styles.h2}>How your planets get along</h2>
        <p className={styles.sectionLead}>
          Any two planets stand at some angle to each other in the sky, and a few angles matter: side by side, a sixth,
          a quarter, a third or half the circle apart. Astrologers read each as a relationship between two parts of you,
          friendly or strained, and call it an aspect. The closer the angle is to exact, the stronger you feel it.{" "}
          {chart.has_time ? "" : "The Moon is left out here, because without a birth time its place is only known to within a few degrees."}
        </p>
        <ul className={styles.kinds}>
          {ASPECT_ORDER.map((type) => (
            <li key={type}>
              <span className={styles.kindHead}><AspectMark type={type} size={16} /> <strong>{ASPECT_PLAIN[type].name}</strong> <span className={styles.term}>{ASPECT_PLAIN[type].term} · {ASPECT_KINDS[type].angle}</span></span>
              <span className={styles.kindPlain}>{ASPECT_PLAIN[type].gist}</span>
              <span>{ASPECT_KINDS[type].feels}</span>
            </li>
          ))}
        </ul>
        <div className={styles.filterRow} role="group" aria-label="Which links to show">
          {(["all", "blend", "ease", "friction"] as const).map((key) => (
            <button key={key} type="button" className={styles.chip} aria-pressed={filter === key} onClick={() => setFilter(key)}>
              {key === "all" ? `All ${aspects.length}` : `${NATURE_WORD[key]} ${aspects.filter((a) => a.nature === key).length}`}
            </button>
          ))}
        </div>
        <ul className={styles.aspectList}>
          {(allAspects ? shown : shown.slice(0, 10)).map((a) => <AspectCard key={`${a.a}-${a.b}`} a={a} />)}
        </ul>
        {shown.length > 10 && (
          <button type="button" className={styles.secondary} onClick={() => setAllAspects((v) => !v)}>
            {allAspects ? "Show the ten strongest" : `Show all ${shown.length}`}
          </button>
        )}
        <details className={styles.glossary}>
          <summary>For the curious: the grid astrologers use, and why each angle means what it does</summary>
          <div className={styles.gridScroll}>
            <table className={styles.grid} aria-label="Aspect grid">
              <tbody>
                {PLANETS.map((row, r) => (
                  <tr key={row}>
                    {PLANETS.slice(0, r).map((col) => {
                      const a = aspects.find((x) => (x.a === row && x.b === col) || (x.a === col && x.b === row));
                      return (
                        <td key={col} title={a ? `${a.title}, ${a.orb.toFixed(1)}° from exact` : undefined}>
                          {a && <AspectMark type={a.type} size={15} />}
                        </td>
                      );
                    })}
                    <th scope="row" title={POINT_WORDS[row].name}><Glyph name={row} size={16} /></th>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className={styles.legend}>
              {ASPECT_ORDER.map((type) => (
                <li key={type}><AspectMark type={type} /> <strong>{ASPECT_PLAIN[type].name}</strong> <span className={styles.term}>{ASPECT_PLAIN[type].term}</span> {ASPECT_KINDS[type].about}</li>
              ))}
            </ul>
          </div>
        </details>
      </section>

      {houses && (
        <section className={styles.block} id="houses">
          <h2 className={styles.h2}>Twelve areas of your life <span className={styles.term}>houses</span></h2>
          <p className={styles.sectionLead}>
            Picture the sky around your birthplace cut into twelve slices, starting at the eastern horizon. Astrologers
            call the slices houses, and each stands for one area of life: money, home, love, work. A planet in a slice
            brings its concerns into that area. Each slice also begins in a sign, and the planet in charge of that sign
            looks after the area from wherever it sits.
          </p>
          {hasPlacidus(chart) && (
            <div className={styles.systemPick}>
              <div className={styles.segment} role="group" aria-label="How the sky is cut into twelve">
                {(["placidus", "whole"] as HouseSystem[]).map((system) => (
                  <button
                    key={system}
                    type="button"
                    aria-pressed={chart.house_system === system}
                    disabled={busy}
                    onClick={() => chart.house_system !== system && change({ chart: { ...chart, house_system: system } }, "Changed")}
                  >
                    {system === "placidus" ? "Cut by time" : "One sign each"}
                  </button>
                ))}
              </div>
              <p className={styles.fine}>
                There is more than one way to cut the sky into twelve. Cutting it by time gives slices of unequal size
                and is the most common method today (astrologers call it Placidus). Giving each slice exactly one sign
                is the oldest (whole sign houses). Try both: a planet near a border can change area.
              </p>
            </div>
          )}

          <ol className={styles.houses}>
            {houses.map((h) => (
              <li key={h.house}>
                <span className={styles.houseNo}>{h.house}</span>
                <div>
                  <p className={styles.houseHead}>
                    <strong>{h.area}</strong>
                    <span className={styles.meta} title={`${h.name}: ${h.signName} on the cusp`}><Glyph name={SIGNS[h.sign]} size={14} /> begins in {h.signName}</span>
                  </p>
                  <p className={styles.houseAbout}>{h.about} {h.angular}</p>
                  {h.inside.length > 0 && (
                    <p className={styles.patternWho}>
                      {h.inside.map((key) => (
                        <button key={key} type="button" className={styles.chip} onClick={() => show(key)}>
                          <PointGlyph k={key} size={13} /> {POINT_WORDS[key].name}
                        </button>
                      ))}
                    </p>
                  )}
                  <p className={styles.houseRuler}>
                    <strong>
                      {POINT_WORDS[h.ruler].name} looks after this area, from your area of {houses[h.rulerHouse - 1].area}.
                    </strong>{" "}
                    {h.rulerText || "This planet is in charge of your whole chart, and it is read with your rising sign."}{" "}
                    <span className={styles.term}>ruler in the {ORDINALS[h.rulerHouse - 1]} house</span>
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {patterns.length > 0 && (
        <section className={styles.block} id="patterns">
          <h2 className={styles.h2}>Shapes your planets make together</h2>
          <p className={styles.sectionLead}>
            When three or more planets stand at particular angles to each other they form a figure, a triangle or a
            cross or a crowd, and astrologers read the whole figure as one thing: a talent, a tension, or a pile-up of
            attention. Each has an old name, shown beside it.
          </p>
          <div className={styles.cards}>
            {patterns.map((p) => (
              <div key={`${p.type}${p.planets.join()}${p.name}`} className={styles.cardBox}>
                <h3>{p.plain} <span className={styles.term}>{p.name}</span></h3>
                <p className={styles.patternWho}>
                  {p.planets.map((planet) => (
                    <button key={planet} type="button" className={styles.chip} onClick={() => show(planet)}>
                      <Glyph name={planet} size={13} /> {POINT_WORDS[planet].name}
                    </button>
                  ))}
                </p>
                {p.texts.map((text) => <p key={text}>{text}</p>)}
              </div>
            ))}
          </div>
        </section>
      )}

      <section className={styles.block} id="now">
        <h2 className={styles.h2}>The sky now</h2>
        <p className={styles.sectionLead}>{TRANSIT_INTRO}</p>
        {now && transits.length === 0 && <p>None of the slow planets is within two degrees of anything in your chart today. A quiet stretch.</p>}
        {transits.length > 0 && (
          <ul className={styles.aspectList}>
            {transits.map((t) => (
              <li key={`${t.mover}${t.type}${t.target}`} className={`${styles.aspectCard} ${styles[`nature_${t.nature}`]}`}>
                <span className={styles.aspectHead}>
                  <Glyph name={t.mover} size={15} /> {t.title}
                  <span className={styles.orb}>{t.orb < 0.25 ? "at its peak now" : t.building ? "building" : "easing off"}</span>
                </span>
                <span>{t.text}</span>
                <span className={styles.fine}>{t.pace}</span>
                <span className={styles.termLine}>Astrologers call this {t.term}, {t.orb < 0.25 ? "exact" : `${t.orb.toFixed(1)}° from exact`}.</span>
              </li>
            ))}
          </ul>
        )}
        {born && now && (
          <button type="button" className={styles.secondary} onClick={() => seeSky(now.getTime())}>Watch today&apos;s sky over your chart ↑</button>
        )}
      </section>

      {born && (
        <section className={styles.block} id="years">
          <h2 className={styles.h2}>Your years</h2>
          <p className={styles.sectionLead}>
            Every planet takes its own time to circle the sky: Jupiter 12 years, Saturn 29, Uranus 84. So each one comes
            back to where it stood at your birth, or reaches a quarter or half of the way round, at about the same age
            for everyone, and astrologers read those ages as turning points. These are yours, dated. Press a date to
            watch that sky.
          </p>
          {!chapters && <p className={styles.fine}>Working out the dates…</p>}
          {chapters && (
            <ol className={styles.years}>
              {chapters.map((c) => {
                const live = c.times.some((t) => t.when === "now" || t.when === "next");
                return (
                  <li key={c.key} className={live ? styles.yearLive : undefined}>
                    <div className={styles.yearHead}>
                      <h3>{c.plain} <span className={styles.term}>{c.name}</span></h3>
                      <span className={styles.meta}>{c.ageText}</span>
                    </div>
                    <p className={styles.yearTimes}>
                      {c.times.map((t) => (
                        <button
                          key={t.from.getTime()}
                          type="button"
                          className={`${styles.chip} ${styles[`when_${t.when}`]}`}
                          title="See this sky"
                          onClick={() => seeSky(t.from.getTime())}
                        >
                          {t.when === "now" ? "Now · " : t.when === "next" ? "Next · " : ""}
                          age {Math.round(t.age)} · {month.format(t.from)}
                          {t.to.getTime() - t.from.getTime() > 40 * 86400000 ? ` to ${month.format(t.to)}` : ""}
                        </button>
                      ))}
                    </p>
                    <p>{c.about}</p>
                    <p className={styles.ask}>{c.ask}</p>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      )}

      <section className={styles.block} id="your-page">
        <h2 className={styles.h2}>On your page</h2>
        <div className={styles.share}>
          <div>
            <fieldset className={styles.field}>
              <legend>Who sees your chart card</legend>
              {WHO.map((w) => (
                <label key={w.key} className={styles.radio}>
                  <input type="radio" name="who" checked={data.visibility === w.key} disabled={busy} onChange={() => change({ visibility: w.key })} />
                  <span><strong>{w.label}</strong><br /><span className={styles.fine}>{w.note}</span></span>
                </label>
              ))}
            </fieldset>
            <fieldset className={styles.field}>
              <legend>What the card shows</legend>
              {CARD_PARTS.filter((p) => !p.needsTime || chart.asc != null).map((part) => (
                <label key={part.key} className={styles.check}>
                  <input
                    type="checkbox"
                    checked={data.show.includes(part.key)}
                    disabled={busy}
                    onChange={(e) => change({ show: e.target.checked ? [...data.show, part.key] : data.show.filter((s) => s !== part.key) })}
                  />
                  {part.label}
                </label>
              ))}
            </fieldset>
            <p className={styles.fine}>
              The card only ever shows signs and numbers: never degrees, houses or anything about when or where you were
              born. Showing your Sun sign does tell people roughly what time of year your birthday is.
            </p>
            <p className={styles.fine}>
              Add the card to your page, or move it, in <Link href="/arrange">Arrange my page</Link> (it&apos;s called Birth chart).{" "}
              <Link href={`/${username}`}>See your page</Link>.
            </p>
          </div>
          <div className={styles.preview}>
            <p className={styles.fine}>How it looks</p>
            <ChartCard card={data.card} own />
          </div>
        </div>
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
  );
}
