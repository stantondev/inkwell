"use client";

import type { ReactNode } from "react";
import { useInApp } from "@/lib/use-in-app";

/**
 * Website-only content inside a page the app also shows: ways to pay that
 * aren't the store's (Founding, gifts, website prices). The App Store and
 * Google Play allow digital purchases in an app only through their own
 * billing, and Apple doesn't allow pointing at other ways to pay.
 * `inApp` is shown in the app instead.
 */
export function NotInApp({ children, inApp = null }: { children: ReactNode; inApp?: ReactNode }) {
  return <>{useInApp() ? inApp : children}</>;
}
