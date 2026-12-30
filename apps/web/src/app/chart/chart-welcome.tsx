"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { ReadKey } from "@/lib/astro/read";
import { getSite } from "@/lib/site";
import { ChartSky } from "./chart-sky";
import { SAMPLE_BORN_MS, SAMPLE_CHART, SAMPLE_NAME, SAMPLE_READING } from "./sample-chart";
import styles from "./chart.module.css";

/** Where "Make your birth chart" goes: sign-up, remembering what the person came for. */
const JOIN = "/get-started?for=chart";
const SIGN_IN = "/login?next=/chart";

const SAMPLE_WORDS = {
  heading: "The sky over Kitty Hawk, December 17, 1903",
  moment: "The moment of the first flight",
  start: "1903",
  here: "Kitty Hawk",
};

/**
 * What someone sees at /chart before they have an account: what a birth chart on Inkwell is, a sample sky
 * they can turn and read, and how to make their own. People arrive here from a shared film, so the page has
 * to answer "what is this and how do I get mine" without a sign-in wall in the way.
 */
export function ChartWelcome() {
  const site = getSite();
  const [selected, setSelected] = useState<ReadKey | null>(null);
  const born = useMemo(() => new Date(SAMPLE_BORN_MS), []);
  const picked = selected ? SAMPLE_READING.points.find((p) => p.key === selected) ?? null : null;
  const { signs } = SAMPLE_READING;

  return (
    <div className={`${styles.room} ${styles.welcome}`}>
      <header className={styles.welcomeHero}>
        <p className={styles.kicker}>A birth chart on {site.name}</p>
        <h1 className={styles.welcomeTitle}>What does your sky say?</h1>
        <p className={styles.welcomeLead}>
          The sky as it stood at the moment you were born, drawn so you can turn it and step inside, and read to you
          in plain words. It comes with a name of its own and a short film, and it is free.
        </p>
        <div className={styles.welcomeActions}>
          <Link className={styles.welcomeGo} href={JOIN}>Make your birth chart</Link>
          <Link className={styles.secondary} href={SIGN_IN}>I already have an account</Link>
        </div>
        <p className={styles.fine}>No card and no password. You join with your email.</p>
      </header>

      <section className={styles.stage} aria-label="A sample sky">
        <div className={styles.welcomeSky}>
          <ChartSky
            chart={SAMPLE_CHART}
            selected={selected}
            onSelect={setSelected}
            born={born}
            marks={[]}
            jump={null}
            caption={picked ? { title: picked.title, sub: picked.sub, text: picked.lead } : null}
            sample={SAMPLE_WORDS}
          />
        </div>

        <div className={styles.panel} aria-live="polite">
          {picked ? (
            <>
              <button type="button" className={styles.linkButton} onClick={() => setSelected(null)}>
                ← The whole sample
              </button>
              <h2 className={styles.panelTitle}>{picked.title}</h2>
              <p className={styles.meta}>{picked.sub}</p>
              <p className={styles.lead}>{picked.lead}</p>
              <p className={styles.fine}>
                In your own chart every planet gets this, and more: what it does well, what to watch for, and which
                other planets it is tied to.
              </p>
            </>
          ) : (
            <>
              <p className={styles.kicker}>A sample sky</p>
              <h2 className={styles.panelTitle}>{SAMPLE_NAME.name}</h2>
              <p className={styles.meta}>
                {signs.sun} Sun · {signs.moon} Moon{signs.rising ? ` · ${signs.rising} rising` : ""}
              </p>
              <p className={styles.trioLine}>{SAMPLE_NAME.line}</p>
              <p className={styles.fine}>
                This is the sky over Kitty Hawk, North Carolina, at 10:35 in the morning on December 17, 1903, as the
                first powered flight left the ground. Anyone born at that minute would carry this chart and this name.
                The reading speaks to whoever the chart belongs to.
              </p>
              <h3 className={styles.small}>What stands out in it</h3>
              <ul className={styles.standouts}>
                {SAMPLE_READING.standouts.map((s) => (
                  <li key={s.term}>
                    {s.text} <span className={styles.term}>{s.term}</span>
                  </li>
                ))}
              </ul>
              <p className={styles.fine}>Drag to turn the sky. Tap a planet to read it.</p>
            </>
          )}
        </div>
      </section>

      <section className={styles.block}>
        <h2 className={styles.h2}>What you get</h2>
        <div className={styles.cards}>
          <div className={styles.cardBox}>
            <h3>A sky you can turn and step into</h3>
            <p>
              The planets where they stood, above and below the horizon you were born under. Turn it, step inside it,
              or run the years forward and watch today&apos;s sky cross your own.
            </p>
          </div>
          <div className={styles.cardBox}>
            <h3>A name of its own</h3>
            <p>
              Every combination of Sun, Moon and rising sign has a name and a line, 1,728 in all. Yours opens a short
              film of your chart, with music, that you can save and share.
            </p>
          </div>
          <div className={styles.cardBox}>
            <h3>A reading in plain words</h3>
            <p>
              A typical chart gets about six thousand words: what each planet means in your life, how they pull on
              each other, and what stands out. Every term is explained, and nothing is said twice.
            </p>
          </div>
          <div className={styles.cardBox}>
            <h3>Your years</h3>
            <p>
              The turning points every life passes, dated for yours: the first Saturn return near 29, the halfway
              marks, and where you are now.
            </p>
          </div>
          <div className={styles.cardBox}>
            <h3>Private unless you say otherwise</h3>
            <p>
              Your chart is worked out on your own device. {site.name} saves where the planets stood, so it is there
              when you come back, and only you can see it. You can choose to show your signs on your page.
            </p>
          </div>
          <div className={styles.cardBox}>
            <h3>Free</h3>
            <p>
              The whole chart, with no ads.
              {site.selfHosted ? "" : " Inkwell is paid for by its members, never by advertisers."}
            </p>
          </div>
        </div>
      </section>

      <section className={styles.block}>
        <h2 className={styles.h2}>How to make yours</h2>
        <ol className={styles.welcomeSteps}>
          <li>
            <strong>Join with your email.</strong> There is no password. We send you a link, and you are in.
          </li>
          <li>
            <strong>Set up your journal.</strong> Pick a name and read the house rules. It takes a few minutes, and
            your chart is waiting at the end.
          </li>
          <li>
            <strong>Say when and where you were born.</strong> The date, the time if you know it, and the town. Your
            chart, its name and its film are ready at once.
          </li>
        </ol>
        <div className={styles.welcomeActions}>
          <Link className={styles.welcomeGo} href={JOIN}>Make your birth chart</Link>
          <Link className={styles.secondary} href={SIGN_IN}>Sign in</Link>
        </div>
      </section>

      <section className={styles.welcomeAbout}>
        <p>
          {site.name} is a place to keep a journal, write letters to pen pals and read other people&apos;s writing,
          with no ads and nothing deciding for you what you see. The birth chart is one room in it.{" "}
          <Link href={site.selfHosted ? "/about" : "/"}>See what {site.name} is</Link>.
        </p>
      </section>
    </div>
  );
}
