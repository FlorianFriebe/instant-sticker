"""Measure repeatable native motion paths after emulator.py's synthetic pack setup."""

import json
import re
import subprocess
import time
import xml.etree.ElementTree as ET
from pathlib import Path

from emulator import PACKAGE, center, find, shell, tap
from editor_recovery import open_text

OUT = Path("diagnostics/motion")
REPEATS = 3
SETTLE = 0.8


def wait():
    time.sleep(SETTLE)


def at(point):
    shell("input", "tap", *point)


def verify_pack():
    find("Pack Alpha öffnen")


def verify_create():
    # The fresh emulator has no gallery media; it has been granted permissions.
    find("Noch keine Aufnahmen")


def screenshot(name):
    with (OUT / f"{name}.png").open("wb") as file:
        subprocess.run(["adb", "exec-out", "screencap", "-p"], stdout=file, check=True, timeout=15)


def measure(name, action, verify):
    wait()
    shell("dumpsys", "gfxinfo", PACKAGE, "reset")
    action()
    wait()
    data = shell("dumpsys", "gfxinfo", PACKAGE, "framestats")
    (OUT / f"{name}.txt").write_text(data, encoding="utf-8")
    fields = [line.strip() for line in data.splitlines() if re.match(
        r"\s*(Total frames rendered|Janky frames|[0-9]+th percentile):", line)]
    print("MOTION", name, json.dumps(fields), flush=True)
    if not fields or not any(
        re.search(r"Total frames rendered:\s*[1-9][0-9]*", line) for line in fields
    ):
        raise AssertionError(f"{name}: no rendered frames captured")
    verify()


def audit_tabs(width, height):
    y = int(height * 0.36)
    right, left = int(width * 0.84), int(width * 0.16)
    # UIAutomator exposes the newly selected page even while it is still
    # moving. Warm up on settled pages and remeasure the live nav buttons.
    tap("Erstellen")
    verify_create()
    wait()
    tap("Packs")
    verify_pack()
    wait()
    create = center(find("Erstellen"))
    packs = center(find("Packs"))
    for i in range(REPEATS):
        measure(f"tabs-right-{i}", lambda: shell("input", "swipe", left, y, right, y, 250), verify_create)
        measure(f"tabs-left-{i}", lambda: shell("input", "swipe", right, y, left, y, 250), verify_pack)
        measure(f"tabs-short-{i}", lambda: shell("input", "swipe", left, y, int(width * 0.28), y, 600), verify_pack)
        # Rapid alternating taps should leave the last selected page active.
        def rapid():
            shell(f"input tap {create[0]} {create[1]}; input tap {packs[0]} {packs[1]}; input tap {create[0]} {create[1]}")
        measure(f"tabs-reverse-{i}", rapid, verify_create)
        tap("Packs")
        verify_pack()
        wait()
    screenshot("packs")


def record_tabs():
    # Record independently of measurements to avoid encoder load in frame stats.
    remote = "/data/local/tmp/motion-tabs.mp4"
    process = subprocess.Popen(
        ["adb", "shell", "screenrecord", "--time-limit", "15", remote],
        stdout=subprocess.DEVNULL, stderr=subprocess.PIPE,
    )
    try:
        time.sleep(1)
        for label in ("Erstellen", "Packs", "Erstellen", "Packs"):
            tap(label)
            wait()
        _, error = process.communicate(timeout=25)
        if process.returncode:
            print("MOTION video unavailable", error.decode(errors="replace"), flush=True)
            return
        subprocess.run(["adb", "pull", remote, str(OUT / "tabs.mp4")], check=True, timeout=20)
    except (subprocess.SubprocessError, OSError) as error:
        print("MOTION video unavailable", str(error), flush=True)
    finally:
        if process.poll() is None:
            process.kill()
            process.communicate()
        shell("rm", "-f", remote)
    verify_pack()


def sheet_grip():
    shell("uiautomator", "dump", "/sdcard/window.xml")
    root = ET.fromstring(shell("cat", "/sdcard/window.xml"))
    # Both backdrop and handle have the same accessibility label. Only the
    # handle is a button; their vertical ordering depends on the sheet height.
    grips = [node for node in root.iter("node") if node.get("package") == PACKAGE
             and node.get("content-desc") == "Schließen"
             and node.get("class") == "android.widget.Button"]
    if len(grips) != 1:
        raise AssertionError("Expected exactly one accessible sheet handle")
    return grips[0]


def sheet_swipe_end(grip, height, fraction):
    _, top, _, bottom = map(int, re.findall(r"-?\d+", grip.get("bounds")))
    x, y = center(grip)
    travel = height - top
    # A release must cross the actual sheet's distance threshold even if
    # the emulator delivers motion events too slowly for a velocity commit.
    end = min(height - 40, y + round(travel * fraction))
    if end <= y or (fraction > 0.35 and end - y <= travel * 0.5):
        raise AssertionError(f"Insufficient swipe space: grip={grip.get('bounds')}, height={height}")
    print(f"MOTION sheet swipe: start={x},{y} end={x},{end} travel={travel}", flush=True)
    return x, y, x, end


def audit_sheets(width, height):
    new = center(find("Neu erstellen"))
    for i in range(REPEATS):
        measure(f"sheet-open-{i}", lambda: at(new), lambda: find("Neues Pack"))
        if i == 0:
            screenshot("sheet-open")
        short = sheet_swipe_end(sheet_grip(), height, 0.08)
        measure(f"sheet-short-{i}", lambda: shell("input", "swipe", *short, 600),
                lambda: find("Neues Pack"))
        # Close by Android back; also re-open and close via the backdrop.
        measure(f"sheet-back-{i}", lambda: shell("input", "keyevent", "KEYCODE_BACK"), verify_pack)
        measure(f"sheet-reopen-{i}", lambda: at(new), lambda: find("Neues Pack"))
        if i == 0:
            # Tap on the dimmed area, safely above the sheet.
            measure("sheet-backdrop", lambda: at((width // 2, int(height * 0.12))), verify_pack)
        else:
            long = sheet_swipe_end(sheet_grip(), height, 0.70)
            measure(f"sheet-fling-{i}", lambda: shell("input", "swipe", *long, 350),
                    verify_pack)


def audit_editor():
    tap("Erstellen")
    open_text("MotionAudit")
    find("Bearbeitung verlassen")
    crop = center(find("Zuschnitt"))
    text = center(find("Text,", prefix=True))
    for i in range(REPEATS):
        measure(f"editor-crop-{i}", lambda: at(crop), lambda: find("Zuschnitt"))
        measure(f"editor-text-{i}", lambda: at(text), lambda: find("Text,", prefix=True))
    screenshot("editor")
    tap("Bearbeitung verlassen")
    find("Bearbeitung verlassen?")
    screenshot("editor-confirm")
    # Cancel the discard dialog, then save the same synthetic sticker.
    shell("input", "keyevent", "KEYCODE_BACK")
    find("Fertig")
    tap("Fertig")
    tap("Alpha, 0 von 30")
    save = center(find("In „Alpha“ speichern"))
    measure("save-start", lambda: at(save), lambda: find("Nur in App speichern"))
    tap("Nur in App speichern")
    find("Zum Pack")
    screenshot("save-success")
    tap("Zum Pack")
    find("1 Sticker")
    tile = center(find("Sticker 1 von", prefix=True))
    for i in range(REPEATS):
        measure(f"viewer-open-{i}", lambda: at(tile), lambda: find("Schließen"))
        if i == 0:
            screenshot("viewer")
        measure(f"viewer-back-{i}", lambda: shell("input", "keyevent", "KEYCODE_BACK"), lambda: find("1 Sticker"))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    size = shell("wm", "size")
    width, height = map(int, re.findall(r"(\d+)x(\d+)", size)[-1])
    metadata = {
        "size": size,
        "density": shell("wm", "density"),
        "display": shell("dumpsys", "display"),
        "model": shell("getprop", "ro.product.model"),
        "sdk": shell("getprop", "ro.build.version.sdk"),
        "build": "release x86_64, no minify/shrink, SwiftShader, fresh Pixel 5",
        "fixture": "Alpha/Beta empty packs, text-only MotionAudit sticker, viewer",
        "repetitions": REPEATS,
    }
    (OUT / "environment.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    print("MOTION environment", json.dumps({k: v for k, v in metadata.items() if k != "display"}), flush=True)
    audit_tabs(width, height)
    record_tabs()
    audit_sheets(width, height)
    audit_editor()


if __name__ == "__main__":
    main()
