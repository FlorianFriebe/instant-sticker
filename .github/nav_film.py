"""Temporary: film the bottom nav for a look before merging."""
import subprocess
import time
import emulator as e

e.smoke()
labels = e.nav_labels()
c = {k: ((b[0] + b[2]) // 2, (b[1] + b[3]) // 2) for k, b in labels.items()}
print("coords", c)
film = subprocess.Popen(["adb", "shell", "screenrecord", "--bit-rate", "12000000", "--time-limit", "20", "/sdcard/nav.mp4"])
time.sleep(2)
for t in ("Erstellen", "Packs", "Erstellen", "Packs", "Erstellen"):
    e.shell("input", "tap", *c[t])
    time.sleep(1.5)
e.shell("input", "swipe", *c["Erstellen"], *c["Packs"], 1500)
time.sleep(1.5)
e.shell("input", "swipe", 200, 1200, 900, 1200, 500)
film.wait()
subprocess.check_call(["adb", "pull", "/sdcard/nav.mp4", "diagnostics/nav.mp4"])
x = (c["Erstellen"][0] + c["Packs"][0]) // 2
y = c["Packs"][1]
subprocess.check_call(["sudo", "apt-get", "install", "-y", "-qq", "ffmpeg"], stdout=subprocess.DEVNULL)
subprocess.check_call(["ffmpeg", "-v", "error", "-i", "diagnostics/nav.mp4", "-vf",
                       f"crop=860:260:{x - 430}:{y - 130},mpdecimate,scale=330:-2,tile=5x24", "-fps_mode", "vfr",
                       "-frames:v", "1", "-q:v", "5", "diagnostics/nav.jpg"])
subprocess.check_call("echo SHEET-BEGIN; base64 -w 4000 diagnostics/nav.jpg; echo SHEET-END", shell=True)
