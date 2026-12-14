"""Capture cold starts, tab frame statistics, memory and an optional Android trace."""

import argparse
import re
import statistics
import subprocess
import time
from pathlib import Path

from emulator import PACKAGE, center, find, shell


def collect(directory, trace):
    directory.mkdir(parents=True, exist_ok=True)
    state = [
        shell("getprop", "ro.product.model"),
        shell("getprop", "ro.build.version.sdk"),
        shell("wm", "size"),
        shell("wm", "density"),
    ]
    (directory / "device.txt").write_text("".join(state), encoding="utf-8")
    cold = []
    for _ in range(6):
        result = shell("am", "start", "-S", "-W", "-n", f"{PACKAGE}/.MainActivity")
        if "LaunchState: COLD" not in result:
            raise RuntimeError(result)
        cold.append(int(re.search(r"TotalTime:\s+(\d+)", result)[1]))
        find("Erstellen")
    print(f"Cold starts (ms): {cold}; median after warm-up: {statistics.median(cold[1:])}")
    (directory / "startup.txt").write_text(f"{cold}\n", encoding="utf-8")

    create = center(find("Erstellen"))
    packs = center(find("Packs"))

    def switch_tabs():
        for _ in range(10):
            for point in (packs, create):
                shell("input", "tap", *point)
                time.sleep(0.55)

    shell("dumpsys", "gfxinfo", PACKAGE, "reset")
    switch_tabs()
    frames = shell("dumpsys", "gfxinfo", PACKAGE)
    (directory / "frames.txt").write_text(frames, encoding="utf-8")
    (directory / "memory.txt").write_text(shell("dumpsys", "meminfo", PACKAGE), encoding="utf-8")
    if trace:
        remote_path = "/data/misc/perfetto-traces/instant-sticker-tabs.perfetto-trace"
        with subprocess.Popen(
            ["adb", "shell", "perfetto", "-o", remote_path, "-t", "20s", "sched", "freq", "gfx", "view"],
            stdout=subprocess.DEVNULL,
        ) as process:
            time.sleep(1)
            switch_tabs()
            if process.wait(timeout=30):
                raise RuntimeError("Perfetto capture failed")
        subprocess.run(["adb", "pull", remote_path, str(directory / "tabs.perfetto-trace")], check=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("--trace", action="store_true")
    args = parser.parse_args()
    collect(args.directory, args.trace)
