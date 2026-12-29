/**
 * The birth chart card on a profile: the signs a writer chose to show. Signs
 * and numbers only, as the API sends them. No hooks, so it draws on the server
 * and in pages without scripts.
 */
import { Glyph, type GlyphName } from "./glyph";

export interface BirthChartCard {
  visibility: "only_me" | "pen_pals" | "everyone";
  sun?: string[];
  moon?: string[];
  rising?: string[];
  element?: string;
  life_path?: number;
  planets?: { planet: string; sign: string }[];
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const WHO: Record<BirthChartCard["visibility"], string> = {
  only_me: "Only you can see this",
  pen_pals: "Your pen pals can see this",
  everyone: "Anyone who visits your page can see this",
};
const ELEMENT_LINE: Record<string, string> = {
  fire: "Mostly fire", earth: "Mostly earth", air: "Mostly air", water: "Mostly water",
};

function Big({ glyph, label, signs }: { glyph?: GlyphName; label: string; signs: string[] }) {
  return (
    <div className="chart-card-big">
      <span className="chart-card-label">
        {glyph && <Glyph name={glyph} size={14} />} {label}
      </span>
      <span className="chart-card-sign">
        {signs.map((sign, i) => (
          <span key={sign}>
            {i > 0 && <span className="chart-card-or"> or </span>}
            <Glyph name={sign as GlyphName} size={20} /> {cap(sign)}
          </span>
        ))}
      </span>
    </div>
  );
}

export function ChartCard({ card, own = false, title = "Birth chart" }: { card: BirthChartCard; own?: boolean; title?: string }) {
  const empty = !card.sun && !card.moon && !card.rising && !card.element && card.life_path == null && !card.planets;
  return (
    <section className="chart-card" aria-label={title}>
      <h3 className="chart-card-title">{title}</h3>
      {empty ? (
        <p className="chart-card-note">Nothing chosen to show yet.</p>
      ) : (
        <>
          <div className="chart-card-three">
            {card.sun && <Big glyph="sun" label="Sun" signs={card.sun} />}
            {card.moon && <Big glyph="moon" label="Moon" signs={card.moon} />}
            {card.rising && <Big label="Rising" signs={card.rising} />}
          </div>
          {card.planets && (
            <ul className="chart-card-planets">
              {card.planets.map((p) => (
                <li key={p.planet} title={`${cap(p.planet)} in ${cap(p.sign)}`}>
                  <Glyph name={p.planet as GlyphName} size={15} />
                  <Glyph name={p.sign as GlyphName} size={15} />
                  <span className="chart-card-sr">{cap(p.planet)} in {cap(p.sign)}</span>
                </li>
              ))}
            </ul>
          )}
          {(card.element || card.life_path != null) && (
            <p className="chart-card-foot">
              {[card.element && ELEMENT_LINE[card.element], card.life_path != null && `Life Path ${card.life_path}`]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
        </>
      )}
      {own && <p className="chart-card-note">{WHO[card.visibility]}</p>}
    </section>
  );
}
