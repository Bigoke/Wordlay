#!/usr/bin/env bash
# Opens the app on an emulator, starts a game and hosts one, with a picture of each step.
mkdir -p screens
APP=za.co.houtenhuiz.wordlay
shot() { adb exec-out screencap -p > "screens/$1.png"; }
tap() { # tap whatever shows this text
  for try in 1 2 3 4 5; do
    adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb pull /sdcard/u.xml u.xml >/dev/null 2>&1
    at=$(python3 - "$1" <<'PY'
import re,sys
w=sys.argv[1];best=None
for m in re.finditer(r'<node [^>]*>',open('u.xml',encoding='utf-8').read()):
    n=m[0];t=[re.search(r' text="([^"]*)"',n)[1],re.search(r'content-desc="([^"]*)"',n)[1]]
    a,b,c,d=map(int,re.findall(r'\d+',re.search(r'bounds="([^"]*)"',n)[1]))
    if c<=a or d<=b: continue
    score=2*(w in t)+('Button' in n) if any(w in x for x in t) else -1
    if score>=0 and (best is None or score>best[0]): best=(score,(a+c)//2,(b+d)//2)
if best: print(best[1],best[2])
PY
)
    [ -n "$at" ] && { adb shell input tap $at; echo "tapped: $1"; sleep 3; return; }
    adb shell input swipe 540 1700 540 1000 400; sleep 2 # further down the page?
  done
  echo "NOT FOUND: $1"
}
{
adb shell settings put global hide_error_dialogs 1
adb shell wm density 524 # as wide as an enlarged phone display
adb install -r out/Wordlay.apk
adb logcat -c
adb shell am start -W -n $APP/.MainActivity
sleep 15; shot 1-start
tap "I know how to play"; shot 2-home
tap "Play on this phone"; tap "Start game"; sleep 3; shot 3-game
adb shell input keyevent 4; sleep 2; shot 4-back; tap "Save and leave"
tap "Play on this phone"; tap "World map"; shot 4a-setup; tap "Start game"; sleep 4; shot 4a-world; tap "Hint 2"; shot 4a-hint; adb shell input keyevent 4; sleep 2; tap "Save and leave"; tap "My games, 2 saved"; shot 4a-games; adb shell input keyevent 4; sleep 2; tap "Settings"; tap "Afrikaans"; shot 4a-af; tap "Klaar"; shot 4a-afhome; tap "Speel verder"; sleep 3; shot 4a-afworld; adb shell input keyevent 4; sleep 2; tap "Stoor en verlaat"; tap "Instellings"; tap "English"; tap "Done"; tap "Journey north"; shot 4b-journey; tap "Cape Point"; tap "Play"; sleep 3; shot 4c-town; adb shell input keyevent 4; sleep 2; tap "Save and leave"
tap "Play phone to phone"
tap "Your name"; adb shell input text Anna; sleep 1; adb shell input keyevent 111; sleep 1; shot 5-name
tap "Host a game"; shot 6-permission; tap "Allow"; sleep 4; shot 7-lobby
adb shell pidof $APP && echo RUNNING || echo CRASHED
adb shell dumpsys package $APP | grep -E "versionName|granted=true"
adb logcat -d | grep -E "FATAL EXCEPTION|chromium.*(Uncaught|ERROR)|NearbyConnections.*(fail|denied)" | tail -40
} > screens/log.txt 2>&1
cat screens/log.txt
! grep -q 'NOT FOUND' screens/log.txt && grep -q RUNNING screens/log.txt && ! grep -qE "FATAL EXCEPTION|Uncaught" screens/log.txt
