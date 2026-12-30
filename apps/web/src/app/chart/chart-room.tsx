"use client";

import { useState } from "react";
import type { StoredChart } from "@/lib/astro/chart";
import type { BirthChartCard } from "@/components/astro/chart-card";
import { BirthForm } from "./birth-form";
import { ChartView } from "./chart-view";
import styles from "./chart.module.css";

export interface ChartData {
  chart: StoredChart;
  visibility: BirthChartCard["visibility"];
  show: string[];
  card: BirthChartCard;
  /** The chart card is on the member's page (the `chart` block of their arrangement). */
  on_page: boolean;
}

export type SaveBody = { chart?: StoredChart; visibility?: string; show?: string[] };
export type PageBody = { on: boolean; visibility?: "pen_pals" | "everyone" };

/** The private chart page: the form when there's no chart, the chart when there is. */
export function ChartRoom({ initial, username }: { initial: ChartData | null; username: string }) {
  const [data, setData] = useState<ChartData | null>(initial);
  const [redoing, setRedoing] = useState(false);
  const [fresh, setFresh] = useState(false);

  async function save(body: SaveBody): Promise<string | null> {
    try {
      const res = await fetch("/api/me/birth-chart", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.data) return json?.error ?? "That didn't save. Try again in a moment.";
      setData(json.data);
      return null;
    } catch {
      return "That didn't save. Check your connection and try again.";
    }
  }

  /** Puts the chart card on the member's page or takes it off. The server edits the page itself. */
  async function setPage(body: PageBody): Promise<string | null> {
    try {
      const res = await fetch("/api/me/birth-chart/page", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.data) return json?.error ?? "That didn't work. Try again in a moment.";
      setData(json.data);
      return null;
    } catch {
      return "That didn't work. Check your connection and try again.";
    }
  }

  async function remove(): Promise<string | null> {
    try {
      const res = await fetch("/api/me/birth-chart", { method: "DELETE" });
      if (!res.ok) return "That didn't work. Try again in a moment.";
      setData(null);
      setRedoing(false);
      return null;
    } catch {
      return "That didn't work. Check your connection and try again.";
    }
  }

  if (!data || redoing) {
    return (
      <div className={styles.room}>
        <BirthForm
          redo={!!data}
          onCancel={data ? () => setRedoing(false) : undefined}
          onChart={async (chart) => {
            const error = await save({ chart });
            if (!error) { setFresh(true); setRedoing(false); }
            return error;
          }}
        />
      </div>
    );
  }

  return (
    <div className={styles.room}>
      <ChartView data={data} username={username} save={save} setPage={setPage} remove={remove} onRedo={() => setRedoing(true)} fresh={fresh} />
    </div>
  );
}
