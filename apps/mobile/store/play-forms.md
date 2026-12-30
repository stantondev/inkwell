# Google Play Console forms — answers for Inkwell

Play Console → the app → **Policy and programs → App content**. Each section ends with you pressing Save/Submit.

---

## Privacy policy
`https://inkwell.social/privacy`

## App access
**All or some functionality is restricted** → Add instructions:

- Name: `Review account`
- Username / email: the review address (`APP_REVIEW_EMAIL` on inkwell-api)
- Password: the review code (`APP_REVIEW_CODE`), from your clipboard when I give it to you
- Instructions:
  > Inkwell signs people in with an emailed link, which reviewers can't receive, so this account uses an access code instead. Open the app, tap Sign in, type the email address above and tap "Send magic link". The page then asks for an access code: enter the password above and tap Sign in. The account is an ordinary free member. Plus (the subscription) is offered under You → Settings → Billing.

## Ads
**No, my app does not contain ads.**

## Content rating (IARC questionnaire)
- Category: **Social / Communication** (an app where users interact)
- Violence, sexuality, language, drugs, gambling: **No** to every content question (Inkwell itself contains none; members write their own posts)
- Does the app let users interact or exchange content? **Yes** (public posts, comments, private messages)
- Does it share the user's location with others? **No**
- Does it allow purchases of digital goods? **Yes** (the Plus subscription)
- Is it a web browser or search engine? **No**

Expected rating: Teen / 12+ to 16+ depending on region, because users can talk to each other.

## Target audience and content
- Target age groups: **16–17** and **18 and over** (Inkwell's sign-up requires being 16 or older)
- Appeals to children? **No**

## News apps
**No**, Inkwell is not a news app.

## Government apps
**No**.

## Financial features
**My app doesn't provide any financial features.** (Plus is a subscription through Google Play Billing, not a financial service.)

## Health apps
**No health features.**

## Data safety
**Does the app collect or share any of the required user data types?** Yes.
**Is all collected data encrypted in transit?** Yes.
**Do you provide a way for users to request that their data is deleted?** Yes → `https://inkwell.social/delete-account`

**Shared with third parties:** none. (Email sending, translation and payments are done by service providers on Inkwell's behalf, which Google doesn't count as sharing. Public posts reaching Mastodon and other servers happen because the user publishes them.)

**Collected**: for each, mark *Collected*, *Not shared*, *Processing is not ephemeral*, *Data collection is required* unless noted, purposes as listed.

| Data type | Required? | Purposes |
|---|---|---|
| Personal info → **Name** (display name) | Optional | App functionality, Account management |
| Personal info → **Email address** | Required | App functionality, Account management, Developer communications |
| Personal info → **User IDs** (username) | Required | App functionality, Account management |
| Personal info → **Other info** (birth chart: planet positions that can be worked back to a birth date and time; added 2026-12-29) | Optional | App functionality |
| Financial info → **Purchase history** (Plus subscription) | Optional | App functionality |
| Photos and videos → **Photos** (pictures in posts, profile photo) | Optional | App functionality |
| Messages → **Other in-app messages** (letters, footnotes) | Optional | App functionality |
| App activity → **Other user-generated content** (entries, comments, profile) | Optional | App functionality |
| App activity → **App interactions** (which features are used, counted by Inkwell itself) | Required | Analytics |
| Device or other IDs → **Device or other IDs** (notification token) | Optional | App functionality (notifications) |

Not collected: location, contacts, calendar, health, financial account/card numbers (Google Play handles payment), audio, files, web browsing, crash logs, diagnostics.

## Account deletion
- In the app: **Yes** (You → Settings → Account → Delete Account)
- Web link: `https://inkwell.social/delete-account`

## Store settings
- App category: **Social**
- Contact email: `hello@inkwell.social`, website `https://inkwell.social`

## Also asked (2026-12-01, first submission)
- **Terms of Service:** `https://inkwell.social/terms`
- **App-level trader status:** Yes (Inkwell Social LLC, account-level trader details)
- **Child safety standards** (required for social apps): URL `https://inkwell.social/child-safety`; contact hello@inkwell.social; both terms ticked (in-app reporting via Report → "CSAM / Illegal content"; reports to NCMEC CyberTipline as US law requires). To do: register Inkwell as an electronic service provider with NCMEC (report.cybertip.org).
- **Advertising ID:** No (the app has no AD_ID permission).
- **Countries:** all. First production release: version 2 (0.1.1), sent for review 2026-12-01.
