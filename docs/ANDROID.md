# The Android app, Man Ki Geeta

Version: 0.1 | Status: Draft, not on Google Play | Date: 2026-12-31

The app in `android/` opens the live site full screen in the phone's own browser. The helplines are inside the app itself. The Google Play text and answers are in [PLAY_STORE](PLAY_STORE.md), and why it is built this way is ADR-041 in the [decision log](ADR_LOG.md).

## What the owner does, step by step

Steps 1 to 4 can be done in any order. Nothing here is a legal or safety review.

1. **Open a Play Console account** at `play.google.com/console`. Google charges [US$25 once, asks for age 18 or over, and may ask for an identity document in your legal name](https://support.google.com/googleplay/android-developer/answer/6112435). A personal account must also be [confirmed on a real Android phone](https://support.google.com/googleplay/android-developer/answer/6112435) with the Play Console app. For a personal account, [your legal name, your country and a contact email address are shown to everyone](https://support.google.com/googleplay/android-developer/answer/13628312). If you later earn money in the app, your full address is shown too.
2. **Agree on the app id**, `io.github.imjarvissingh.mankigeeta`. It can never change after the first upload. It is the first line of facts in `android/gradle.properties`.
3. **Make your upload key** on your own computer, with Java installed. Choose a strong password when it asks, and keep the file and the password in your password manager:

   ```
   keytool -genkeypair -storetype PKCS12 -keystore man-ki-geeta-upload.p12 -alias upload -keyalg RSA -keysize 4096 -validity 10000
   ```

   Never send the file or the password to anyone, and never put them in this repository. If you lose them, [Play Console can reset an upload key](https://support.google.com/googleplay/android-developer/answer/9842756).
4. **Put the site's part live.** Google checks the privacy page at `/privacy` and the "Report this answer" button, so this pull request has to be merged and deployed before the review.
5. **Sign the bundle.** Download `man-ki-geeta-unsigned.aab` from the workflow's run (`android-builds`), then in the folder that has both files:

   ```
   jarsigner -keystore man-ki-geeta-upload.p12 -digestalg SHA-256 -sigalg SHA256withRSA -signedjar man-ki-geeta-signed.aab man-ki-geeta-unsigned.aab upload
   ```

   GitHub can do this instead, see [Let GitHub sign](#let-github-sign).
6. **Create the app** in Play Console: name Man Ki Geeta, type App, free. The declarations and terms on that page are yours to accept. Then fill in the forms with the help of [PLAY_STORE](PLAY_STORE.md).
7. **Upload `man-ki-geeta-signed.aab`** to Internal testing first. Google now makes the key that phones will see.
8. **Copy the SHA-256 fingerprint** of the app signing key. In Play Console it is on the [Play app signing page](https://support.google.com/googleplay/android-developer/answer/9842756), under "App signing key". It is not a secret. The site has to name it before the app fills the screen, see [The link to the site](#the-link-to-the-site).
9. **Test with people.** A personal account made after 13 November 2023 needs [a closed test with at least 12 people who stay in it for 14 days in a row](https://support.google.com/googleplay/android-developer/answer/14151465). Internal testing does not count for that.
10. **Ask for production access.** Google says its review usually takes seven days or less.

## Let GitHub sign

This works once the workflow is on `main`. In the repository's Settings, under Environments, make one called `play-release` and allow only the branch `main`. Give it two secrets:

| Secret | What goes in |
|---|---|
| `ANDROID_UPLOAD_KEY_BASE64` | The key file as text: `base64 -i man-ki-geeta-upload.p12` |
| `ANDROID_UPLOAD_KEY_PASSWORD` | The password you chose |

Then Actions, android, Run workflow. The result is called `android-signed`. The signing job runs no code from this repository and no library, so nothing else can read the key. Without the secrets it says that nothing was signed.

## The files a build makes

| File | What it is for |
|---|---|
| `man-ki-geeta-test.apk` | Installing on a phone to try it. It is called "Man Ki Geeta" too, but has its own id ending in `.test`, so it can sit beside the real app. Every build has a new throwaway key, so remove the old one first |
| `man-ki-geeta-unsigned.aab` | The bundle for Google Play, waiting for the owner's key. Play refuses it as it is |
| `man-ki-geeta-unsigned.apk` | The same app as an APK, waiting for the owner's key. Phones refuse it as it is |

Android will ask developers of all apps, also outside Google Play, to be [verified](https://developer.android.com/developer-verification). It began in four countries in September 2026, and Google says the rest of the world follows from 2027. An app from Play Console is covered by that account.

## The link to the site

The browser shows the site's address on top of the app until the site itself names the app in `/.well-known/assetlinks.json`. The file is empty now, because no key exists yet. When the fingerprint is known:

```
npx tsx scripts/android-link.ts <SHA-256 fingerprint>
```

Then merge and deploy, and open `/.well-known/assetlinks.json` on the live site to see that it is served as JSON. If the signed APK is also handed out directly, give the upload key's fingerprint as well. If Play Console lists several fingerprints for the app signing key, give all of them. Never add the test APK's.

## What the app does

- It opens the site in the browser that the person has, normally Chrome (a Trusted Web Activity). The human check, the cookie and the site's own offline copy work exactly as they do there. A change on the site reaches the app without a new upload.
- Without a browser that can do this, the site opens in a browser tab.
- On a phone where Chrome was never opened, Chrome shows its own welcome screen once, before the site.
- The first opening without internet shows the helplines, which are inside the app. So does a long press on the app's icon.
- A tap on a number opens the phone's own dialler. The person makes the call.
- It asks for two permissions: internet, and seeing whether there is a connection.
- Its data is not copied into Android's backup.

A new upload is needed only when something in `android/` changes, or once a year when Google raises the Android version that apps must be built for. New apps have to [target Android 16 (API 36)](https://support.google.com/googleplay/android-developer/answer/11926878), and this one does. Raise `geeta.versionCode` before every upload.

## Reports about answers

Google Play asks every app whose AI writes answers for [a way to report one inside the app](https://support.google.com/googleplay/android-developer/answer/13985936), and expects the developer to act on them. "Report this answer" sends a fixed choice, never the question or the answer. So a report says that something was wrong and how often, but not what. Look at them at least once a week:

```
npx wrangler@4 d1 execute geeta-ai-ops --remote --command "SELECT day_utc, reason, lang, COUNT(*) AS n FROM anonymous_feedback WHERE reason IN ('tone','wrong_verse','other') GROUP BY 1, 2, 3 ORDER BY 1 DESC LIMIT 50"
```

`tone` is "hurtful or unsafe", `wrong_verse` is "wrong about the Gita", and `other` is "something else".

## Checks

`.github/workflows/android.yml` runs when `android/` changes. It builds, checks the id, permissions and signatures (`android/check-build.sh`), and tries the test APK on an Android 16 emulator (`android/emulator_test.py`). The pictures it takes are kept as `android-screens`. It opens the live site but never asks a question. A real answer behind the human check still has to be tried by hand on a phone, and so have older Android versions and other browsers.
