Cordova WebView app (scaffold)
-----------------------------
This is a simple Cordova/PhoneGap scaffold. To build an APK locally:

1) Install Cordova (requires Node.js):
   npm install -g cordova

2) From this folder:
   cordova create eatok com.eatok.app "EAT OK"
   # copy contents of this folder's www/ into eatok/www/
   cd eatok
   cordova platform add android
   cordova build android --release

3) For production, you must sign the APK with your keystore.
Alternatively use Capacitor for modern workflow:
 - Create a React production build, then follow Capacitor docs to wrap and build an APK.