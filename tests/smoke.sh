#!/usr/bin/env bash
set -e
mkdir -p screens
adb install -r out/Wordlay.apk
adb logcat -c
adb shell am start -W -n za.co.houtenhuiz.wordlay/.MainActivity
sleep 20
adb exec-out screencap -p > screens/start.png
adb logcat -d > screens/log.txt
adb shell pidof za.co.houtenhuiz.wordlay
! grep -E "FATAL EXCEPTION|Uncaught" screens/log.txt
