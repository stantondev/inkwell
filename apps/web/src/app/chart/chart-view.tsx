"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChartCard } from "@/components/astro/chart-card";
import { Glyph, type GlyphName } from "@/components/astro/glyph";
import { PLANETS, SIGNS, hasPlacidus, type AspectKey, type HouseSystem } from "@/lib/astro/chart";
import { birthMoment } from "@/lib/astro/deep";
import {
  ORDINALS, readChapters, readChart, readTransits,
  type AspectReading, type ChapterReading, type Nature, type ReadKey, type Reading,
} from "@/lib/astro/read";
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
const BAND_WORD = { exact: "Exact", close: "Close", moderate: "Moderate", wide: "Wide" } as const;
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
    ? <span className={styles.angleTag}>{k === "asc" ? "AC" : "MC"}</span>
    : <Glyph name={k as GlyphName} size={size} />;
}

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
        <AspectMark type={a.type} /> {a.title}
        <span className={styles.orb} title={ORB_WORDS[a.band]}>
          {BAND_WORD[a.band]} · {a.orb.toFixed(1)}° from exact
        </span>
      </span>
      <strong className={styles.plain}>{a.plain}</strong>
      <span>{a.text}</span>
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
            </div>
          ))}
        </dl>
      )}
      {aspects.length > 0 && (
        <>
          <h3 className={styles.small}>What it is in touch with</h3>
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
  const { points, byKey, aspects, portrait, houses, patterns } = reading;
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
    ["portrait", "Portrait"], ["planets", "Planets"], ["aspects", "Aspects"],
    ...(houses ? ([["houses", "Houses"]] as [string, string][]) : []),
    ...(patterns.length ? ([["patterns", "Patterns"]] as [string, string][]) : []),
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
            {rising && <span><span className={styles.angleTag}>AC</span> {rising.signName} rising</span>}
          </p>
          {trio && <p className={styles.trioLine}>{trio.line}</p>}
          <p className={styles.sub}>
            Only you can see this page.{" "}
            {chart.has_time ? "" : "Made without a birth time, so there is no rising sign and there are no houses. "}
            <a href="#your-page">Choose what your page shows</a>.
          </p>
        </div>
        <div className={styles.headActions}>
          <button type="button" className={styles.filmButton} onClick={() => setFilm(true)}>
            <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M4.5 2.5v11l9-5.5z" fill="currentColor" /></svg>
            Play your film
          </button>
          <button type="button" className={styles.secondary} onClick={() => setSharing(true)}>Share your film</button>
          {hasPlacidus(chart) && (
            <div className={styles.segment} role="group" aria-label="House system">
              {(["placidus", "whole"] as HouseSystem[]).map((system) => (
                <button
                  key={system}
                  type="button"
                  aria-pressed={chart.house_system === system}
                  disabled={busy}
                  onClick={() => chart.house_system !== system && change({ chart: { ...chart, house_system: system } }, "House system changed")}
                >
                  {system === "placidus" ? "Placidus houses" : "Whole sign houses"}
                </button>
              ))}
            </div>
          )}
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
                {where(picked)}
                {picked.dignity && <span className={styles.tag} title={DIGNITY_WORDS[picked.dignity].about}>{DIGNITY_WORDS[picked.dignity].name}</span>}
              </p>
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
                {portrait.strongest && (
                  <li>
                    <button type="button" className={styles.chip} onClick={() => setSelected(portrait.strongest!.planet)}>
                      <Glyph name={portrait.strongest.planet} size={14} /> {POINT_WORDS[portrait.strongest.planet].name}
                    </button>{" "}
                    is the loudest voice in your chart{portrait.strongest.reasons.length ? `: ${portrait.strongest.reasons.slice(0, 3).join(", ")}` : ""}.
                  </li>
                )}
                {aspects[0] && (
                  <li>
                    Your tightest aspect is <a href="#aspects">{aspects[0].title}</a>, {aspects[0].orb.toFixed(1)}° from exact. {aspects[0].plain}
                  </li>
                )}
                {patterns[0] && <li>You have a <a href="#patterns">{patterns[0].name.replace(/^Stellium/, "stellium")}</a>.</li>}
                <li>The planets make a <a href="#portrait">{portrait.shape.name.toLowerCase()}</a> shape.</li>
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
        <h2 className={styles.h2}>Portrait</h2>
        <p className={styles.sectionLead}>The chart as a whole, before any single planet.</p>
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
              <h3><Glyph name={portrait.strongest.planet} size={17} /> The loudest planet: {POINT_WORDS[portrait.strongest.planet].name}</h3>
              {portrait.strongest.reasons.length > 0 && <p className={styles.meta}>Why: {portrait.strongest.reasons.join(", ")}.</p>}
              <p>{portrait.strongest.text}</p>
              <p className={styles.fine}>
                Next loudest:{" "}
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
            <h3>The shape: {portrait.shape.name}</h3>
            {portrait.shape.lead && <p className={styles.meta}>{POINT_WORDS[portrait.shape.lead].name} leads it.</p>}
            <p>{portrait.shape.about}</p>
          </div>
          {portrait.sect && (
            <div className={styles.cardBox}>
              <h3>{portrait.sect.name}</h3>
              <p>{portrait.sect.about}</p>
            </div>
          )}
          <div className={styles.cardBox}>
            <h3>Elements</h3>
            {portrait.elements.map((row) => (
              <div key={row.key} className={styles.bar}>
                <span>{row.name}</span>
                <span className={styles.barTrack}><span className={`${styles.barFill} ${styles[`fill_${row.key}`]}`} style={{ width: `${Math.round(row.share * 100)}%` }} /></span>
                <span className={styles.barNum}>{row.weight}</span>
              </div>
            ))}
            {portrait.elements.filter((row) => row.text).map((row) => (
              <p key={row.key}><strong>{row.verdict === "missing" ? `No ${row.name.toLowerCase()}` : `Mostly ${row.name.toLowerCase()}`}.</strong> {row.text}</p>
            ))}
          </div>
          <div className={styles.cardBox}>
            <h3>Modes</h3>
            {portrait.modes.map((row) => (
              <div key={row.key} className={styles.bar}>
                <span>{row.name}</span>
                <span className={styles.barTrack}><span className={styles.barFill} style={{ width: `${Math.round(row.share * 100)}%` }} /></span>
                <span className={styles.barNum}>{row.weight}</span>
              </div>
            ))}
            {portrait.modes.filter((row) => row.text).map((row) => (
              <p key={row.key}><strong>{row.verdict === "missing" ? `No ${row.name.toLowerCase()}` : `Mostly ${row.name.toLowerCase()}`}.</strong> {row.text}</p>
            ))}
          </div>
          {portrait.hemispheres.length > 0 && (
            <div className={styles.cardBox}>
              <h3>Where the planets gather</h3>
              {portrait.hemispheres.map((text) => <p key={text}>{text}</p>)}
            </div>
          )}
          {portrait.moonPhase && (
            <div className={styles.cardBox}>
              <h3>Born under a {portrait.moonPhase.name}</h3>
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
              <h3>Who answers to whom</h3>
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
              <h3>Stars you were born with</h3>
              <p className={styles.meta}>Bright stars standing within a degree of one of your planets.</p>
              <ul className={styles.plainList}>
                {portrait.stars.map((star) => <li key={`${star.name}${star.with}`}>{star.with} with <strong>{star.name}</strong></li>)}
              </ul>
              <p className={styles.fine}>Each is read with its planet, below.</p>
            </div>
          )}
        </div>
      </section>

      <section className={styles.block} id="planets">
        <h2 className={styles.h2}>Planets and points</h2>
        <p className={styles.sectionLead}>Open any one for its sign, its house and everything it touches.</p>
        <div className={styles.table}>
          {points.map((r) => (
            <details key={r.key} className={styles.row}>
              <summary>
                <span className={styles.rowName}><PointGlyph k={r.key} /> {r.name}</span>
                <span className={styles.rowSign}>{!r.either && <Glyph name={SIGNS[r.sign]} size={16} />} {r.signName}</span>
                <span className={styles.rowDeg}>{r.either ? "" : r.degree}</span>
                <span className={styles.rowHouse}>{r.house ? `${ORDINALS[r.house - 1]} house` : ""}</span>
                <span className={styles.rowTags}>
                  {r.retro && <span className={styles.tag} title="Appearing to move backward when you were born">Retrograde</span>}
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
          <summary>What the tags mean</summary>
          <ul className={styles.plainList}>
            {(Object.keys(DIGNITY_WORDS) as (keyof typeof DIGNITY_WORDS)[]).map((key) => (
              <li key={key}><strong>{DIGNITY_WORDS[key].name}.</strong> {DIGNITY_WORDS[key].about}</li>
            ))}
            <li><strong>Retrograde.</strong> Seen from the Earth, the planet appeared to be moving backward through the zodiac when you were born.</li>
          </ul>
        </details>
      </section>

      <section className={styles.block} id="aspects">
        <h2 className={styles.h2}>Aspects</h2>
        <p className={styles.sectionLead}>
          An aspect is the angle between two planets: how two parts of you get along. The closer to exact, the louder it is.{" "}
          {chart.has_time ? "" : "The Moon's aspects are left out, because without a birth time its place is only known to within a few degrees."}
        </p>
        <ul className={styles.kinds}>
          {ASPECT_ORDER.map((type) => (
            <li key={type}>
              <span className={styles.kindHead}><AspectMark type={type} size={16} /> <strong>{ASPECT_KINDS[type].name}</strong> <span className={styles.orb}>{ASPECT_KINDS[type].angle}</span></span>
              <span className={styles.kindPlain}>One {ASPECT_KINDS[type].plain} the other.</span>
              <span>{ASPECT_KINDS[type].feels}</span>
            </li>
          ))}
        </ul>
        <div className={styles.filterRow} role="group" aria-label="Which aspects to show">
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
            {allAspects ? "Show the ten tightest" : `Show all ${shown.length}`}
          </button>
        )}
        <details className={styles.glossary}>
          <summary>The aspect grid, and why each angle means what it does</summary>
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
                <li key={type}><AspectMark type={type} /> <strong>{ASPECT_KINDS[type].name}</strong> {ASPECT_KINDS[type].about}</li>
              ))}
            </ul>
          </div>
        </details>
      </section>

      {houses && (
        <section className={styles.block} id="houses">
          <h2 className={styles.h2}>Houses</h2>
          <p className={styles.sectionLead}>
            Twelve areas of life. Each has a sign on its doorstep, and that sign&apos;s ruling planet carries the house&apos;s business to wherever it sits.
          </p>
          <ol className={styles.houses}>
            {houses.map((h) => (
              <li key={h.house}>
                <span className={styles.houseNo}>{h.house}</span>
                <div>
                  <p className={styles.houseHead}>
                    <strong>{h.area}</strong>
                    <span className={styles.meta}><Glyph name={SIGNS[h.sign]} size={14} /> {h.signName} on the cusp</span>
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
                    <strong>Its ruler, {POINT_WORDS[h.ruler].name}, is in your {ORDINALS[h.rulerHouse - 1]} house.</strong>{" "}
                    {h.rulerText || "This is your chart ruler: it is read with your rising sign."}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {patterns.length > 0 && (
        <section className={styles.block} id="patterns">
          <h2 className={styles.h2}>Patterns</h2>
          <p className={styles.sectionLead}>Shapes that several planets make together.</p>
          <div className={styles.cards}>
            {patterns.map((p) => (
              <div key={`${p.type}${p.planets.join()}${p.name}`} className={styles.cardBox}>
                <h3>{p.name}</h3>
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
                  <span className={styles.orb}>{t.orb < 0.25 ? "exact now" : `${t.orb.toFixed(1)}° ${t.building ? "and closing" : "and easing off"}`}</span>
                </span>
                <span>{t.text}</span>
                <span className={styles.fine}>{t.pace}</span>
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
            The slow planets come back to where they were when you were born, or reach the halfway mark, at about the same age for everyone.
            These are yours, dated. Press a date to watch that sky.
          </p>
          {!chapters && <p className={styles.fine}>Working out the dates…</p>}
          {chapters && (
            <ol className={styles.years}>
              {chapters.map((c) => {
                const live = c.times.some((t) => t.when === "now" || t.when === "next");
                return (
                  <li key={c.key} className={live ? styles.yearLive : undefined}>
                    <div className={styles.yearHead}>
                      <h3>{c.name}</h3>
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
          Tropical zodiac. Positions from Astronomy Engine, checked against Swiss Ephemeris; Chiron from a Swiss Ephemeris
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
