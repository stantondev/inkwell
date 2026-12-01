/**
 * GET /.well-known/assetlinks.json — Digital Asset Links
 *
 * Tells Android that the Inkwell app (apps/mobile, package social.inkwell.app)
 * may open inkwell.social links itself, so a sign-in link tapped in an email
 * opens the app (where it was asked for) instead of Chrome.
 *
 * Only list keys Inkwell controls. Never React Native's debug key: it's
 * public, and anyone could sign an app with it and receive sign-in links.
 * Play's app signing keys are from Play Console → the app → Protected with
 * Play → App signing (…/app/<id>/keymanagement).
 *
 * Only on inkwell.social: a self-hosted server's links aren't this app's.
 */
import { NextResponse } from "next/server";
import { getSite } from "@/lib/site";

const FINGERPRINTS = [
  // Upload key, created 2026-11-25 (~/.inkwell-android/inkwell-upload.jks on Stanton's Mac).
  "15:CE:91:E3:BE:73:0F:BE:2C:A2:5D:61:4D:4D:86:CD:ED:CF:39:89:C4:B9:9C:E5:F2:27:57:80:1D:45:4F:BE",
  // Google Play app signing key used for Android versions before 17 (APK
  // Signature Scheme v3.0). Nearly every phone today: the S20 verified with this.
  // Play Console lists it under "Previous app signing keys".
  "54:B9:07:15:C3:FF:85:07:4E:C8:3C:21:79:69:E5:A1:32:FF:8B:6C:C2:FD:9F:A7:0B:92:81:2A:2E:5A:36:8C",
  // Google Play app signing key (classical, v3.2 hybrid, Android 17+).
  "15:50:B6:16:98:B9:42:C9:83:47:72:A0:9C:E6:CF:68:1C:E9:67:8D:7E:59:80:7E:A4:85:B9:B4:5A:5D:CD:D8",
  // Google Play app signing key (post-quantum, beta), in case Play signs with it.
  "D5:C1:87:0A:BF:AD:97:5C:9C:55:45:AB:D4:20:DF:AE:C3:03:36:CE:E2:09:3A:E1:CD:9A:48:53:D8:B4:F3:93",
];

export const dynamic = "force-dynamic";

export async function GET() {
  const statements = getSite().selfHosted
    ? []
    : [
        {
          relation: ["delegate_permission/common.handle_all_urls"],
          target: {
            namespace: "android_app",
            package_name: "social.inkwell.app",
            sha256_cert_fingerprints: FINGERPRINTS,
          },
        },
      ];
  return NextResponse.json(statements, {
    headers: { "Cache-Control": "public, max-age=3600" },
  });
}
