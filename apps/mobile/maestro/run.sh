#!/usr/bin/env bash
# Installs the app on the running emulator and plays every flow.
# It needs a fresh `docker compose up` on this computer. See the README.
set -euo pipefail
cd "$(dirname "$0")/../../.."

# In the emulator, localhost is the emulator. This sends these ports to the computer.
adb reverse tcp:3000 tcp:3000
adb reverse tcp:9000 tcp:9000
# A slow emulator can report that its own home screen hangs, on top of the app.
adb shell settings put global hide_error_dialogs 1
# Chrome's welcome screens would cover the payment page.
adb shell "echo 'chrome --disable-fre --no-default-browser-check --no-first-run' > /data/local/tmp/chrome-command-line"
adb shell am set-debug-app --persistent com.android.chrome
adb install -r apps/mobile/android/app/build/outputs/apk/release/app-release.apk

if ! maestro test --test-output-dir=maestro-results --env PASSWORD="${SEED_PASSWORD:-Sportex#2026}" apps/mobile/maestro; then
  echo 'Texts on the screen of each flow that failed:'
  # Maestro keeps the screen next to the step that failed.
  grep -rlE '"status" *: *"FAILED"' maestro-results --include='*.json' | while read -r file; do
    echo "$file"
    grep -oE '"(text|accessibilityText|hintText)" *: *"[^"]+"' "$file" | sort -u | head -80
  done
  adb logcat -d -s AndroidRuntime:E ReactNativeJS:V ReactNative:W PrintManager:V PrintSpooler:V | tail -60
  exit 1
fi
