#!/bin/sh
# Builds a signed APK with the Debian/Ubuntu packages:
#   apt install aapt apksigner zipalign libandroid-23-java dalvik-exchange default-jdk-headless
# The signing key stays out of the repository. Phones accept a new APK over the old one only with the same key.
set -e
cd "$(dirname "$0")"
JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
: "${KEYSTORE:?set KEYSTORE to your .jks file}" "${KEYPASS:?set KEYPASS to its password}"
export KEYPASS
rm -rf out; mkdir -p out/classes out/assets ../dist
cp ../www/index.html ../www/version.txt ../update-source.json out/assets/
javac -nowarn -source 8 -target 8 -bootclasspath "$JAR" -d out/classes $(find src -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output=out/classes.dex out/classes
aapt package -f -M AndroidManifest.xml -S res -A out/assets -I "$JAR" --min-sdk-version 24 --target-sdk-version 34 -F out/raw.apk
(cd out && aapt add raw.apk classes.dex >/dev/null)
zipalign -f 4 out/raw.apk out/aligned.apk
apksigner sign --ks "$KEYSTORE" --ks-pass env:KEYPASS --out ../dist/Sakartvelos-Gzebze-Android.apk out/aligned.apk
rm -f ../dist/*.idsig
apksigner verify --verbose ../dist/Sakartvelos-Gzebze-Android.apk | head -4
