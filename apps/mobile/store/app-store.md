# Inkwell on the App Store — setup, listing and review answers

The iPhone app is the same app as Android (apps/mobile, Expo): native tabs
around inkwell.social. Everything below is what App Store Connect and the
Apple Developer account ask for, in the order you'll meet it.

---

## 1. After Apple approves the enrollment (Apple Developer account)

developer.apple.com/account

1. **Membership details → Team ID** (10 letters/numbers). Tell Claude: it goes in
   `apps/web/src/app/.well-known/apple-app-site-association/route.ts` (or
   `APPLE_TEAM_ID` on inkwell-web), so inkwell.social links and emailed sign-in
   links open the app.
2. **Certificates, Identifiers & Profiles → Identifiers → +** → App IDs → App:
   - Description: `Inkwell`
   - Bundle ID (explicit): `social.inkwell.app`
   - Capabilities: tick **Associated Domains** and **Push Notifications**
     (In-App Purchase is on by default).
3. **Keys → +** → name `Inkwell push`, tick **Apple Push Notifications service
   (APNs)** → Configure → environment **Sandbox & Production** → Continue →
   Register → **Download** (a `.p8` file; Apple lets you download it once).
   Keep it in `~/.inkwell-android/` next to the Android key (rename that folder
   later if you like). Note the **Key ID**. Then on inkwell-api (Claude can run
   this with you; the key itself comes from the file, never typed into chat):
   ```
   fly secrets set APNS_KEY_ID=… APNS_TEAM_ID=… APNS_PRIVATE_KEY="$(cat ~/.inkwell-android/AuthKey_….p8)" -a inkwell-api
   ```

Xcode signs the app with your account automatically (Xcode → Settings →
Accounts → add your Apple Account); no certificates to make by hand.

## 2. App Store Connect (appstoreconnect.apple.com)

### Agreements, tax and banking (yours to do)
- **Business → Agreements**: accept the **Paid Applications** agreement, add the
  bank account and tax forms (W-9 for the LLC). Plus can't be sold until this
  is active.
- **App Store Small Business Program**: enroll at
  developer.apple.com/app-store/small-business-program (15% instead of 30%).

### New app (Apps → + → New App)
- Platform: iOS
- Name: `Inkwell — Social Journal`
- Primary language: English (U.S.)
- Bundle ID: `social.inkwell.app`
- SKU: `inkwell-ios`
- User access: Full access

### Plus (Monetization → Subscriptions)
Subscription group: **Inkwell Plus** (display name "Inkwell Plus").
Four auto-renewable subscriptions. Product IDs must be exactly these (the app
and the server look for them):

| Reference name | Product ID | Duration | US price | Group level |
|---|---|---|---|---|
| Plus Supporter Yearly | `social.inkwell.plus.supporter_yearly` | 1 year | $100.00 | 1 |
| Plus Supporter Monthly | `social.inkwell.plus.supporter_monthly` | 1 month | $10.00 | 1 |
| Plus Member Yearly | `social.inkwell.plus.member_yearly` | 1 year | $50.00 | 2 |
| Plus Member Monthly | `social.inkwell.plus.member_monthly` | 1 month | $5.00 | 2 |

For each: Availability all countries; price as above (other countries
auto-converted); **Localization (English U.S.)**:
- Display name: `Plus · Member` / `Plus · Supporter`
- Description (45 max): `Plus for your journal, and Inkwell's bills.` (member),
  `Plus, and someone else's share of the bills.` (supporter)
- Review screenshot: the Plus panel in the app, `store/review/plus-purchase.png` (1206×2622, taken in the simulator with a fresh free account; on all four subscriptions since 2026-12-10).
- Review notes: `Same Plus as the website. Two levels with the same features; Supporter pays more to cover another member.`

Group localization: display name `Inkwell Plus`.

Grace period: **App Information → Billing Grace Period → On, 16 days** (the
server keeps Plus during it).

### App Store Server Notifications
**App Information → App Store Server Notifications**: Version 2, both
Production and Sandbox URL:
`https://api.inkwell.social/api/billing/app-store/notifications`

### In-App Purchase key (optional, adds a daily re-check)
**Users and Access → Integrations → In-App Purchase → +** → name `Inkwell
server` → download the `.p8`, note Key ID and the Issuer ID above the list:
```
fly secrets set APP_STORE_ISSUER_ID=… APP_STORE_KEY_ID=… APP_STORE_PRIVATE_KEY="$(cat ~/.inkwell-android/SubscriptionKey_….p8)" -a inkwell-api
```

---

## 3. Listing (App Store tab → iOS App → version 1.0)

**Name (30):** Inkwell — Social Journal

**Subtitle (30):** Journal, letters and pen pals

**Promotional text (170, can change any time):**
A quiet place to write. Keep a journal, write to pen pals, and follow writers you like, newest first. No algorithm and no ads, ever.

**Description (4000):**

Inkwell is a place to keep a journal and share it with the people you choose.

Write entries as long or as short as you like, with photos, music and your mood. Your Feed shows the people you follow, newest first, like letters arriving. No algorithm decides what you see, and there are no ads, ever.

WRITE
• A real writing page: headings, quotes, checklists, photos and photo galleries
• Drafts that keep until you delete them, and posts you can schedule
• Quick "stickies" for a passing thought
• Who reads each entry is your choice: everyone, your pen pals, a list of people, or only you

CONNECT
• Follow writers and become pen pals
• Send private letters, with a stamp on the envelope
• Leave footnotes on entries, ink the ones you love, and send stamps to writers
• Sign each other's guestbooks
• Join circles: small communities that write together around prompts

MAKE IT YOURS
• Arrange your page like a scrapbook: widgets, photos, notes and stickers
• Themes, colours and fonts for your journal
• Classic view, for the way journals looked in 2004

OPEN, NOT LOCKED IN
• Inkwell is part of the fediverse: people on other servers can follow your journal and reply
• Sign in with your email, or with an account you already have on Mastodon or Bluesky
• Download everything you've written whenever you like, or delete your account in a minute

MEMBERS KEEP THE LIGHTS ON
Inkwell has no investors and no ads. Members pay the monthly bills, and members get Plus: your own domain, reader stats, more ways to make your page look like you, a bigger newsletter and more photo storage. Everything else is free.

Plus is an auto-renewing subscription, yearly or monthly, paid through your Apple Account. It renews unless you turn it off at least 24 hours before the period ends; manage it in Settings → your name → Subscriptions.

Terms: https://inkwell.social/terms
Privacy: https://inkwell.social/privacy

Questions? hello@inkwell.social

**Keywords (100, commas, no spaces):**
journal,diary,blog,writing,journaling,letters,pen pals,notebook,fediverse,community,writers

**Support URL:** https://inkwell.social/help
**Marketing URL:** https://inkwell.social
**Privacy Policy URL:** https://inkwell.social/privacy
**Terms (EULA):** App Information → License Agreement → Custom: paste the link
`https://inkwell.social/terms` text, or leave Apple's standard EULA (the
in-app Plus panel links our Terms either way).
**Copyright:** 2026 Inkwell Social LLC
**Category:** Social Networking (secondary: Lifestyle)

**Screenshots:** iPhone 6.9" (1320×2868), 3 to 10. Five are in
`apps/mobile/store/screenshots-ios/` (taken 2026-12-09 in the iPhone 18 Pro Max
simulator, signed in as @stanton, status bar set to 9:41): journal, an entry,
the editor, You, Readers. Only Stanton's own writing appears (his choice). Upload
them in order. Taken with holiday decorations turned off, so they don't date.
App Store Connect's iPhone slot only took the 6.3" size (1206×2622), so the
uploaded copies are in `apps/mobile/store/screenshots-ios-6.3/`
(`sips -z 2622 1206`).

## 4. Age rating (App Information → Age Ratings)
- Every content question (violence, sexual content, profanity, drugs,
  gambling, horror, medical): **None** (Inkwell itself has none; members write
  their own posts, moderated under the Community Guidelines).
- **User-generated content: Yes.** **Messaging and chat: Yes.**
- Advertising: No. Parental controls: No. Age assurance: No.
- Unrestricted web access: **No** (the app shows inkwell.social only; other
  links open in Safari's own sheet).
Expected: 16+ (sign-up requires 16 or older; pick 16+ if offered a choice).

## 5. App Privacy (App Privacy → Data Types)
Tracking: **No**, the app doesn't track people across other companies' apps.

All "Linked to the user", none used for tracking:

| Apple data type | Purpose |
|---|---|
| Contact Info → Name (display name, optional) | App Functionality |
| Contact Info → Email Address | App Functionality, Developer's Communications |
| User Content → Photos or Videos | App Functionality |
| User Content → Emails or Text Messages (letters) | App Functionality |
| User Content → Other User Content (entries, footnotes, profile) | App Functionality |
| Identifiers → User ID | App Functionality |
| Identifiers → Device ID (notification token) | App Functionality |
| Purchases → Purchase History | App Functionality |
| Usage Data → Product Interaction (which features get used) | Analytics |

Not collected: location, contacts, health, financial info, browsing history,
search history, diagnostics, sensitive info.

## 6. App Review Information
- Sign-in required: **Yes**
- User name: the review address (`APP_REVIEW_EMAIL` on inkwell-api)
- Password: the review code (`APP_REVIEW_CODE`, in `~/.inkwell-android/app-review.txt`)
- Contact: Stanton Melvin, hello@inkwell.social
- Notes:

> Inkwell is a social journaling app: members write journal entries, follow each other, and send private letters.
>
> SIGNING IN: Inkwell normally signs people in with an emailed link, which you can't receive, so the review account uses an access code instead. Tap Sign in, enter the user name above and tap "Send magic link"; the page then asks for an access code: enter the password above. The account is an ordinary free member.
>
> SIGN-IN OPTIONS (4.8): besides email, people can sign in with an account they already have on Mastodon or Bluesky (open social networks). Email sign-in is always offered alongside them; it asks only for an email address (any address works, including Hide My Email), and Inkwell has no advertising or tracking.
>
> SUBSCRIPTION: Plus is sold through In-App Purchase: You → Settings → Billing (also offered during setup). Plus bought on our website before still counts in the app; the app shows it as managed on the website, with no link to buy there.
>
> USER-GENERATED CONTENT (1.2): members agree to our Terms and Community Guidelines (zero tolerance for objectionable content or abusive users) when they sign up. Every entry can be reported (its flag → Report), and so can every member (their profile ⋯ → Report), which covers what they write in footnotes and letters; reports alert us immediately and illegal content is hidden at once. Members can block other members and whole servers (profile ⋯ → Block, a letter's ⋯ → Block; Settings → Blocked). Spam accounts are detected and suspended automatically. Contact: hello@inkwell.social.
>
> NATIVE FEATURES (4.2): native tab bar and navigation, push notifications (letters, comments, pen pal requests), the app icon badge, haptics, In-App Purchase, and inkwell.social links opening in the app.
>
> ACCOUNT DELETION: You → Settings → Account → Delete Account.

## 7. Release

**How the first upload went (2026-12-10):** the App Store version is 0.1.2,
the same as Android's `version`. `expo prebuild` needs `LANG=en_US.UTF-8`
(pod install fails otherwise). Xcode must be signed into the Apple Account, and
the team needs at least one registered iPhone (Stanton's, added by UDID under
Certificates, Identifiers & Profiles → Devices) or automatic signing refuses.
Then from `apps/mobile/ios`:
```
xcodebuild -workspace Inkwell.xcworkspace -scheme Inkwell -configuration Release -destination 'generic/platform=iOS' -archivePath build/Inkwell.xcarchive -allowProvisioningUpdates archive
xcodebuild -exportArchive -archivePath build/Inkwell.xcarchive -exportOptionsPlist ExportOptions.plist -exportPath build/export -allowProvisioningUpdates
```
with ExportOptions `method` app-store-connect, `destination` upload, `teamID`
R6BA4R3BD6, `signingStyle` automatic.
Version 1.0 = the app's `version` in `apps/mobile/app.config.ts` (bump
`ios.buildNumber` for every upload). Build: Xcode → Product → Archive →
Distribute App → App Store Connect. Test with TestFlight on your iPhone
(including a sandbox purchase of Plus) before **Add for Review**.

**Known bug, not yet fixed (found 2026-12-10):** after signing out *inside the app*, opening an emailed sign-in link in the app uses the link up but leaves you on the sign-in page. A fresh install signs in fine from the link, and the code box always works. Likely cause: `sharedCookiesEnabled` in `InkwellWebView.tsx` copies the old, signed-out session cookie back into a newly opened page. Fix and check in the simulator (sign out, then sign in with a link) before the next build.
