"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChartCard } from "@/components/astro/chart-card";
import { Glyph, type GlyphName } from "@/components/astro/glyph";
import {
  ELEMENTS, MODES, PLANETS, SIGNS, balanceOf, cuspsOf, formatDegree, hasPlacidus, houseOf, signIndex,
  type AspectKey, type HouseSystem, type StoredChart,
} from "@/lib/astro/chart";
import { chartRuler, hemispheres, moonPhaseOf, patternsOf } from "@/lib/astro/insight";
import { ORDINALS, READ_ORDER, readAspects, readPoint, type ReadKey, type Reading } from "@/lib/astro/read";
import {
  ASPECT_WORDS, ELEMENT_WORDS, HOUSE_WORDS, LIFE_PATH_WORDS, MODE_WORDS, MOON_PHASE_WORDS,
  PATTERN_WORDS, POINT_WORDS, SIGN_WORDS,
} from "@/lib/astro/words";
import { ChartWheel } from "./chart-wheel";
import type { ChartData, SaveBody } from "./chart-room";
import styles from "./chart.module.css";

interface Props {
  data: ChartData;
  username: string;
  save: (body: SaveBody) => Promise<string | null>;
  remove: () => Promise<string | null>;
  onRedo: () => void;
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

function glyphFor(key: ReadKey): GlyphName | null {
  return key === "asc" || key === "mc" ? null : (key as GlyphName);
}

function PointGlyph({ k, size = 18 }: { k: ReadKey; size?: number }) {
  const g = glyphFor(k);
  return g ? <Glyph name={g} size={size} /> : <span className={styles.angleTag}>{k === "asc" ? "AC" : "MC"}</span>;
}

function where(r: Reading): string {
  return [
    r.either ? null : `${r.degree} ${r.signName}`,
    r.house ? `${ORDINALS[r.house - 1]} house` : null,
    r.retro ? "retrograde" : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function ChartView({ data, username, save, remove, onRedo }: Props) {
  const { chart } = data;
  const [selected, setSelected] = useState<ReadKey | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const readings = useMemo(
    () => READ_ORDER.map((key) => readPoint(chart, key)).filter((r): r is Reading => r !== null),
    [chart]
  );
  const byKey = useMemo(() => new Map(readings.map((r) => [r.key, r])), [readings]);
  const aspects = useMemo(() => readAspects(chart), [chart]);
  const balance = useMemo(() => balanceOf(chart), [chart]);
  const patterns = useMemo(() => patternsOf(chart), [chart]);
  const cusps = cuspsOf(chart);
  const phase = moonPhaseOf(chart);
  const ruler = chartRuler(chart);
  const halves = hemispheres(chart);
  const life = LIFE_PATH_WORDS[chart.life_path];
  const sun = byKey.get("sun")!;
  const moon = byKey.get("moon")!;
  const rising = byKey.get("asc");
  const picked = selected ? byKey.get(selected) ?? null : null;
  const pickedAspects = selected ? aspects.filter((a) => a.a === selected || a.b === selected) : [];

  async function change(body: SaveBody, done = "Saved") {
    setBusy(true);
    setNote(null);
    const error = await save(body);
    setBusy(false);
    setNote(error ?? done);
  }

  const total = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0) || 1;

  return (
    <article className={styles.view}>
      <header className={styles.head}>
        <div>
          <p className={styles.kicker}>Your birth chart</p>
          <h1 className={styles.title}>
            {sun.signName} Sun, {moon.signName} Moon{rising ? `, ${rising.signName} rising` : ""}
          </h1>
          <p className={styles.sub}>
            Only you can see this page.{" "}
            {chart.has_time ? "" : "Made without a birth time, so there is no rising sign and there are no houses. "}
            <a href="#your-page">Choose what your page shows</a>.
          </p>
        </div>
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
      </header>

      <section className={styles.stage}>
        <div className={styles.wheelWrap}>
          <ChartWheel chart={chart} selected={selected} onSelect={setSelected} />
          <p className={styles.wheelHint}>Choose a planet on the wheel to read about it.</p>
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
              <p className={styles.meta}>{where(picked)}</p>
              <p className={styles.about}>{POINT_WORDS[picked.key].about}</p>
              {picked.paragraphs.map((text, i) => (
                <p key={i}>{text}</p>
              ))}
              {pickedAspects.length > 0 && (
                <>
                  <h3 className={styles.small}>Its aspects</h3>
                  <ul className={styles.aspectList}>
                    {pickedAspects.map((a) => (
                      <li key={`${a.a}-${a.b}`}>
                        <span className={styles.aspectHead}>
                          <AspectMark type={a.type} /> {a.title} <span className={styles.orb}>{a.orb.toFixed(1)}°</span>
                        </span>
                        <span>{a.detail ?? a.sentence}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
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
              <p>{sun.paragraphs[sun.either ? 0 : 0]}</p>
              {ruler && (
                <p className={styles.fact}>
                  <strong>Chart ruler:</strong> {POINT_WORDS[ruler].name}, because it rules your rising sign. Where it sits
                  ({byKey.get(ruler)?.signName}
                  {byKey.get(ruler)?.house ? `, ${ORDINALS[byKey.get(ruler)!.house! - 1]} house` : ""}) colours the whole chart.
                </p>
              )}
              {phase && (
                <p className={styles.fact}>
                  <strong>Born under a {MOON_PHASE_WORDS[phase.phase].name.toLowerCase()}:</strong> {MOON_PHASE_WORDS[phase.phase].about}
                </p>
              )}
              {life && (
                <p className={styles.fact}>
                  <strong>Life Path {chart.life_path}, {life.title}:</strong> {life.about}
                </p>
              )}
            </>
          )}
        </div>
      </section>

      <section className={styles.block}>
        <h2 className={styles.h2}>Planets and points</h2>
        <div className={styles.table} role="table" aria-label="Positions">
          {readings.map((r) => (
            <details key={r.key} className={styles.row} open={selected === r.key}>
              <summary>
                <span className={styles.rowName}><PointGlyph k={r.key} /> {r.name}</span>
                <span className={styles.rowSign}>
                  {!r.either && <Glyph name={SIGNS[r.sign]} size={16} />} {r.signName}
                </span>
                <span className={styles.rowDeg}>{r.either ? "" : r.degree}</span>
                <span className={styles.rowHouse}>{r.house ? `${ORDINALS[r.house - 1]} house` : ""}</span>
                <span className={styles.rowTags}>
                  {r.retro && <span className={styles.tag}>Retrograde</span>}
                  {r.dignity && <span className={styles.tag}>{r.dignity === "domicile" ? "At home" : r.dignity === "exaltation" ? "Exalted" : r.dignity === "detriment" ? "In detriment" : "In fall"}</span>}
                </span>
              </summary>
              <div className={styles.rowBody}>
                <p className={styles.about}>{POINT_WORDS[r.key].about}</p>
                {r.paragraphs.map((text, i) => (
                  <p key={i}>{text}</p>
                ))}
              </div>
            </details>
          ))}
        </div>
      </section>

      <section className={styles.twoUp}>
        <div className={styles.block}>
          <h2 className={styles.h2}>Elements and modes</h2>
          {ELEMENTS.map((e) => (
            <div key={e} className={styles.bar}>
              <span>{ELEMENT_WORDS[e].name}</span>
              <span className={styles.barTrack}><span className={`${styles.barFill} ${styles[`fill_${e}`]}`} style={{ width: `${(balance.elements[e] / total(balance.elements)) * 100}%` }} /></span>
              <span className={styles.barNum}>{balance.elements[e]}</span>
            </div>
          ))}
          <p className={styles.fact}>
            {balance.dominant ? ELEMENT_WORDS[balance.dominant].about : "No single element leads your chart; they share the work."}
          </p>
          {ELEMENTS.filter((e) => balance.elements[e] === 0).map((e) => (
            <p key={e} className={styles.fact}>{ELEMENT_WORDS[e].low}</p>
          ))}
          <div className={styles.gap} />
          {MODES.map((m) => (
            <div key={m} className={styles.bar}>
              <span>{MODE_WORDS[m].name}</span>
              <span className={styles.barTrack}><span className={styles.barFill} style={{ width: `${(balance.modes[m] / total(balance.modes)) * 100}%` }} /></span>
              <span className={styles.barNum}>{balance.modes[m]}</span>
            </div>
          ))}
          <p className={styles.fact}>{MODE_WORDS[[...MODES].sort((a, b) => balance.modes[b] - balance.modes[a])[0]].about}</p>
          <p className={styles.fine}>The Sun, Moon and rising sign count double.</p>
        </div>

        <div className={styles.block}>
          <h2 className={styles.h2}>Patterns</h2>
          {patterns.length === 0 && <p className={styles.fact}>No large pattern ties your planets together. Most charts have none, and the aspects below carry the story.</p>}
          {patterns.map((p, i) => (
            <div key={i} className={styles.pattern}>
              <h3 className={styles.small}>
                {PATTERN_WORDS[p.type].name}
                {p.sign != null ? ` in ${SIGN_WORDS[SIGNS[p.sign]].name}` : p.house ? ` in the ${ORDINALS[p.house - 1]} house` : ""}
              </h3>
              <p className={styles.patternWho}>
                {p.planets.map((k) => (
                  <span key={k}><Glyph name={k} size={15} /> {POINT_WORDS[k].name}</span>
                ))}
              </p>
              <p>{PATTERN_WORDS[p.type].about}{p.apex && p.type !== "kite" ? ` The pressure gathers at your ${POINT_WORDS[p.apex].name}.` : ""}</p>
            </div>
          ))}
          {halves && (
            <p className={styles.fact}>
              <strong>Spread:</strong> {halves.above} planets above the horizon and {halves.below} below; {halves.east} on the
              rising side and {halves.west} on the setting side.
            </p>
          )}
        </div>
      </section>

      {cusps && (
        <section className={styles.block}>
          <h2 className={styles.h2}>Houses</h2>
          <ol className={styles.houses}>
            {cusps.map((cusp, i) => {
              const inside = PLANETS.filter((p) => houseOf(chart.points[p].lon, cusps) === i + 1);
              return (
                <li key={i}>
                  <span className={styles.houseNo}>{i + 1}</span>
                  <div>
                    <p className={styles.houseHead}>
                      <strong>{HOUSE_WORDS[i].area}</strong>
                      <span className={styles.meta}>
                        <Glyph name={SIGNS[signIndex(cusp)]} size={14} /> begins at {formatDegree(cusp)} {SIGN_WORDS[SIGNS[signIndex(cusp)]].name}
                      </span>
                    </p>
                    <p className={styles.houseAbout}>{HOUSE_WORDS[i].about}</p>
                    {inside.length > 0 && (
                      <p className={styles.patternWho}>
                        {inside.map((k) => (
                          <button key={k} type="button" className={styles.chip} onClick={() => { setSelected(k); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                            <Glyph name={k} size={14} /> {POINT_WORDS[k].name}
                          </button>
                        ))}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <section className={styles.block}>
        <h2 className={styles.h2}>Aspects</h2>
        <p className={styles.fact}>
          The angles the planets make to each other, tightest first. {chart.has_time ? "" : "The Moon's aspects are left out, because without a birth time its place is only known to within a few degrees."}
        </p>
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
            {(Object.keys(ASPECT_WORDS) as AspectKey[]).map((type) => (
              <li key={type}><AspectMark type={type} /> <strong>{ASPECT_WORDS[type].name}</strong> {ASPECT_WORDS[type].about}</li>
            ))}
          </ul>
        </div>
        <ul className={styles.aspectList}>
          {aspects.map((a) => (
            <li key={`${a.a}-${a.b}`}>
              <span className={styles.aspectHead}>
                <AspectMark type={a.type} /> {a.title} <span className={styles.orb}>{a.orb.toFixed(1)}° from exact</span>
              </span>
              <span>{a.detail ?? a.sentence}</span>
            </li>
          ))}
        </ul>
      </section>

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
              Add the card to your page, or move it, in <Link href="/arrange">Arrange my page</Link> (it's called Birth chart).{" "}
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
          table. The words are Inkwell's own, written for reflection, not prediction. Inkwell keeps the positions above
          and nothing about your birth date, time or place.
        </p>
        <p role="status" className={styles.status}>{note}</p>
      </footer>
    </article>
  );
}
