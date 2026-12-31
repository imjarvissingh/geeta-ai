#!/usr/bin/env python3
"""Tries the app on an Android emulator: python3 android/emulator_test.py <test apk> <folder for pictures>

It opens the live site but never asks it a question, so it costs no AI. It opens the dialler but never calls.
Standard library only.
"""
import base64
import os
import re
import shutil
import subprocess
import sys
import time
import xml.etree.ElementTree as ET
from pathlib import Path

APK, SHOTS = sys.argv[1], Path(sys.argv[2])
FACTS = dict(re.findall(r"(?m)^geeta\.(\w+)=(.*)$", (Path(__file__).parent / "gradle.properties").read_text()))
APP, HOST = FACTS["appId"] + ".test", FACTS["host"]
OPEN = f"{APP}/geeta.android.OpenActivity"
CHROME = "com.android.chrome"
SHOTS.mkdir(parents=True, exist_ok=True)
results = []


def adb(*args, check=True, timeout=60):
    done = subprocess.run(["adb", *args], capture_output=True, timeout=timeout)
    if check and done.returncode:
        raise RuntimeError(f"adb {' '.join(args)}: {done.stderr.decode()[:400]}")
    return done.stdout.decode("utf-8", "replace")


def shell(command, **more):
    return adb("shell", command, **more)


def screen():
    """What is on the screen, as (words, id, centre) for each thing."""
    shell("rm -f /sdcard/u.xml; uiautomator dump /sdcard/u.xml", check=False)
    text = shell("cat /sdcard/u.xml", check=False)
    try:
        nodes = ET.fromstring(text[text.index("<?xml"):]).iter("node")
    except (ValueError, ET.ParseError):
        return []
    seen = []
    for n in nodes:
        x1, y1, x2, y2 = map(int, re.findall(r"-?\d+", n.get("bounds")))
        seen.append((f"{n.get('text')} {n.get('content-desc')}".strip(), n.get("resource-id"), ((x1 + x2) // 2, (y1 + y2) // 2)))
    return seen


def wait_for(test, seconds=45):
    end = time.time() + seconds
    while True:
        found = test()
        if found or time.time() > end:
            return found
        time.sleep(1)


def words(wanted):
    return next((s for s in screen() if wanted in s[0]), None)


def front():
    return (re.findall(r"(?:topResumedActivity|ResumedActivity)[^\n]*? (\S+/\S+)", shell("dumpsys activity activities")) or [""])[0]


def shot(name):
    picture = subprocess.run(["adb", "exec-out", "screencap", "-p"], capture_output=True, timeout=60).stdout
    (SHOTS / f"{name}.png").write_bytes(picture)
    # A small copy goes into the log, for a reader who can open the log but not the artifact.
    small = subprocess.run(["convert", "png:-", "-resize", "300x", "-quality", "60", "jpg:-"], input=picture, capture_output=True).stdout if shutil.which("convert") else b""
    print(f"picture {name} {base64.b64encode(small).decode()}", flush=True)


def check(name, ok, found=""):
    results.append((bool(ok), name))
    print(("ok   " if ok else "FAIL ") + name + ("" if ok else f"   found: {found or [s[0] for s in screen() if s[0]][:25]} in front: {front()}"), flush=True)


def tap(thing):
    if thing:  # Nothing to tap is a failure that the next check reports.
        shell(f"input tap {thing[2][0]} {thing[2][1]}")


def internet(on):
    """Airplane mode takes a while to reach every connection, so this waits until the phone itself says so."""
    shell(f"cmd connectivity airplane-mode {'disable' if on else 'enable'}; svc wifi {'enable' if on else 'disable'}; svc data {'enable' if on else 'disable'}")
    none = lambda: "Active default network: none" in shell("dumpsys connectivity", check=False)
    done = wait_for(lambda: none() != on, 40)
    time.sleep(4 if on else 1)
    check(f"the emulator is {'online' if on else 'offline'}", done)


def start(address=None):
    shell(f"am start -W -n {OPEN} " + (f"-a android.intent.action.VIEW -d '{address}'" if address else "-a android.intent.action.MAIN -c android.intent.category.LAUNCHER"))


def stop_all():
    shell(f"am force-stop {APP}; am force-stop {CHROME}")


def chrome_flags(*flags):
    shell("echo '_ --disable-fre --no-first-run --no-default-browser-check " + " ".join(flags) + "' > /data/local/tmp/chrome-command-line")
    shell(f"am set-debug-app --persistent {CHROME}; am force-stop {CHROME}")


def dialler_shows(number):
    def test():
        return "dialer" in front() and any(re.sub(r"\D", "", s[0]) == number for s in screen())
    return wait_for(test, 25)


def address_bar():
    return any(s[1] and s[1].startswith(CHROME) and re.search(r"url_bar|title_url", s[1]) for s in screen())


adb("wait-for-device", timeout=90)
wait_for(lambda: shell("getprop sys.boot_completed", check=False).strip() == "1", 300)
wait_for(lambda: "package:" in shell(f"pm path {CHROME}", check=False), 60)
time.sleep(10)
shell("settings put global window_animation_scale 0; settings put global transition_animation_scale 0; settings put global animator_duration_scale 0")
shell("settings put secure immersive_mode_confirmations confirmed; svc power stayon true; wm dismiss-keyguard")
print("Android", shell("getprop ro.build.version.release").strip(), "· Chrome", re.findall(r"versionName=(\S+)", shell(f"dumpsys package {CHROME}"))[0], flush=True)
adb("install", "-r", APK, timeout=180)

# 1. The very first opening, without internet.
internet(False)
start()
check("without internet, the first opening shows the helplines", wait_for(lambda: "HelplinesActivity" in front() and words("14416"), 20))
seen = " ".join(s[0] for s in screen())
check("all numbers are on that screen", all(n in seen for n in ("14416", "112", "1098", "1-800-891-4416")), seen)
shot("1-first-opening-without-internet")
tap(words("14416"))
check("a tap on 14416 opens the dialler with 14416 in it", dialler_shows("14416"))
shot("2-dialler-from-the-app")

# 2. With internet, as the test APK behaves on a phone today: the site does not name the app yet, so the address shows.
chrome_flags()
internet(True)
stop_all()
start()
check("with internet, the site opens in Chrome inside the app", wait_for(lambda: CHROME in front() and words("English"), 90))
check("until the site names the app, the browser shows the address on top", address_bar())
shot("3-test-apk-today")

# 3. As it will be once the site names the app: Chrome is told to take the link between app and site as proven.
chrome_flags(f'--disable-digital-asset-link-verification-for-url="https://{HOST}"')
stop_all()
start()
check("once linked, the site opens", wait_for(lambda: CHROME in front() and words("English"), 90))
time.sleep(4)
check("once linked, it fills the screen with no address bar", not address_bar())
shot("4-full-screen-once-linked")
language = words("English")
if language:
    tap(language)
    time.sleep(4)
    shot("5-ask-screen")

start(f"https://{HOST}/support")
line = wait_for(lambda: words("Talk to someone now") and words("14416"), 60)
check("a link to the site's helpline page opens in the app", line)
shot("6-helpline-page")
if line:
    tap(line)
    check("a tap on 14416 on the site opens the dialler with 14416 in it", dialler_shows("14416"))
    shot("7-dialler-from-the-site")

start("https://example.com/")
time.sleep(8)
check("another site's address does not open in the app", not any("Example Domain" in s[0] for s in screen()))

# 4. Without internet, after the site has been opened once.
stop_all()
internet(False)
start()
check("without internet, the app still opens the site's saved copy", wait_for(lambda: CHROME in front() and any("इंटरनेट" in s[0] or "offline" in s[0].lower() or "internet" in s[0].lower() for s in screen()), 45))
shot("8-later-without-internet")
start(f"https://{HOST}/support")
check("without internet, the site's helpline page opens", wait_for(lambda: words("Talk to someone now") and words("1098"), 45))
shot("9-helpline-page-without-internet")

# 5. The long press, and a small phone with very large letters.
held = shell(f"cmd shortcut get-shortcuts --user 0 --flags 2 {APP}", check=False) + shell("dumpsys shortcut", check=False)
check("a long press offers helplines, today and read", all(f"id={i}" in held for i in ("helplines", "today", "read")), held[:300])
shell(f"am force-stop {APP}; pm clear {APP}; settings put system font_scale 2.0; wm size 720x1280; wm density 320")
time.sleep(8)  # Every open app draws itself again.
shell(f"am start -n {OPEN}")
check("on a small phone with letters twice as large, the first number is on the screen", wait_for(lambda: "HelplinesActivity" in front() and words("14416"), 20))
shot("10-small-phone-large-letters")

report = "\n".join(f"- {'ok' if ok else '**FAILED**'}: {name}" for ok, name in results)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as f:
        f.write(report + "\n")
sys.exit(0 if all(ok for ok, _ in results) else 1)
