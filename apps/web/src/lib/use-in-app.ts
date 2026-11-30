"use client";

import { useSyncExternalStore } from "react";
import { inApp } from "./native-app";

/**
 * Inside the Inkwell app? False during server rendering and hydration, then
 * the real answer, so there's no hydration mismatch. (Kept out of
 * native-app.ts, which the server layout also imports.)
 */
export function useInApp(): boolean {
  return useSyncExternalStore(noopSubscribe, inApp, () => false);
}

const noopSubscribe = () => () => {};
