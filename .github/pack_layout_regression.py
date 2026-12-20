"""Verify pack selection and the trash action on a seeded Android test profile."""

import argparse
import subprocess
from pathlib import Path

from emulator import center, find, select_second_pack, shell, tap


def screenshot(directory, name):
    if directory is not None:
        directory.mkdir(parents=True, exist_ok=True)
        with (directory / f"{name}.png").open("wb") as target:
            subprocess.run(["adb", "exec-out", "screencap", "-p"], stdout=target, check=True)


def check(names, grid, trash, directory):
    print(shell("wm", "size").strip(), shell("wm", "density").strip(), flush=True)
    select_second_pack(names)
    screenshot(directory, "pack-overview")
    if grid:
        tap("Pack-Anzeige")
        tap("Als Raster zeigen")
        select_second_pack(names)
        screenshot(directory, "pack-grid")
        tap("Pack-Anzeige")
        tap("Als Liste zeigen")
    if trash:
        # On wide layouts the floating tab bar may overlap the centre of the row.
        row = center(find("Mülleimer (", prefix=True), horizontal=0.25)
        shell("input", "swipe", *row, *row, 900)
        for name in names:
            find(f"Pack {name} öffnen")
        shell("input", "tap", *row)
        find("Leeren")
        screenshot(directory, "trash")
        tap("Zurück")
        print("Trash long press left pack selection unchanged; Leeren is available")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("names", nargs=2)
    parser.add_argument("--grid", action="store_true", help="Begin in list mode and also check grid mode")
    parser.add_argument("--trash", action="store_true", help="Requires a visible trash row with a test item")
    parser.add_argument("--screenshots", type=Path)
    args = parser.parse_args()
    check(args.names, args.grid, args.trash, args.screenshots)
