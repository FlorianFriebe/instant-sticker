"""Verify Android startup, pack selection, gallery marking and zoom, Sticker-Magnet and sound recording on a fresh CI emulator."""

import re
import struct
import subprocess
import time
import xml.etree.ElementTree as ET

PACKAGE = "com.frieb.wasticker"
APK = "android/app/build/outputs/apk/release/app-release.apk"
TEST_APK = "android/app/build/outputs/apk/androidTest/release/app-release-androidTest.apk"


def shell(*args):
    return subprocess.check_output(["adb", "shell", *map(str, args)], encoding="utf-8", timeout=20)


def find(label, *, retry_skip=False, prefix=False, either=False, button_first=False):
    """First element with this name; `button_first` prefers one that takes taps over a heading of the same name."""
    start = time.monotonic()
    deadline = start + 45
    next_skip = start + 5
    while time.monotonic() < deadline:
        try:
            dumped = shell("uiautomator", "dump", "/sdcard/window.xml")
        except subprocess.CalledProcessError as error:
            if error.returncode != 137:
                raise
            time.sleep(1)
            continue
        if "dumped" not in dumped:
            time.sleep(1)
            continue
        root = ET.fromstring(shell("cat", "/sdcard/window.xml"))
        skip = None
        heading = None
        for node in root.iter("node"):
            if node.get("package") != PACKAGE:
                continue
            fields = (node.get("text", ""), node.get("content-desc", ""), node.get("class", ""))
            matches = any(field.startswith(label) for field in fields) if prefix else label in fields
            if either:
                matches = any(field in label.split("|") for field in fields if field)
            if matches and (not button_first or node.get("clickable") == "true"):
                return node
            if matches and heading is None:
                heading = node
            if node.get("content-desc") == "Überspringen" and node.get("clickable") == "true":
                skip = node
        if heading is not None:
            return heading
        # A cold emulator can miss taps, sometimes two in a row. Only retry on the same screen.
        if retry_skip and skip is not None and time.monotonic() >= next_skip:
            next_skip = time.monotonic() + 5
            print("Onboarding still visible, retrying skip")
            shell("input", "tap", *center(skip))
    raise AssertionError(f"Missing app element: {label}")


def center(node, horizontal=0.5):
    left, top, right, bottom = map(int, re.findall(r"-?\d+", node.get("bounds")))
    return left + int((right - left) * horizontal), (top + bottom) // 2


def nav_labels():
    """Both tabs of the bottom nav: the lowest place their name is shown."""
    find("Packs")
    shell("uiautomator", "dump", "/sdcard/window.xml")
    nodes = list(ET.fromstring(shell("cat", "/sdcard/window.xml")).iter("node"))
    spots = {}
    for label in ("Erstellen", "Packs"):
        boxes = [tuple(map(int, re.findall(r"-?\d+", node.get("bounds")))) for node in nodes if node.get("text") == label]
        spots[label] = max(boxes, key=lambda box: box[1])
    return spots


def expect_marker(labels, tab):
    """The orange marker of the bottom nav (drawn in Kotlin) lies behind the open tab and only there."""
    raw = subprocess.check_output(["adb", "exec-out", "screencap"], timeout=20)
    width, height = struct.unpack("<II", raw[:8])
    start = len(raw) - width * height * 4
    for label, (left, top, right, _) in labels.items():
        at = start + ((top - 12) * width + (left + right) // 2) * 4
        red, green, blue = raw[at:at + 3]
        print("Bottom nav behind", label, (red, green, blue))
        if (red > 200 and green < 140 and blue < 80) != (label == tab):
            raise AssertionError(f"Marker should be behind {tab} only, {label} shows {(red, green, blue)}")


def nav_marker(labels):
    """Tap back and forth, then drag the marker: it always ends behind the open tab."""
    expect_marker(labels, "Packs")
    spots = {label: ((box[0] + box[2]) // 2, (box[1] + box[3]) // 2) for label, box in labels.items()}
    for label in ("Erstellen", "Packs", "Erstellen"):
        shell("input", "tap", *spots[label])
        time.sleep(2)
        expect_marker(labels, label)
    shell("input", "swipe", *spots["Erstellen"], *spots["Packs"], 600)
    time.sleep(2)
    expect_marker(labels, "Packs")
    print("Bottom nav marker passed")


def tap(label):
    print("Tap", label)
    shell("input", "tap", *center(find(label, button_first=True)))


def smoke():
    print(shell("am", "start", "-W", "-S", "-n", PACKAGE + "/.MainActivity"))
    find("Überspringen")
    resumed = next(line for line in shell("dumpsys", "activity", "activities").splitlines()
                   if "ResumedActivity" in line and PACKAGE + "/.MainActivity" in line)
    print("Onboarding visible:", resumed, "PID", shell("pidof", PACKAGE))
    tap("Überspringen")
    packs = find("Packs", retry_skip=True)
    labels = nav_labels()
    shell("input", "tap", *center(packs))
    find("Neu erstellen")
    nav_marker(labels)
    print("Smoke passed: pack navigation ready")


def create_pack(name):
    tap("Neu erstellen")
    tap("Neues Pack")
    tap("android.widget.EditText")
    shell("input", "text", name)
    shell("input", "keyevent", "KEYCODE_BACK")  # Hide the soft keyboard.
    tap("Anlegen")
    find(f"Pack {name} öffnen")


def select_second_pack(names):
    cards = {name: center(find(f"Pack {name} öffnen")) for name in names}
    first, second = sorted(cards, key=lambda name: cards[name][::-1])
    point = cards[second]
    print("Long press", second, point)
    shell("input", "swipe", *point, *point, 900)
    for name in (first, second):
        selected = find(f"Pack {name} auswählen").get("selected")
        if selected != str(name == second).lower():
            raise AssertionError(f"{name}: selected={selected}, expected only {second}")
    tap("Auswahl beenden")
    find(f"Pack {second} öffnen")
    print("Long press and selection cancellation passed")


def pack_gestures():
    names = ("Alpha", "Beta")
    for name in names:
        create_pack(name)
    select_second_pack(names)


def fill_gallery(count):
    """Enough pictures that the gallery can scroll by itself for a while."""
    shell("mkdir", "-p", "/sdcard/Pictures/Many")
    shell("rm", "-f", "/sdcard/Pictures/Many/*")
    subprocess.check_call(["adb", "push", "tools/design-ref/mock/coffee.jpg", "/sdcard/Pictures/Many/0.jpg"], timeout=30)
    shell(f"cd /sdcard/Pictures/Many; for i in $(seq 1 {count - 1}); do cp 0.jpg $i.jpg; done")
    shell("content", "call", "--uri", "content://media", "--method", "scan_volume", "--arg", "external_primary")


def picked_count():
    """How many pictures the selection bar counts; 0 without a selection."""
    for _ in range(3):
        if "dumped" in shell("uiautomator", "dump", "/sdcard/window.xml"):
            break
    else:
        # Not the old window.xml: a gallery that scrolls on without a finger never comes to rest.
        raise AssertionError("The screen keeps moving although nobody touches it")
    dumped = shell("cat", "/sdcard/window.xml")
    many = re.search(r"aus (\d+) (?:Medien|Fotos) erstellen", dumped)
    return int(many.group(1)) if many else int("Auswahl beenden" in dumped)


def gallery_drag_ends():
    """Android takes the touch away while pictures are being marked (leaving the app): marking has to stop."""
    total = 400
    fill_gallery(total)
    width, height = map(int, re.findall(r"(\d+)x(\d+)", shell("wm", "size"))[-1])
    x, middle, edge = width // 2, height // 2, height - 20
    # The second pause lets the edge scroll mark some rows before the touch ends.
    hold = f"input motionevent DOWN {x} {middle}; sleep 1; input motionevent MOVE {x} {edge}; sleep 1"
    endings = {"cancelled touch": f"input motionevent CANCEL {x} {edge}", "home button": "input keyevent KEYCODE_HOME"}
    for name, ending in endings.items():
        shell("am", "start", "-W", "-S", "-n", PACKAGE + "/.MainActivity")
        find("Neu erstellen")
        time.sleep(3)
        shell(f"{hold}; {ending}")
        time.sleep(1)
        shell("am", "start", "-W", "-n", PACKAGE + "/.MainActivity")
        time.sleep(15)  # Marking that goes on reaches the last picture by now.
        picked = picked_count()
        print("Marked after", name, picked)
        if not 1 < picked < total // 2:
            raise AssertionError(f"{name}: {picked} of {total} pictures marked, marking should have stopped")
    shell("am", "start", "-W", "-S", "-n", PACKAGE + "/.MainActivity")
    find("Neu erstellen")
    time.sleep(3)
    shell(f"input motionevent DOWN {x} {middle}; input motionevent CANCEL {x} {middle}")
    time.sleep(2)
    if picked_count() != 0:
        raise AssertionError("A touch that was cancelled at once still marked a picture")
    shell("rm", "-r", "/sdcard/Pictures/Many")
    shell("content", "call", "--uri", "content://media", "--method", "scan_volume", "--arg", "external_primary")
    print("Gallery marking stops with the touch")


def gallery_zoom():
    """Two fingers zoom the gallery: the filter row keeps its place in every frame (GalleryZoomDeviceTest)."""
    subprocess.check_call(["adb", "install", "-r", "-g", TEST_APK], timeout=120)
    result = subprocess.check_output(
        ["adb", "shell", "am", "instrument", "-w", "-e", "class", PACKAGE + ".gallery.GalleryZoomDeviceTest",
         PACKAGE + ".test/androidx.test.runner.AndroidJUnitRunner"], encoding="utf-8", timeout=180)
    print(result)
    if "OK (2 tests)" not in result:
        print(subprocess.check_output(["adb", "logcat", "-d", "-s", "System.out"], encoding="utf-8", timeout=20)[-6000:])
        raise AssertionError("Zooming the gallery moved the filter row or left an empty strip")


def picture_uri():
    subprocess.check_call(["adb", "push", "tools/design-ref/mock/coffee.jpg", "/sdcard/Pictures/probe.jpg"], timeout=30)
    shell("content", "call", "--uri", "content://media", "--method", "scan_volume", "--arg", "external_primary")
    images = "content://media/external/images/media"
    rows = shell("content", "query", "--uri", images, "--projection", "_id")
    return f"{images}/{max(map(int, re.findall(r'_id=([0-9]+)', rows)))}"


def expect_microphone(running):
    state = shell("cmd", "appops", "get", PACKAGE, "RECORD_AUDIO").strip()
    print("Microphone:", state)
    if "time=" not in state or ("running" in state) != running:
        raise AssertionError(f"Microphone should be {'open' if running else 'closed'}: {state}")


def recorder_ready():
    """A finished recording waits for a decision and is deleted. A silent microphone leaves nothing to decide."""
    if find("Aufnahme löschen|Aufnehmen", either=True).get("content-desc") == "Aufnahme löschen":
        print("Recording finished, deleting it")
        tap("Aufnahme löschen")
    find("Aufnehmen")


def sound_recording():
    """Record with a tap and with a hold: the app answers at once and stays open."""
    shell("am", "start", "-W", "-S", "-n", PACKAGE + "/.MainActivity", "-a", "android.intent.action.SEND",
          "-t", "image/jpeg", "--eu", "android.intent.extra.STREAM", picture_uri(), "--grant-read-uri-permission")
    find("Fertig")
    before = shell("pidof", PACKAGE)
    tap("Ton")
    mic = center(find("Aufnehmen"))
    print("Tap Aufnehmen")
    shell("input", "tap", *mic)
    time.sleep(3)
    expect_microphone(True)
    # The screen moves all the time while recording, so uiautomator cannot read it: the stop button
    # lies exactly where the microphone was.
    shell("input", "tap", *mic)
    recorder_ready()
    expect_microphone(False)
    shell("input", "swipe", *mic, *mic, 1500)
    recorder_ready()
    expect_microphone(False)
    if shell("pidof", PACKAGE) != before:
        raise AssertionError("The app closed while recording")
    print("Recording by tap and by hold passed")


def magnet_running():
    return "StickerCaptureWatcherService" in shell("dumpsys", "activity", "services", PACKAGE)


def expect_magnet(when):
    deadline = time.monotonic() + 90
    while time.monotonic() < deadline:
        if magnet_running():
            print("Magnet runs", when)
            return
        time.sleep(2)
    raise AssertionError(f"Magnet is off {when}")


def magnet_catches_all():
    """Three screenshots at once: all of them wait in the app."""
    shell("am", "start", "-n", PACKAGE + "/.CatchShortcutActivity", "-a", PACKAGE + ".action.CATCH_ON")
    expect_magnet("after switching it on")
    time.sleep(3)  # The scan only looks at files newer than the start.
    shell("mkdir", "-p", "/sdcard/Pictures/Screenshots")
    for number in range(3):
        target = f"/sdcard/Pictures/Screenshots/Screenshot_{number}.jpg"
        subprocess.check_call(["adb", "push", "tools/design-ref/mock/coffee.jpg", target], timeout=30)
        shell("touch", target)
    shell("content", "call", "--uri", "content://media", "--method", "scan_volume", "--arg", "external_primary")
    time.sleep(5)
    # The running Magnet moves its letters all the time, and uiautomator only reads a screen at rest:
    # start the app the way it runs with "Remove animations" in the phone settings.
    shell("settings", "put", "global", "transition_animation_scale", 0)
    shell("am", "start", "-W", "-S", "-n", PACKAGE + "/.MainActivity")
    find("3 Aufnahmen")
    shell("settings", "put", "global", "transition_animation_scale", 1)
    expect_magnet("after opening the closed app again")


def magnet_comes_back():
    """An app update and a phone restart end the service; it starts again by itself."""
    subprocess.check_call(["adb", "install", "-r", "-g", APK], timeout=120)
    expect_magnet("after an app update")
    subprocess.check_call(["adb", "reboot"], timeout=30)
    subprocess.check_call(["adb", "wait-for-device"], timeout=180)
    deadline = time.monotonic() + 180
    while time.monotonic() < deadline:
        try:
            if shell("getprop", "sys.boot_completed").strip() == "1":
                break
        except subprocess.SubprocessError:
            pass
        time.sleep(2)
    shell("input", "keyevent", "KEYCODE_WAKEUP")
    shell("wm", "dismiss-keyguard")
    expect_magnet("after a phone restart")


if __name__ == "__main__":
    smoke()
    pack_gestures()
    gallery_drag_ends()
    gallery_zoom()
    magnet_catches_all()
    sound_recording()
    magnet_comes_back()
