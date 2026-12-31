/**
 * The lettering on the Card catalog: the drawer labels and the card standing
 * up out of the open one, in the writer's own name. The picture has them blank
 * (design/page-looks/scenes/catalog.js), because a name painted into it would
 * be somebody else's on every page but one.
 *
 * Seven columns of three, filed down each column as a library does. Phones
 * see the middle three columns; the rest fall outside the picture there.
 */

// A library's worth of drawers, in order.
const DRAWERS = [
  "A – Al", "Am – Az", "Ba – Be", "Bi – Bo", "Br – By", "Ca – Ce", "Ch – Cl", "Co – Cy", "Da – De", "Di – Dy",
  "E – El", "Em – Ez", "Fa – Fi", "Fl – Fy", "Ga – Gi", "Gl – Gy", "Ha – He", "Hi – Hy", "I – Iz", "Ja – Je",
  "Ji – Jy", "Ka – Ke", "Kh – Ky", "La – Le", "Li – Ly", "Ma – Mc", "Me – Mi", "Mo – My", "Na – Ne", "Ni – Ny",
  "O – Oz", "Pa – Pe", "Ph – Pl", "Po – Py", "Q – Re", "Rh – Ry", "Sa – Se", "Sh – So", "Sp – Sy", "Ta – Th",
  "Ti – Ty", "U – Ve", "Vi – Wa", "We – Wy", "X – Z",
];
/** Which one stands open: the middle row of the fifth column. */
const OPEN = 13;

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** How a library files a name: "Juniper Vale" under "Vale, Juniper". */
export function filedAs(name: string): string {
  const words = name.trim().split(/\s+/).filter((w) => /\p{L}/u.test(w));
  if (words.length < 2) return words[0] ?? name.trim();
  return `${words[words.length - 1]}, ${words.slice(0, -1).join(" ")}`;
}

/** The labels, column by column, with the drawer this name belongs in standing open. */
export function drawersAround(name: string, username: string): string[] {
  const letters = plain(filedAs(name)).replace(/[^a-z]/g, "") || plain(username).replace(/[^a-z]/g, "") || "a";
  const key = letters.slice(0, 2);
  let at = 0;
  DRAWERS.forEach((d, i) => {
    if (plain(d.split(" ")[0]) <= key) at = i;
  });
  return Array.from({ length: LABELS.length }, (_, i) => DRAWERS[(at - OPEN + i + DRAWERS.length) % DRAWERS.length]);
}

// Where each lies in the phone's picture (936 × 720), worked out from the scene's camera.
const LABELS = [
  "1.293 .006 .046 1.262 -370.3 118.3", "1.282 -.004 .045 1.242 -363.5 306.1", "1.271 -.013 .045 1.222 -356.8 490.9",
  "1.263 .006 .03 1.248 -84.1 119.7", "1.253 -.004 .029 1.228 -79.6 305.3", "1.243 -.013 .029 1.208 -75.3 488",
  "1.235 .006 .015 1.234 195.7 121", "1.225 -.004 .014 1.214 197.8 304.5", "1.215 -.013 .014 1.195 200 485.1",
  "1.207 .006 0 1.22 469.1 122.2", "1.198 -.004 0 1.2 469.1 303.7", "1.188 -.012 0 1.182 469.1 482.4",
  "1.181 .006 -.014 1.206 736.6 123.5", "1.347 -.005 -.02 1.368 793.4 313.5", "1.162 -.012 -.014 1.169 732.4 479.7",
  "1.155 .005 -.028 1.193 998.1 124.7", "1.146 -.003 -.027 1.175 994 302.2", "1.138 -.012 -.027 1.157 990 477",
  "1.13 .005 -.04 1.18 1254 125.9", "1.122 -.003 -.04 1.162 1248 301.5", "1.114 -.011 -.039 1.144 1242.1 474.4",
];
const CARD = "1.263 -.027 .04 1.28 765 254.5";

export function DrawerLabels({ name, username }: { name: string; username: string }) {
  const filed = filedAs(name);
  const shown = filed.length > 34 ? `${filed.slice(0, 33)}…` : filed;
  const size = Math.min(15.6, 146 / (0.6 * shown.length));
  return (
    <svg className="lk-lettering" viewBox="0 0 936 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g fill="#2f2418" fontWeight="700" fontFamily="var(--lkf-courier), 'Courier New', monospace">
        {drawersAround(name, username).map((label, i) => (
          <text key={i} transform={`matrix(${LABELS[i]})`} y="5" textAnchor="middle" fontSize="15.9">{label}</text>
        ))}
        <text transform={`matrix(${CARD})`} x="-60" y="-33" fontSize={size}>{shown}</text>
      </g>
    </svg>
  );
}
