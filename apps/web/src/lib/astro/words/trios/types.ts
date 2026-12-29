/**
 * A name and one line for every Sun, Moon and rising sign together: 1,728 in
 * all, one file per Sun sign so the page loads only the one it needs.
 */
export type Sign =
  | "aries" | "taurus" | "gemini" | "cancer" | "leo" | "virgo"
  | "libra" | "scorpio" | "sagittarius" | "capricorn" | "aquarius" | "pisces";

export interface Named {
  /** "The Stage Manager" */
  name: string;
  /** One sentence on what the signs do together. */
  line: string;
}

/** Keyed by Moon sign. `duo` is for charts made without a birth time (no rising sign). */
export type TrioFile = Record<Sign, { duo: Named; rising: Record<Sign, Named> }>;
