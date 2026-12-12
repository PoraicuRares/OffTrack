#!/usr/bin/env bash
# Builds, installs and launches the Android app on the connected phone.
set -euo pipefail

SCRIPTS_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APK="$SCRIPTS_DIR/../apps/android/app/build/outputs/apk/debug/app-debug.apk"
PACKAGE="com.example.testaccessibilitycurrentscreen"

"$SCRIPTS_DIR/build-android.sh"

command -v adb >/dev/null || { echo "adb not found in PATH" >&2; exit 1; }

DEVICES="$(adb devices | awk 'NR > 1 && $2 == "device"')"
case "$(printf '%s\n' "$DEVICES" | grep -c .)" in
    1) ;;
    0) echo "No authorized device. Connect the phone and enable USB debugging." >&2; exit 1 ;;
    *) echo "More than one device connected; plug in only the phone." >&2; exit 1 ;;
esac

adb install -r "$APK"
adb shell am start -n "$PACKAGE/.MainActivity"
