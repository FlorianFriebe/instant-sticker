"""Temporary: film the bottom nav for a look before merging."""
import subprocess
import time
import emulator as e

e.shell("am", "start", "-W", "-S", "-n", e.PACKAGE + "/.MainActivity")
labels = e.nav_labels()
c = {k: ((b[0] + b[2]) // 2, (b[1] + b[3]) // 2) for k, b in labels.items()}
print("coords", c)
film = subprocess.Popen(["adb", "shell", "screenrecord", "--bit-rate", "12000000", "--time-limit", "20", "/sdcard/nav.mp4"])
time.sleep(2)
for t in ("Packs", "Erstellen", "Packs", "Erstellen"):
    e.shell("input", "tap", *c[t])
    time.sleep(1.5)
e.shell("input", "swipe", *c["Erstellen"], *c["Packs"], 1500)
time.sleep(1.5)
e.shell("input", "swipe", 200, 1200, 900, 1200, 500)
film.wait()
subprocess.check_call(["adb", "pull", "/sdcard/nav.mp4", "diagnostics/nav.mp4"])
