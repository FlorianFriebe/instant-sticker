"""Verify Android startup and pack selection on a fresh CI emulator."""

import re
import subprocess
import time
import xml.etree.ElementTree as ET

PACKAGE = "com.frieb.wasticker"


def shell(*args):
    return subprocess.check_output(["adb", "shell", *map(str, args)], text=True, timeout=20)


def find(label):
    deadline = time.monotonic() + 45
    while time.monotonic() < deadline:
        if "dumped" not in shell("uiautomator", "dump", "/sdcard/window.xml"):
            time.sleep(1)
            continue
        root = ET.fromstring(shell("cat", "/sdcard/window.xml"))
        for node in root.iter("node"):
            if node.get("package") != PACKAGE:
                continue
            if label in (node.get("text"), node.get("content-desc"), node.get("class")):
                return node
    raise AssertionError(f"Missing app element: {label}")


def center(node):
    left, top, right, bottom = map(int, re.findall(r"-?\d+", node.get("bounds")))
    return (left + right) // 2, (top + bottom) // 2


def tap(label):
    print("Tap", label)
    shell("input", "tap", *center(find(label)))


def smoke():
    print(shell("am", "start", "-W", "-S", "-n", PACKAGE + "/.MainActivity"))
    find("Überspringen")
    resumed = next(line for line in shell("dumpsys", "activity", "activities").splitlines()
                   if "ResumedActivity" in line and PACKAGE + "/.MainActivity" in line)
    print("Onboarding visible:", resumed, "PID", shell("pidof", PACKAGE))
    tap("Überspringen")
    tap("Packs")
    find("Neu erstellen")
    print("Smoke passed: pack navigation ready")


def pack_gestures():
    for name in ("Alpha", "Beta"):
        tap("Neu erstellen")
        tap("Neues Pack")
        tap("android.widget.EditText")
        shell("input", "text", name)
        shell("input", "keyevent", "KEYCODE_BACK")  # Hide the soft keyboard.
        tap("Anlegen")
        find(f"Pack {name} öffnen")

    cards = {name: center(find(f"Pack {name} öffnen")) for name in ("Alpha", "Beta")}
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


if __name__ == "__main__":
    smoke()
    pack_gestures()
