#!/usr/bin/env bash
# Opens the game on a simulated phone and looks whether it stays open (.github/workflows/android.yml runs this).
# The first version is the one for trying out. The second is squeezed like the one for the store, so it also shows
# whether the squeezing threw away something the game needs.
set -euo pipefail
cd "$(dirname "$0")/../../android/app/build/outputs/apk"
tools=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
"$tools/zipalign" -f 4 release/app-release-unsigned.apk /tmp/store.apk
"$tools/apksigner" sign --ks ~/.android/debug.keystore --ks-pass pass:android /tmp/store.apk
mkdir -p "$GITHUB_WORKSPACE/pictures"
bad=0
adb() { timeout 90 "$ANDROID_HOME/platform-tools/adb" "$@"; } # a simulated phone that dies would otherwise be waited for all day
adb shell wm size 720x1600 && adb shell wm density 280 # the same shape as the real one, with fewer dots to work out without a graphics card
for try in "debug debug/app-debug.apk" "store /tmp/store.apk"; do
  read -r name file <<<"$try"
  id=$("$tools/aapt2" dump packagename "$file")
  echo "== $name: $id"
  "$tools/aapt2" dump badging "$file" | grep -E "^package|dkVersion|uses-permission"
  adb uninstall "$id" >/dev/null 2>&1 || true
  adb install "$file"
  adb logcat -c
  adb shell am start -W -n "$id/.MainActivity"
  sleep 25
  adb logcat -d >/tmp/log.txt
  grep -E "FATAL EXCEPTION|AndroidRuntime|Capacitor|chromium" /tmp/log.txt | tail -60 || true
  adb shell dumpsys meminfo "$id" | grep -E "TOTAL PSS|Native Heap:|Graphics:" || true
  if ! adb shell pidof "$id" >/dev/null; then echo "::error::$name: the game closed by itself"; bad=1; fi
  if grep -qE "FATAL EXCEPTION|Capacitor/Console.*(Uncaught|Error)" /tmp/log.txt; then echo "::error::$name: errors in the log above"; bad=1; fi
  adb exec-out screencap -p >"$GITHUB_WORKSPACE/pictures/$name.png" || { echo "::error::$name: the simulated phone stopped answering"; free -m; sudo dmesg | grep -iE "out of memory|killed process" | tail -5; exit 1; }
done
exit $bad
