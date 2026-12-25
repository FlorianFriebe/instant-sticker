"""Verify Android startup and pack selection on a fresh CI emulator."""

import re
import subprocess
import time
import xml.etree.ElementTree as ET

PACKAGE = "com.frieb.wasticker"


def shell(*args):
    return subprocess.check_output(["adb", "shell", *map(str, args)], encoding="utf-8", timeout=30)


def find(label, *, retry_skip=False, prefix=False):
    start = time.monotonic()
    deadline = start + 45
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
        for node in root.iter("node"):
            if node.get("package") != PACKAGE:
                continue
            fields = (node.get("text", ""), node.get("content-desc", ""), node.get("class", ""))
            matches = any(field.startswith(label) for field in fields) if prefix else label in fields
            if matches:
                return node
            if node.get("content-desc") == "Überspringen" and node.get("clickable") == "true":
                skip = node
        # A cold emulator can miss the first tap. Only retry on the same screen.
        if retry_skip and skip is not None and time.monotonic() - start >= 5:
            retry_skip = False
            print("Onboarding still visible, retrying skip once")
            shell("input", "tap", *center(skip))
    raise AssertionError(f"Missing app element: {label}")


def center(node, horizontal=0.5):
    left, top, right, bottom = map(int, re.findall(r"-?\d+", node.get("bounds")))
    return left + int((right - left) * horizontal), (top + bottom) // 2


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
    shell("input", "tap", *center(find("Packs", retry_skip=True)))
    find("Neu erstellen")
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


# --- Temporary diagnosis (branch only, never merged): which tap closes the editor? ---

def adb(*args):
    return subprocess.run(["adb", *map(str, args)], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=60).stdout


def pid():
    return subprocess.run(["adb", "shell", "pidof", PACKAGE], capture_output=True, text=True, timeout=20).stdout.strip()


class Crashed(Exception):
    pass


class Probe:
    def __init__(self, name, mime, uri):
        self.name, self.shots = name, 0
        print(f"\n===== {name}")
        adb("logcat", "-b", "all", "-c")
        shell("am", "start", "-W", "-S", "-n", PACKAGE + "/.MainActivity", "-a", "android.intent.action.SEND",
              "-t", mime, "--eu", "android.intent.extra.STREAM", uri, "--grant-read-uri-permission")
        find("Fertig")
        time.sleep(.5)
        self.pid = pid()
        self.check("editor open")

    def check(self, step):
        time.sleep(1)
        self.shots += 1
        with open(f"diagnostics/{self.name}-{self.shots:02d}.png", "wb") as f:
            f.write(subprocess.run(["adb", "exec-out", "screencap", "-p"], stdout=subprocess.PIPE, timeout=30).stdout)
        now = pid()
        print(f"[{self.name}] {step}: pid {self.pid} -> {now or 'GONE'}")
        if now != self.pid:
            print(adb("logcat", "-d", "-b", "crash").decode(errors="replace")[-9000:])
            print(shell("dumpsys", "activity", "exit-info", PACKAGE)[:2500])
            print("\n".join(line for line in adb("logcat", "-d").decode(errors="replace").splitlines()
                            if any(k in line for k in ("ReactNative", "AndroidRuntime", "DEBUG", "worklets", "Reanimated")))[-6000:])
            raise Crashed(step)

    def hold(self, step, point, ms):
        shell("input", "swipe", *point, *point, ms)
        self.check(step)

    def press(self, label, prefix=False):
        shell("input", "tap", *center(find(label, prefix=prefix)))
        self.check(f"tap {label}")


def canvas(probe):
    probe.press("Zuschnitt")
    width, height = map(int, re.search(r"(\d+)x(\d+)", shell("wm", "size")).groups())
    for fx, fy in ((.5, .3), (.2, .35), (.05, .25), (.5, .13)):
        point = int(width * fx), int(height * fy)
        probe.hold(f"canvas tap {fx},{fy}", point, 60)
    shell("input", "swipe", int(width * .4), int(height * .3), int(width * .6), int(height * .35), 400)
    probe.check("canvas drag")


def meminfo(tag):
    out = adb("shell", "dumpsys", "meminfo", PACKAGE).decode(errors="replace")
    keep = [" ".join(l.split()) for l in out.splitlines() if re.search(r"Native Heap:|Java Heap:|Graphics:|TOTAL PSS", l)]
    print(f"  mem {tag}:", keep)


def visible():
    try:
        shell("uiautomator", "dump", "/sdcard/window.xml")
    except Exception as error:  # noqa: BLE001
        return [f"dump failed {error!r}"]
    xml = adb("shell", "cat", "/sdcard/window.xml").decode(errors="replace")
    return [t for t in re.findall(r'(?:text|content-desc)="([^"]+)"', xml) if t][:60]


def early(probe):
    """Taps the crop tab again and again while the background search runs."""
    width, height = map(int, re.search(r"(\d+)x(\d+)", shell("wm", "size")).groups())
    for i in range(12):
        shell("input", "tap", int(width * .5), int(height * (.2 + .02 * (i % 5))))
        time.sleep(.6)
        if i % 3 == 0:
            meminfo(i)
    probe.check("crop taps during search")
    for i in range(3):
        try:
            probe.press("Motiv: eng", prefix=True)
        except AssertionError as error:
            print("  ", error)
            break
        time.sleep(2)
        probe.check(f"motiv {i}")


def cutout(probe):
    probe.press("Freistellen")
    for i in range(10):
        meminfo(f"search {i}")
        labels = visible()
        print("  labels:", labels)
        if any("bleiben soll" in l for l in labels):
            break
        time.sleep(6)
        probe.check(f"waiting {i}")
    width, height = map(int, re.search(r"(\d+)x(\d+)", shell("wm", "size")).groups())
    for n in range(4):
        for fx, fy in ((.35, .3), (.65, .3), (.5, .35)):
            shell("input", "tap", int(width * fx), int(height * fy))
            probe.check(f"subject tap {n} {fx}")
        meminfo(f"round {n}")
    print("  labels:", visible())
    for label in ("Behalten", "Entfernen"):
        try:
            probe.press(label)
        except AssertionError as error:
            print("  ", error)
            continue
        for n in range(6):
            y = int(height * (.2 + .03 * n))
            shell("input", "swipe", int(width * .3), y, int(width * .7), y, 250)
            time.sleep(.4)
        probe.check(f"painted {label}")
        meminfo(label)


def scenario(name, mime, uri, tabs, touch, permission=True):
    shell("pm", "grant" if permission else "revoke", PACKAGE, "android.permission.RECORD_AUDIO")
    try:
        probe = Probe(name, mime, uri)
        for tab in tabs:
            if tab == "Ton*":  # the sub-tab: the last "Ton" on the page
                root = ET.fromstring(shell("cat", "/sdcard/window.xml"))
                nodes = [n for n in root.iter("node") if "Ton" in (n.get("text"), n.get("content-desc"))]
                for n in nodes:
                    print("Ton node", n.get("class"), n.get("bounds"))
                shell("input", "tap", *center(min(nodes, key=lambda n: center(n)[1])))
                probe.check("sub-tab Ton")
            else:
                probe.press(tab)
        touch(probe)
        return "ok"
    except Crashed as error:
        return f"CRASH at {error}"
    except Exception as error:  # noqa: BLE001 - one broken scenario must not hide the others
        labels = re.findall(r'(?:text|content-desc)="([^"]+)"', adb("shell", "cat", "/sdcard/window.xml").decode(errors="replace"))
        print("visible:", labels[:70])
        return f"script problem: {error!r}"


def newest(kind):
    rows = shell("content", "query", "--uri", f"content://media/external/{kind}/media", "--projection", "_id")
    return f"content://media/external/{kind}/media/{max(map(int, re.findall(r'_id=(\d+)', rows)))}"


def diagnose():
    from PIL import Image
    photo = Image.open("tools/design-ref/mock/duo.jpg").convert("RGB")
    for name, long in (("duo_big", 4000), ("duo_small", 1200)):
        k = long / max(photo.size)
        photo.resize((round(photo.width * k), round(photo.height * k))).save(f"/tmp/{name}.jpg", quality=92)
        adb("push", f"/tmp/{name}.jpg", f"/sdcard/Pictures/{name}.jpg")
        shell("content", "call", "--uri", "content://media", "--method", "scan_volume", "--arg", "external_primary")
        time.sleep(3)
        globals()[name] = newest("images")
    print(shell("dumpsys", "package", "com.google.android.gms").split("versionName=")[1][:30])
    results = {}
    for run in range(3):
        for name in ("duo_big", "duo_small"):
            results[f"{name}-{run}-crop"] = scenario(f"{name}-{run}-crop", "image/jpeg", globals()[name], [], early)
            results[f"{name}-{run}-cutout"] = scenario(f"{name}-{run}-cutout", "image/jpeg", globals()[name], [], cutout)
    print("\n".join(l for l in adb("logcat", "-d").decode(errors="replace").splitlines()
                    if re.search(r"mlkit|MediaPipe|SubjectSeg|ModuleInstall|OutOfMemory", l, re.I))[-7000:])
    print("\n===== RESULTS")
    for name, result in results.items():
        print(name, "=>", result)
    print(adb("logcat", "-d", "-b", "crash").decode(errors="replace")[-6000:])
    raise SystemExit("Diagnosis run: always red, so the screenshots are uploaded")


if __name__ == "__main__":
    smoke()
    diagnose()
