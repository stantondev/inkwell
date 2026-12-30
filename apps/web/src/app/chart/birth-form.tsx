"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { calcChart, type StoredChart } from "@/lib/astro/chart";
import { PLACES_URL, parsePlaces, placeLabel, searchPlaces, type Place, type PlaceIndex } from "@/lib/astro/places";
import { usableTimeZone, wallTimeToUtc } from "@/lib/astro/time";
import styles from "./chart.module.css";

interface Props {
  redo: boolean;
  onCancel?: () => void;
  /** Saves the finished chart. Returns an error message, or null when saved. */
  onChart: (chart: StoredChart) => Promise<string | null>;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/**
 * The birth details form. Nothing typed here is sent anywhere: the chart is
 * worked out on this device and only the finished chart is saved.
 */
export function BirthForm({ redo, onCancel, onChart }: Props) {
  const [day, setDay] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [time, setTime] = useState("");
  const [noTime, setNoTime] = useState(false);
  const [query, setQuery] = useState("");
  const [place, setPlace] = useState<Place | null>(null);
  const [index, setIndex] = useState<PlaceIndex | null>(null);
  const [placesFailed, setPlacesFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [byHand, setByHand] = useState(false);
  const [lat, setLat] = useState("");
  const [lon, setLon] = useState("");
  const [zone, setZone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const loading = useRef(false);

  // The list of towns is the same file for everyone and is searched here, on this device.
  function loadPlaces() {
    if (index || loading.current) return;
    loading.current = true;
    fetch(PLACES_URL)
      .then((r) => (r.ok ? r.text() : Promise.reject()))
      .then((text) => setIndex(parsePlaces(text)))
      .catch(() => {
        setPlacesFailed(true);
        setByHand(true);
      })
      .finally(() => {
        loading.current = false;
      });
  }

  const matches = useMemo(() => (index && !place ? searchPlaces(index, query) : []), [index, query, place]);
  useEffect(() => setActive(0), [query]);

  const zones = useMemo(() => {
    try {
      return (Intl as unknown as { supportedValuesOf: (k: string) => string[] }).supportedValuesOf("timeZone");
    } catch {
      return [];
    }
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const y = Number(year);
    const m = Number(month);
    const d = Number(day);
    const real = new Date(Date.UTC(2000, m - 1, d));
    real.setUTCFullYear(y);
    if (!y || !m || !d || y < 1800 || y > new Date().getFullYear() || real.getUTCMonth() !== m - 1 || real.getUTCDate() !== d) {
      setError("Enter the day, month and year you were born.");
      return;
    }
    const hasTime = !noTime && /^\d{2}:\d{2}$/.test(time);
    if (!noTime && !hasTime) {
      setError("Enter your birth time, or tick “I don’t know my birth time”.");
      return;
    }

    let latitude: number | undefined;
    let longitude: number | undefined;
    let timeZone: string | null = null;
    if (byHand) {
      if (lat !== "" || lon !== "" || zone !== "") {
        latitude = Number(lat);
        longitude = Number(lon);
        timeZone = usableTimeZone(zone);
        if (!(Math.abs(latitude) <= 90) || !(Math.abs(longitude) <= 180) || lat === "" || lon === "" || !timeZone) {
          setError("Enter a latitude between −90 and 90, a longitude between −180 and 180, and pick a time zone.");
          return;
        }
      }
    } else if (place) {
      latitude = place.latitude;
      longitude = place.longitude;
      timeZone = usableTimeZone(place.timeZone);
      if (!timeZone) {
        setError("This browser doesn't know that place's time zone. Use “Enter it by hand” and pick the nearest zone.");
        return;
      }
    }
    if (hasTime && !timeZone) {
      setError("Choose where you were born from the list. The place is needed to work out which sign was rising and how the sky was laid out above you.");
      return;
    }

    setBusy(true);
    try {
      let chart: StoredChart;
      if (hasTime && timeZone) {
        const [h, min] = time.split(":").map(Number);
        chart = calcChart({ utc: wallTimeToUtc(y, m, d, h, min, timeZone), hasTime: true, latitude, longitude, year: y, month: m, day: d });
      } else {
        // No birth time: the planets at midday, and a note of any sign the Sun or Moon changed that day.
        const startOfDay = timeZone ? wallTimeToUtc(y, m, d, 0, 0, timeZone) : new Date(real.getTime() - 12 * 3600_000);
        const endOfDay = timeZone
          ? new Date(wallTimeToUtc(y, m, d, 23, 59, timeZone).getTime() + 60_000)
          : new Date(real.getTime() + 36 * 3600_000);
        const midday = new Date((startOfDay.getTime() + endOfDay.getTime()) / 2);
        chart = calcChart({ utc: midday, dayStartUtc: startOfDay, dayEndUtc: endOfDay, hasTime: false, year: y, month: m, day: d });
      }
      const failed = await onChart(chart);
      if (failed) setError(failed);
    } catch {
      setError("Something went wrong working out the chart. Check the details and try again.");
    } finally {
      setBusy(false);
    }
  }

  function choose(p: Place) {
    setPlace(p);
    setQuery(placeLabel(p));
    setOpen(false);
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <header className={styles.formHead}>
        <p className={styles.kicker}>Birth chart</p>
        <h1 className={styles.formTitle}>{redo ? "Work out your chart again" : "The sky when you were born"}</h1>
        <p className={styles.formLead}>
          A map of the sky at the minute you were born, and what it is said to mean: where the Sun, the Moon and every
          planet stood, how they get along with each other, and what each one says about you, all in plain words. It
          stays private unless you choose to show part of it on your page.
        </p>
      </header>

      <fieldset className={styles.field}>
        <legend>When were you born?</legend>
        <div className={styles.dateRow}>
          <label>
            <span>Day</span>
            <input inputMode="numeric" autoComplete="off" maxLength={2} value={day} onChange={(e) => setDay(e.target.value.replace(/\D/g, ""))} placeholder="4" />
          </label>
          <label className={styles.grow}>
            <span>Month</span>
            <select value={month} onChange={(e) => setMonth(e.target.value)}>
              <option value="">Month</option>
              {MONTHS.map((name, i) => (
                <option key={name} value={i + 1}>{name}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Year</span>
            <input inputMode="numeric" autoComplete="off" maxLength={4} value={year} onChange={(e) => setYear(e.target.value.replace(/\D/g, ""))} placeholder="1989" />
          </label>
        </div>
        {(() => {
          // Say the date back in full, so a slip in the year is seen before the chart is made.
          const y = Number(year), m = Number(month), d = Number(day);
          if (year.length !== 4 || !m || !d) return null;
          const date = new Date(Date.UTC(y, m - 1, d));
          if (date.getUTCMonth() !== m - 1) return null;
          const said = new Intl.DateTimeFormat("en-US", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
          return <p className={styles.hint}>Born {said}. Check the year before you go on.</p>;
        })()}
      </fieldset>

      <fieldset className={styles.field}>
        <legend>What time?</legend>
        <div className={styles.timeRow}>
          <input type="time" aria-label="Birth time" value={time} disabled={noTime} onChange={(e) => setTime(e.target.value)} />
          <label className={styles.check}>
            <input type="checkbox" checked={noTime} onChange={(e) => setNoTime(e.target.checked)} />
            I don’t know my birth time
          </label>
        </div>
        <p className={styles.hint}>
          {noTime
            ? "You'll still get every planet's sign. Two things need the hour and are left out: your rising sign (the sign coming up over the horizon) and the twelve areas of life the sky is divided into."
            : "The time on your birth certificate, as the clock read where you were born. A few minutes can change your rising sign, the sign that was coming up over the horizon."}
        </p>
      </fieldset>

      <fieldset className={styles.field}>
        <legend>Where?{noTime ? " (optional)" : ""}</legend>
        {!byHand ? (
          <div className={styles.placeBox}>
            <input
              type="text"
              role="combobox"
              aria-expanded={open && matches.length > 0}
              aria-controls="birthplace-list"
              aria-autocomplete="list"
              autoComplete="off"
              spellCheck={false}
              placeholder="Town or city"
              value={query}
              onFocus={() => {
                loadPlaces();
                setOpen(true);
              }}
              onChange={(e) => {
                setQuery(e.target.value);
                setPlace(null);
                setOpen(true);
              }}
              onKeyDown={(e) => {
                if (!matches.length) return;
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setActive((a) => (a + 1) % matches.length);
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setActive((a) => (a - 1 + matches.length) % matches.length);
                } else if (e.key === "Enter") {
                  e.preventDefault();
                  choose(matches[active]);
                } else if (e.key === "Escape") {
                  setOpen(false);
                }
              }}
            />
            {open && matches.length > 0 && (
              <ul id="birthplace-list" role="listbox" className={styles.placeList}>
                {matches.map((p, i) => (
                  <li
                    key={`${p.name}${p.latitude}${p.longitude}`}
                    role="option"
                    aria-selected={i === active}
                    className={i === active ? styles.placeActive : undefined}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      choose(p);
                    }}
                    onMouseEnter={() => setActive(i)}
                  >
                    {placeLabel(p)}
                  </li>
                ))}
              </ul>
            )}
            {place && <p className={styles.hint}>Time zone: {place.timeZone.replace(/_/g, " ")}</p>}
            {!place && query.length >= 2 && index && matches.length === 0 && (
              <p className={styles.hint}>No town by that name in the list. Try the nearest larger town, or enter it by hand.</p>
            )}
            {!index && query.length >= 2 && !placesFailed && <p className={styles.hint}>Loading the list of towns…</p>}
          </div>
        ) : (
          <div className={styles.handRow}>
            <label>
              <span>Latitude (north is +)</span>
              <input inputMode="decimal" value={lat} onChange={(e) => setLat(e.target.value)} placeholder="39.77" />
            </label>
            <label>
              <span>Longitude (east is +)</span>
              <input inputMode="decimal" value={lon} onChange={(e) => setLon(e.target.value)} placeholder="-86.16" />
            </label>
            <label className={styles.grow}>
              <span>Time zone</span>
              <select value={zone} onChange={(e) => setZone(e.target.value)}>
                <option value="">Choose…</option>
                {zones.map((z) => (
                  <option key={z} value={z}>{z.replace(/_/g, " ")}</option>
                ))}
              </select>
            </label>
          </div>
        )}
        <button type="button" className={styles.linkButton} onClick={() => { setByHand(!byHand); setPlace(null); setQuery(""); }}>
          {byHand ? "Search for a town instead" : "My town isn’t listed: enter it by hand"}
        </button>
        {placesFailed && <p className={styles.hint}>The list of towns didn’t load, so enter the place by hand.</p>}
      </fieldset>

      <aside className={styles.promise}>
        <strong>What you type here stays on this device.</strong> The chart is worked out here, in your browser, and
        Inkwell saves only the result: where each planet stood. Those positions belong to one moment, so they are kept
        for your eyes alone, and the card on your page shows sign names and nothing finer. To change the chart later,
        you enter your details again.
      </aside>

      {error && <p role="alert" className={styles.error}>{error}</p>}

      <div className={styles.formActions}>
        <button type="submit" className={styles.primary} disabled={busy}>
          {busy ? "Working it out…" : redo ? "Replace my chart" : "Make my chart"}
        </button>
        {onCancel && (
          <button type="button" className={styles.secondary} onClick={onCancel}>
            Keep the chart I have
          </button>
        )}
      </div>
      <p className={styles.credit}>
        Positions from Astronomy Engine. Towns from GeoNames (CC BY 4.0). Astrology is offered here for reflection, not prediction.
      </p>
    </form>
  );
}
