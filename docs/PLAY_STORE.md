# Google Play listing and answers

Version: 0.1 | Status: Draft for the owner. Not reviewed by a lawyer, a Gita scholar or a safety expert | Date: 2026-12-31

Drafts for the forms in Play Console. The answers come from what the code does on this date. Submitting them is a statement by the owner, so read each one first and change what no longer holds.

## Store text

**App name** (30 characters at most): Man Ki Geeta

**Short description** (80 at most): Tell it what is on your mind. Read what the Gita says. Hindi, Hinglish, English.

**Full description:**

```
Man Ki Geeta is a quiet place to ask what is on your mind and read what the Bhagavad Gita says about it.

Write in Hindi, Hinglish or English. You get verses from the Gita and a short explanation written by an AI.

WHAT YOU CAN DO
• Ask in your own words
• Read all 18 chapters: Sanskrit and English, with Hindi meanings for most verses
• Read a verse for today
• Save verses, listen to them, and make a card to share
• Choose larger letters, a light or dark look, and less movement
• Read again without internet what you have opened before

NO SIGN-IN, NO ADS
You do not need an account. Your chat is not stored on our servers.

WHAT YOU SHOULD KNOW
• The answers are written by an AI and can be wrong. The app is not Lord Krishna, a guru, a doctor or an emergency service.
• The verses come from a published book (Annie Besant, 1922), never from the AI. The Hindi meanings are from readgita.com (CC BY 4.0). No Gita scholar has checked this app.
• This app is not a medical device and does not diagnose, treat, cure, or prevent any medical condition. For your health, please ask a doctor.
• If something you write sounds like danger, the app shows helpline numbers in India. Nobody reads the chats, so please call if you need help now.
• You can report an answer inside the app.
```

Hindi listing, to be read by a fluent speaker before use:

- Name: मन की गीता
- Short description: मन में जो है, कहिए। पढ़िए कि गीता क्या कहती है। हिन्दी, Hinglish, English।

## Data safety

Google counts data as collected when it [leaves the phone](https://support.google.com/googleplay/android-developer/answer/10787469), even if nobody keeps it. A site that the app itself opens counts too.

| Question | Answer | Why |
|---|---|---|
| Does the app collect or share user data? | Collects, yes. Shares, no | Cloudflare handles it for the app, as a service provider |
| Is it encrypted on the way? | Yes | Everything goes over HTTPS |
| Can people ask for their data to be deleted? | No | Nothing is tied to a person, so nobody's records could be found |
| Accounts | None | No sign-in exists |

| Data type | Where it is | Kept? | Required? | Purpose |
|---|---|---|---|---|
| Messages, other in-app messages | The question and up to six earlier turns | No. Mark "processed ephemerally" | Optional: reading needs no question | App functionality |
| Device or other IDs | A random visit number, and a day's code made from the internet address | Yes, up to 24 hours | Required | Fraud prevention, security |
| App activity, app interactions | "Did this help?", reports and daily totals | Yes, 180 and 365 days, tied to nobody | Optional | App functionality, analytics |

Two points that are not clear-cut:

- **Health information.** The app never asks for it and tells people not to write it, but someone may. That text falls under messages above.
- **Turnstile**, Cloudflare's human check, looks at browser signals. Cloudflare also uses such signals to tell people from programs in general. If you or a lawyer read that as sharing, answer "shares: device or other IDs, for fraud prevention".

## Privacy policy

`https://geeta-ai.voidjarvis.workers.dev/privacy`, once this is deployed. Google wants it [public, not a PDF, with a way to contact you, and reachable inside the app](https://support.google.com/googleplay/android-developer/answer/10144311).

## Content rating

You fill in the rating questionnaire yourself, and it gives the rating. Facts for it:

- Category: a reference or lifestyle app, not a game and not a social app. People cannot see or contact each other.
- No violence, sex, gambling, purchases, ads or location sharing.
- Swearing: none by the app.
- It has a chat with an AI, whose answers are not known beforehand. Say so where the form asks.
- Suicide, self-harm, abuse and drugs come up only as a reason to show helplines. The app describes no methods. The Gita itself is set on a battlefield and speaks of war and death.

## Other forms

| Form | Draft answer |
|---|---|
| Ads | No ads |
| App access | All of it is open, without a sign-in |
| Target age | 18 and over is the careful choice. Who may use the app is still open (OD-01), and under Indian law a child is anyone under 18 |
| News, government, financial features | None |
| Health apps | Every app has to answer. Your choice, see below |
| Category | Books and reference, or Lifestyle |

**Health.** [Google's form](https://support.google.com/googleplay/android-developer/answer/14738291) lists "stress management, relaxation" and "mental and behavioural health". The app gives no treatment, tracks nothing and promises no relief. But people bring it low moods, and it shows helplines. "No health features" fits what it is made for. If Google sees it otherwise, "stress management, relaxation, mental acuity" is the nearest one. The description above already carries the sentence that Google asks of health apps.

## Pictures

Sizes are from [Google's page](https://support.google.com/googleplay/android-developer/answer/9866151). Each needs a short description for people who cannot see it. Nothing here may show an AI picture of Krishna, or cut him off.

| Picture | Size | State |
|---|---|---|
| Icon | 512 x 512, 32-bit PNG | Ready: `docs/play-store/icon-512.png`, from the 1680 painting |
| Feature graphic | 1024 x 500, JPEG or PNG without transparency | Ready: `docs/play-store/feature-1024x500.png`, the site's own lotus and no figure |
| Phone screenshots | 4 to 8, portrait, 1080 x 1920 | To take from the finished look, once it is live |
| 7 and 10 inch tablet screenshots | 4 each, 1080 to 7680 on a side | Only if you want the tablet listing |

Good subjects for the screenshots: the ask screen, an answer with its verse and the AI label, a chapter, today's verse, the settings with large letters. Take the answer from a question of your own that holds nothing private.

`scripts/build-play-graphic.py` draws the banner. Google asks that neither picture carries a word like "best" or "new", a ranking, or a store badge.
