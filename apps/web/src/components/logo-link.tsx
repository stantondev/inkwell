import Link from "next/link";
import { SiteLogo } from "./seasonal/site-logo";

/**
 * The Inkwell logo, linking home. The one logo for every page that shows it
 * (top bar, sign in, sign up, invitations): never redraw it by hand.
 */
export function LogoLink() {
  return (
    <Link href="/" className="inline-flex items-center group" aria-label="Inkwell home">
      <SiteLogo className="h-10 w-auto transition-transform group-hover:-rotate-1" />
    </Link>
  );
}
