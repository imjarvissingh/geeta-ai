#!/usr/bin/env bash
# Checks the built files and copies them to one folder with names that say what they are. Usage: check-build.sh <folder>
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
out=$1
built="$here/app/build/outputs"
fact() { sed -n "s/^geeta\.$1=//p" "$here/gradle.properties"; }
tools=$(ls -d "$ANDROID_HOME"/build-tools/36.* | sort -V | tail -1)

mkdir -p "$out"
cp "$built/apk/debug/app-debug.apk" "$out/man-ki-geeta-test.apk"
cp "$built/apk/release/app-release-unsigned.apk" "$out/man-ki-geeta-unsigned.apk"
cp "$built/bundle/release/app-release.aab" "$out/man-ki-geeta-unsigned.aab"

say() { echo "$*" | tee -a "${GITHUB_STEP_SUMMARY:-/dev/null}"; }
want() { # what, expected, found
  if [ "$2" = "$3" ]; then say "- ok: $1: $3"; else say "- WRONG: $1: expected '$2', found '$3'"; bad=1; fi
}
bad=0
facts=$("$tools/aapt2" dump badging "$out/man-ki-geeta-unsigned.apk")
want "app id" "$(fact appId)" "$(sed -n "s/^package: name='\([^']*\)'.*/\1/p" <<< "$facts")"
want "version code" "$(fact versionCode)" "$(sed -n "s/^package:.*versionCode='\([^']*\)'.*/\1/p" <<< "$facts")"
want "target Android version" "36" "$(sed -n "s/^targetSdkVersion:'\(.*\)'/\1/p" <<< "$facts")"
# A library can add a permission by itself. Each one here is also an answer in the Play Store's forms.
want "permissions" "ACCESS_NETWORK_STATE INTERNET" \
  "$(sed -n "s/^uses-permission: name='\([^']*\)'.*/\1/p" <<< "$facts" | grep -v DYNAMIC_RECEIVER_NOT_EXPORTED | sed 's/.*\.//' | sort | xargs)"
want "the site's address in the app" "yes" "$("$tools/aapt2" dump strings "$out/man-ki-geeta-unsigned.apk" | grep -q "https://$(fact host)" && echo yes || echo no)"
want "test APK is signed with a throwaway test key" "yes" "$("$tools/apksigner" verify "$out/man-ki-geeta-test.apk" && echo yes || echo no)"
want "release APK is signed" "no" "$("$tools/apksigner" verify "$out/man-ki-geeta-unsigned.apk" > /dev/null 2>&1 && echo yes || echo no)"
want "Play Store bundle is signed" "no" "$(jarsigner -verify "$out/man-ki-geeta-unsigned.aab" 2> /dev/null | grep -q 'jar is unsigned' && echo no || echo yes)"
(cd "$out" && ls -l && sha256sum ./*)
exit $bad
