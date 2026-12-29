/**
 * The birthplace list (GeoNames, CC BY 4.0), searched in the browser. The file
 * is the same for everyone, so fetching it tells Inkwell nothing about where
 * anyone was born.
 */
export interface Place {
  name: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
  timeZone: string;
}

export interface PlaceIndex {
  zones: string[];
  /** One line per place, biggest first, with a lowercase accent-free copy for matching. */
  lines: string[];
  keys: string[];
}

export const PLACES_URL = "/astro/places.txt";

export function fold(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export function parsePlaces(text: string): PlaceIndex {
  const all = text.split("\n");
  const zones = all[0].split("|");
  const lines = all.slice(1).filter(Boolean);
  const keys = lines.map((line) => {
    const p = line.split("|");
    return fold(`${p[0]}, ${p[1]}`);
  });
  return { zones, lines, keys };
}

function toPlace(index: PlaceIndex, i: number): Place {
  const p = index.lines[i].split("|");
  return {
    name: p[0],
    region: p[1],
    country: p[2],
    latitude: Number(p[3]),
    longitude: Number(p[4]),
    timeZone: index.zones[Number(p[5])],
  };
}

/** Places whose name starts with the query (then ones that contain it), biggest first. */
export function searchPlaces(index: PlaceIndex, query: string, limit = 8): Place[] {
  const q = fold(query);
  if (q.length < 2) return [];
  const starts: number[] = [];
  const contains: number[] = [];
  for (let i = 0; i < index.keys.length && starts.length < limit; i++) {
    const at = index.keys[i].indexOf(q);
    if (at === 0) starts.push(i);
    else if (at > 0 && contains.length < limit) contains.push(i);
  }
  return [...starts, ...contains].slice(0, limit).map((i) => toPlace(index, i));
}

export function placeLabel(place: Place): string {
  let country = place.country;
  try {
    country = new Intl.DisplayNames(["en"], { type: "region" }).of(place.country) ?? place.country;
  } catch {
    /* keep the code */
  }
  return [place.name, place.region, country].filter(Boolean).join(", ");
}
