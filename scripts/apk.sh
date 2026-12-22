#!/usr/bin/env bash
# Genera build/health-pro.apk. Necesita Node 20+, Java 17+ y Linux o WSL. No hace falta Android Studio.
# Firma: firma.properties (fuera de git) con almacen=, alias= y clave=. Guarda ese archivo y el almacén:
# sin ellos Android no deja actualizar la app ya instalada.
set -euo pipefail
cd "$(dirname "$0")/.."
H=.herramientas; mkdir -p $H; rm -rf build; mkdir -p build/{res,clases,dex}
G=https://dl.google.com/dl/android/maven2/com/android/tools; M=https://repo.maven.apache.org/maven2
baja() { [ -s "$H/$1" ] || { curl -sfL -o "$H/$1.tmp" "$2" && mv "$H/$1.tmp" "$H/$1"; }; }
baja aapt2.jar $G/build/aapt2/8.13.2-14304508/aapt2-8.13.2-14304508-linux.jar
baja r8.jar $G/r8/8.13.25/r8-8.13.25.jar
baja apksig.jar $G/build/apksig/8.13.2/apksig-8.13.2.jar
baja android.jar $M/org/robolectric/android-all/15-robolectric-12650502/android-all-15-robolectric-12650502.jar
[ -x $H/aapt2 ] || { unzip -qo $H/aapt2.jar aapt2 -d $H; chmod +x $H/aapt2; }
. ./firma.properties
VERSION=$(node -p "require('./package.json').version")
CODIGO=$(node -p "const [a,b,c]=require('./package.json').version.split('.').map(Number);a*10000+b*100+c")

node scripts/web.mjs
mkdir -p build/assets && cp -r dist build/assets/www
$H/aapt2 compile --dir android/res -o build/res.zip
$H/aapt2 link -o build/base.apk -I $H/android.jar --manifest android/AndroidManifest.xml -A build/assets \
  --min-sdk-version 26 --target-sdk-version 35 --version-code "$CODIGO" --version-name "$VERSION" --java build/gen build/res.zip
javac -nowarn -source 11 -target 11 -Xlint:-options -classpath $H/android.jar -d build/clases $(find android/java -name '*.java')
java -cp $H/r8.jar com.android.tools.r8.D8 --release --min-api 26 --lib "$(dirname "$(dirname "$(readlink -f "$(command -v javac)")")")" --lib $H/android.jar --output build/dex $(find build/clases -name '*.class')
cp build/base.apk build/sinfirma.apk && (cd build/dex && zip -q ../sinfirma.apk classes.dex)
javac -cp $H/apksig.jar -d build scripts/Firmar.java
java -cp $H/apksig.jar:build Firmar "$almacen" "$alias" "$clave" build/sinfirma.apk build/health-pro.apk
ls -la build/health-pro.apk
