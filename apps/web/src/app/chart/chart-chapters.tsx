"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Glyph } from "@/components/astro/glyph";
import { PLANETS, SIGNS, hasPlacidus, type HouseSystem, type StoredChart } from "@/lib/astro/chart";
import { whyLine } from "@/lib/astro/deep";
import {
  ORDINALS,
  type ChapterReading, type ChartReading, type Nature, type ReadKey, type TransitReading,
} from "@/lib/astro/read";
import { ASPECT_PLAIN, MODE_PLAIN } from "@/lib/astro/plain";
import { skyPointId, skyYearId } from "@/lib/astro/sky-prompts";
import { DIGNITY_WORDS, POINT_WORDS } from "@/lib/astro/words";
import { ASPECT_KINDS } from "@/lib/astro/words/aspects-points";
import { TRANSIT_INTRO } from "@/lib/astro/words/transits";
import type { Chapter, ChapterId } from "./chapters";
import { ASPECT_ORDER, AspectCard, AspectMark, NATURE_WORD, PointBody, PointGlyph } from "./chart-parts";
import type { SaveBody } from "./chart-room";
import { SkyWriting } from "./sky-writing";
import { WriteAbout } from "./write-about";
import styles from "./chart.module.css";

/** What every chapter is handed: the chart's reading and the few things a chapter can do. */
export interface ChapterCtx {
  chart: StoredChart;
  reading: ChartReading;
  /** Today, once the page is in the browser (null on the server, so both draw the same first page). */
  now: Date | null;
  transits: TransitReading[];
  /** The dated turning points ("Your years"), once worked out. */
  years: ChapterReading[] | null;
  born: Date | null;
  busy: boolean;
  change: (body: SaveBody, done?: string) => void;
  /** Light a planet in the sky and read it there. */
  show: (key: ReadKey) => void;
  /** Play the sky of a date. */
  seeSky: (t: number) => void;
  /** A planet's row to open and bring into view (`/chart#planet-mars`). */
  openRow: string | null;
  username: string;
}

/** A card that stays folded until it is opened, so a chapter starts as a list you can take in at a glance. */
function Fold({ title, term, open = false, wide = false, children }: { title: ReactNode; term?: string; open?: boolean; wide?: boolean; children: ReactNode }) {
  return (
    <details data-fold className={`${styles.cardBox} ${styles.fold}${wide ? ` ${styles.cardWide}` : ""}`} open={open}>
      <summary>
        <h3>{title}{term && <span className={styles.term}>{term}</span>}</h3>
      </summary>
      <div className={styles.foldBody}>{children}</div>
    </details>
  );
}

/** "Open them all" for a chapter of folded things. */
export function OpenAll({ scope }: { scope: React.RefObject<HTMLElement | null> }) {
  const [all, setAll] = useState(false);
  return (
    <button
      type="button"
      className={styles.openAll}
      aria-pressed={all}
      onClick={() => {
        scope.current?.querySelectorAll<HTMLDetailsElement>("details[data-fold]").forEach((d) => { d.open = !all; });
        setAll(!all);
      }}
    >
      {all ? "Close them all" : "Open them all"}
    </button>
  );
}

// ── Start here ──────────────────────────────────────────────────────────────────────────────────────────────

/** One line about this chart for each chapter's card: the reason to open it. */
function factFor(id: ChapterId, ctx: ChapterCtx): string | null {
  const { reading, now, transits, years } = ctx;
  const { portrait, aspects, houses, patterns, byKey } = reading;
  const name = (key: string) => POINT_WORDS[key as keyof typeof POINT_WORDS]?.name ?? key;
  switch (id) {
    case "portrait":
      return portrait.strongest ? `${name(portrait.strongest.planet)} leads your chart` : `A ${portrait.shape.name.toLowerCase()} of planets`;
    case "planets": {
      const sun = byKey.get("sun")!, moon = byKey.get("moon")!, rising = byKey.get("asc");
      return `${sun.signName} Sun, ${moon.signName} Moon${rising ? `, ${rising.signName} rising` : ""}`;
    }
    case "aspects":
      return aspects[0] ? `Strongest: ${name(aspects[0].a)} and ${name(aspects[0].b)}` : null;
    case "houses": {
      if (!houses) return null;
      const busiest = [...houses].sort((a, b) => b.inside.length - a.inside.length)[0];
      return busiest.inside.length >= 2 ? `Busiest: ${busiest.area}` : null;
    }
    case "patterns":
      return patterns[0]?.plain ?? null;
    case "now":
      return !now ? null : transits[0] ? transits[0].title : "A quiet stretch today";
    case "years": {
      if (!years) return null;
      const live = years.find((c) => c.times.some((t) => t.when === "now"));
      const next = years.find((c) => c.times.some((t) => t.when === "next"));
      return live ? `Now: ${live.plain}` : next ? `Next: ${next.plain}` : null;
    }
    default:
      return null;
  }
}

export function OverviewChapter({ ctx, chapters, go }: { ctx: ChapterCtx; chapters: Chapter[]; go: (id: ChapterId) => void }) {
  return (
    <>
      <p className={styles.sectionLead}>
        Your chart is read a chapter at a time. Start anywhere: each chapter is short, and the sky above stays with you.
        Tap a planet in it at any point to read that planet.
      </p>
      <ol className={styles.chapterCards}>
        {chapters.filter((c) => c.id !== "overview").map((c) => {
          const fact = factFor(c.id, ctx);
          return (
            <li key={c.id}>
              <a href={`#${c.id}`} className={styles.chapterCard} onClick={(e) => { e.preventDefault(); go(c.id); }}>
                <span className={styles.chapterCardNo} aria-hidden="true">{chapters.indexOf(c) + 1}</span>
                <span className={styles.chapterCardTitle}>{c.title}</span>
                <span className={styles.chapterCardBlurb}>{c.blurb}</span>
                {fact && <span className={styles.chapterCardFact}>{fact}</span>}
              </a>
            </li>
          );
        })}
      </ol>
      <SkyWriting username={ctx.username} />
    </>
  );
}

// ── The big picture ─────────────────────────────────────────────────────────────────────────────────────────

export function PortraitChapter({ ctx }: { ctx: ChapterCtx }) {
  const { reading, show } = ctx;
  const { portrait, byKey } = reading;
  const sun = byKey.get("sun")!, moon = byKey.get("moon")!, rising = byKey.get("asc");
  return (
    <>
      <p className={styles.sectionLead}>
        Your chart as a whole, before any single planet. A birth chart is a map of the sky at the minute you were
        born: where the Sun, the Moon and the planets stood, seen from your birthplace. Astrologers read each planet
        as a part of you, and its place in the sky as how that part behaves.
      </p>
      <div className={styles.cards}>
        {portrait.blend && (
          <Fold wide open title={`${sun.signName} Sun with a ${moon.signName} Moon`}>
            <p>{portrait.blend}</p>
          </Fold>
        )}
        {portrait.sunRising && rising && (
          <Fold open title="Who you are and how you come across">
            <p className={styles.meta}>{sun.signName} Sun, {rising.signName} rising</p>
            <p>{portrait.sunRising}</p>
          </Fold>
        )}
        {portrait.strongest && (
          <Fold open title={<><Glyph name={portrait.strongest.planet} size={17} /> The planet that shapes you most: {POINT_WORDS[portrait.strongest.planet].name}</>}>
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
          </Fold>
        )}
        <Fold title="How your planets are spread" term={`${portrait.shape.name} shape`}>
          <p className={styles.meta}>
            Look at the sky above: are your planets bunched together, split in two, or scattered all round? Astrologers
            read the overall spread as a clue to how you go at life.
            {portrait.shape.lead ? ` The planet to watch in yours is ${POINT_WORDS[portrait.shape.lead].name}.` : ""}
          </p>
          <p>{portrait.shape.about}</p>
        </Fold>
        {portrait.sect && (
          <Fold title={portrait.sect.plain} term={portrait.sect.name}>
            <p className={styles.meta}>
              The oldest astrology treats day births and night births differently, and it changes which planets
              help you most.
            </p>
            <p>{portrait.sect.about}</p>
          </Fold>
        )}
        <Fold title="Fire, earth, air and water" term="elements">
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
        </Fold>
        <Fold title="Starting, holding and adapting" term="modes">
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
        </Fold>
        {portrait.hemispheres.length > 0 && (
          <Fold title="Which half of the sky your planets were in">
            <p className={styles.meta}>
              Above the horizon or below it, on the rising side or the setting side. When most of your planets share
              one half, astrologers read it as a leaning.
            </p>
            {portrait.hemispheres.map((text) => <p key={text}>{text}</p>)}
          </Fold>
        )}
        {portrait.moonPhase && (
          <Fold title={`Born under a ${portrait.moonPhase.name}`}>
            <p className={styles.meta}>The shape of the Moon in the sky on the day you were born.</p>
            <p>{portrait.moonPhase.about}</p>
          </Fold>
        )}
        {portrait.lifePath && (
          <Fold title={`Life Path ${portrait.lifePath.number}: ${portrait.lifePath.title}`}>
            <p className={styles.meta}>From numerology: the digits of your birth date, added down.</p>
            <p>{portrait.lifePath.about}</p>
          </Fold>
        )}
        {(portrait.receptions.length > 0 || portrait.dispositor) && (
          <Fold title="Which planets work for which">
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
          </Fold>
        )}
        {portrait.stars.length > 0 && (
          <Fold title="Bright stars beside your planets" term="fixed stars">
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
          </Fold>
        )}
      </div>
    </>
  );
}

// ── Your planets, one by one ────────────────────────────────────────────────────────────────────────────────

export function PlanetsChapter({ ctx }: { ctx: ChapterCtx }) {
  const { reading, show, openRow } = ctx;
  const { points, aspects } = reading;
  const table = useRef<HTMLDivElement>(null);

  // `/chart#planet-mars`: open that planet's row and bring it into view.
  useEffect(() => {
    if (!openRow) return;
    const row = table.current?.querySelector<HTMLDetailsElement>(`#planet-${CSS.escape(openRow)}`);
    if (!row) return;
    row.open = true;
    const id = window.setTimeout(() => row.scrollIntoView({ block: "start" }), 80);
    return () => window.clearTimeout(id);
  }, [openRow]);

  return (
    <>
      <p className={styles.sectionLead}>
        Each planet is a part of you: the Moon your feelings, Mercury your mind, Mars your drive. Each row shows
        the sign it was in (how that part of you behaves), exactly where in that sign, and which of the twelve areas
        of life it fell in (where it shows up). Open any row to read it. The last few rows are points worked out
        from the sky, not planets, and each one says what it is.
      </p>
      <div className={styles.table} ref={table}>
        {points.map((r) => (
          <details data-fold key={r.key} className={styles.row} id={`planet-${r.key}`}>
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
              <PointBody r={r} aspects={aspects.filter((a) => a.a === r.key || a.b === r.key)} />
              <div className={styles.rowFoot}>
                <button type="button" className={styles.linkButton} onClick={() => show(r.key)}>Show it in the sky ↑</button>
                <WriteAbout id={skyPointId(r.key)} />
              </div>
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
    </>
  );
}

// ── How your planets get along ──────────────────────────────────────────────────────────────────────────────

export function AspectsChapter({ ctx }: { ctx: ChapterCtx }) {
  const { chart, reading } = ctx;
  const { aspects } = reading;
  const [filter, setFilter] = useState<Nature | "all">("all");
  const [all, setAll] = useState(false);
  const shown = aspects.filter((a) => filter === "all" || a.nature === filter);
  return (
    <>
      <p className={styles.sectionLead}>
        Any two planets stand at some angle to each other in the sky, and a few angles matter: side by side, a sixth,
        a quarter, a third or half the circle apart. Astrologers read each as a relationship between two parts of you,
        friendly or strained, and call it an aspect. The closer the angle is to exact, the stronger you feel it.{" "}
        {chart.has_time ? "" : "The Moon is left out here, because without a birth time its place is only known to within a few degrees."}
      </p>
      <details className={`${styles.glossary} ${styles.glossaryTop}`}>
        <summary>The six kinds of link, in plain words</summary>
        <ul className={styles.kinds}>
          {ASPECT_ORDER.map((type) => (
            <li key={type}>
              <span className={styles.kindHead}><AspectMark type={type} size={16} /> <strong>{ASPECT_PLAIN[type].name}</strong> <span className={styles.term}>{ASPECT_PLAIN[type].term} · {ASPECT_KINDS[type].angle}</span></span>
              <span className={styles.kindPlain}>{ASPECT_PLAIN[type].gist}</span>
              <span>{ASPECT_KINDS[type].feels}</span>
            </li>
          ))}
        </ul>
      </details>
      <div className={styles.filterRow} role="group" aria-label="Which links to show">
        {(["all", "blend", "ease", "friction"] as const).map((key) => (
          <button key={key} type="button" className={styles.chip} aria-pressed={filter === key} onClick={() => setFilter(key)}>
            {key === "all" ? `All ${aspects.length}` : `${NATURE_WORD[key]} ${aspects.filter((a) => a.nature === key).length}`}
          </button>
        ))}
      </div>
      <ul className={styles.aspectList}>
        {(all ? shown : shown.slice(0, 10)).map((a) => <AspectCard key={`${a.a}-${a.b}`} a={a} />)}
      </ul>
      {shown.length > 10 && (
        <button type="button" className={styles.secondary} onClick={() => setAll((v) => !v)}>
          {all ? "Show the ten strongest" : `Show all ${shown.length}`}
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
    </>
  );
}

// ── Twelve areas of your life ───────────────────────────────────────────────────────────────────────────────

export function HousesChapter({ ctx }: { ctx: ChapterCtx }) {
  const { chart, reading, busy, change, show } = ctx;
  const houses = reading.houses;
  if (!houses) return null;
  return (
    <>
      <p className={styles.sectionLead}>
        Picture the sky around your birthplace cut into twelve slices, starting at the eastern horizon. Astrologers
        call the slices houses, and each stands for one area of life: money, home, love, work. A planet in a slice
        brings its concerns into that area. Each slice also begins in a sign, and the planet in charge of that sign
        looks after the area from wherever it sits. Open any area to read it.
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
              {h.inside.length > 0 && (
                <p className={styles.patternWho}>
                  {h.inside.map((key) => (
                    <button key={key} type="button" className={styles.chip} onClick={() => show(key)}>
                      <PointGlyph k={key} size={13} /> {POINT_WORDS[key].name}
                    </button>
                  ))}
                </p>
              )}
              <details data-fold className={styles.more}>
                <summary>Read about this area</summary>
                <p className={styles.houseAbout}>{h.about} {h.angular}</p>
                <p className={styles.houseRuler}>
                  <strong>
                    {POINT_WORDS[h.ruler].name} looks after this area, from your area of {houses[h.rulerHouse - 1].area}.
                  </strong>{" "}
                  {h.rulerText || "This planet is in charge of your whole chart, and it is read with your rising sign."}{" "}
                  <span className={styles.term}>ruler in the {ORDINALS[h.rulerHouse - 1]} house</span>
                </p>
              </details>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}

// ── Shapes your planets make together ───────────────────────────────────────────────────────────────────────

export function PatternsChapter({ ctx }: { ctx: ChapterCtx }) {
  const { reading, show } = ctx;
  return (
    <>
      <p className={styles.sectionLead}>
        When three or more planets stand at particular angles to each other they form a figure, a triangle or a
        cross or a crowd, and astrologers read the whole figure as one thing: a talent, a tension, or a pile-up of
        attention. Each has an old name, shown beside it.
      </p>
      <div className={styles.cards}>
        {reading.patterns.map((p) => (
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
    </>
  );
}

// ── The sky now ─────────────────────────────────────────────────────────────────────────────────────────────

export function NowChapter({ ctx }: { ctx: ChapterCtx }) {
  const { now, transits, born, seeSky } = ctx;
  return (
    <>
      <p className={styles.sectionLead}>{TRANSIT_INTRO}</p>
      {!now && <p className={styles.fine}>Looking at today&rsquo;s sky…</p>}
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
    </>
  );
}

// ── Your years ──────────────────────────────────────────────────────────────────────────────────────────────

export function YearsChapter({ ctx }: { ctx: ChapterCtx }) {
  const { years, seeSky } = ctx;
  const month = useMemo(() => new Intl.DateTimeFormat(undefined, { month: "short", year: "numeric", timeZone: "UTC" }), []);
  return (
    <>
      <p className={styles.sectionLead}>
        Every planet takes its own time to circle the sky: Jupiter 12 years, Saturn 29, Uranus 84. So each one comes
        back to where it stood at your birth, or reaches a quarter or half of the way round, at about the same age
        for everyone, and astrologers read those ages as turning points. These are yours, dated. Press a date to
        watch that sky, and open a turning point to read it.
      </p>
      {!years && <p className={styles.fine}>Working out the dates…</p>}
      {years && (
        <ol className={styles.years}>
          {years.map((c) => {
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
                <details data-fold className={styles.more} open={live}>
                  <summary>What this turning point asks</summary>
                  <p>{c.about}</p>
                  <p className={styles.ask}>{c.ask}</p>
                  <WriteAbout id={skyYearId(c.key)} />
                </details>
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}
