"""Verify editor recovery and cleanup on a disposable phone emulator with a standalone APK."""

import time

from emulator import PACKAGE, create_pack, find, shell, tap


def restart_after_background_kill():
    before = shell("pidof", PACKAGE).strip()
    shell("input", "keyevent", "KEYCODE_HOME")
    time.sleep(2)
    shell("am", "kill", PACKAGE)
    shell("am", "start", "-W", "-n", f"{PACKAGE}/.MainActivity")
    after = shell("pidof", PACKAGE).strip()
    assert before != after, "Activity returned without replacing the process"


def open_text(value):
    tap("Neu erstellen")
    tap("Nur Text")
    find("android.widget.EditText")
    shell("input", "text", value)
    shell("input", "keyevent", "KEYCODE_BACK")
    find("Fertig")


def run():
    # Start on Erstellen with onboarding, version notes and first-run dialogs already dismissed.
    pack = f"Recovery{int(time.time())}"
    tap("Packs")
    create_pack(pack)
    tap("Erstellen")
    open_text("DraftRecovery")
    tap("Fertig")
    tap(f"{pack}, 0 von 30")
    assert find(f"{pack}, 0 von 30").get("selected") == "true"
    restart_after_background_kill()
    find("Text 1: DRAFTRECOVERY", prefix=True)
    tap("Fertig")
    assert find(f"{pack}, 0 von 30").get("selected") == "true"
    print("New process restored the text and target pack")

    tap(f"In „{pack}“ speichern")
    # The disposable emulator has no WhatsApp installed.
    tap("Nur in App speichern")
    find("Zum Pack")
    restart_after_background_kill()
    find("Neu erstellen")
    tap("Packs")
    tap(f"Pack {pack} öffnen")
    find("1 Sticker")
    print("Saved sticker survived restart and editor stayed closed")

    tap("Erstellen")
    open_text("DiscardRecovery")
    tap("Bearbeitung verlassen")
    tap("Verlassen")
    find("Neu erstellen")
    restart_after_background_kill()
    find("Neu erstellen")
    print("Discarded editor stayed closed after restart")


if __name__ == "__main__":
    run()
