#!/usr/bin/env bash
# Builds the debug APK with the production apps/web build packaged inside it.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ANDROID_DIR="$ROOT/apps/android"
WEB_DIR="$ROOT/apps/web"
WEB_ASSETS="$ANDROID_DIR/app/src/main/assets/web"
APK="$ANDROID_DIR/app/build/outputs/apk/debug/app-debug.apk"

if [ ! -d "$WEB_DIR/node_modules" ]; then
    npm --prefix "$WEB_DIR" ci
fi
npm --prefix "$WEB_DIR" run build
rm -rf "$WEB_ASSETS"
mkdir -p "$WEB_ASSETS"
cp -R "$WEB_DIR/dist/." "$WEB_ASSETS/"

"$ANDROID_DIR/gradlew" -p "$ANDROID_DIR" assembleDebug

echo "APK: $APK"
