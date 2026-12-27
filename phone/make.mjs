/* makes the Android or iPhone project around www/, fresh every time, so nothing in it is ever edited by hand.
   node phone/make.mjs android|ios      The name, the package and the version come from maker.json, the build number from BUILD_NUMBER. */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execFileSync } from 'child_process';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'),
  at = (...p) => path.join(root, ...p),
  read = p => fs.readFileSync(at(p), 'utf8'),
  write = (p, s) => {
    fs.mkdirSync(path.dirname(at(p)), { recursive: true });
    fs.writeFileSync(at(p), s);
  };
const kind = process.argv[2],
  M = JSON.parse(read('phone/maker.json')),
  id = M.appId || 'com.example.longfire',
  build = Number(process.env.BUILD_NUMBER) || 1;
if (!['android', 'ios'].includes(kind)) {
  console.error('Say android or ios.');
  process.exit(1);
}
if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(id)) {
  console.error(`"${id}" can't be a package name.`);
  process.exit(1);
}
if (!M.appId)
  console.log('Note: maker.json has no appId yet, so this build is called', id, 'and can only be tried out.');
/* every change below looks for something in Capacitor's template. If a new version words it differently, stop instead of building without it */
const swap = (p, from, to) => {
    const s = read(p);
    if (typeof from === 'string' ? !s.includes(from) : s.search(from) < 0) {
      console.error(`${p}: couldn't find ${from}`);
      process.exit(1);
    }
    write(p, s.replace(from, to));
  },
  run = (...a) =>
    execFileSync(process.execPath, [at('node_modules/@capacitor/cli/bin/capacitor'), ...a], {
      cwd: root,
      stdio: 'inherit',
    });

write(
  'capacitor.config.json',
  JSON.stringify(
    {
      appId: id,
      appName: 'Longfire',
      webDir: 'www',
      backgroundColor: '#150d19ff',
      android: { webContentsDebuggingEnabled: !!process.env.TEST_BUILD },
      ios: { contentInset: 'never', scrollEnabled: false, webContentsDebuggingEnabled: !!process.env.TEST_BUILD },
      plugins: { SystemBars: { insetsHandling: 'css', style: 'DARK' } },
    },
    null,
    2,
  ) + '\n',
);
fs.rmSync(at(kind), { recursive: true, force: true });
run('add', kind);

if (kind === 'android') {
  const java = `android/app/src/main/java/${id.replaceAll('.', '/')}`;
  for (const f of ['MainActivity.java', 'AgePlugin.java'])
    write(`${java}/${f}`, read(`phone/android/${f}`).replaceAll('__APP_ID__', id));
  fs.cpSync(at('phone/android/res'), at('android/app/src/main/res'), { recursive: true });
  const g = 'android/app/build.gradle',
    m = 'android/app/src/main/AndroidManifest.xml',
    s = 'android/app/src/main/res/values/styles.xml';
  swap(g, 'versionCode 1', `versionCode ${build}`);
  swap(g, /versionName "[^"]*"/, `versionName "${M.version}"`);
  swap(
    g,
    "implementation project(':capacitor-android')",
    "implementation project(':capacitor-android')\n    implementation 'com.google.android.play:age-signals:0.0.6'",
  );
  /* signed when the keys are there: file and passwords come from the repository's secrets and are never written down */
  swap(
    g,
    'buildTypes {\n        release {',
    `signingConfigs {\n        store {\n            if (System.getenv("KEYSTORE_FILE")) {\n                storeFile file(System.getenv("KEYSTORE_FILE"))\n                storePassword System.getenv("KEYSTORE_PASSWORD")\n                keyAlias System.getenv("KEY_ALIAS")\n                keyPassword System.getenv("KEY_PASSWORD")\n            }\n        }\n    }\n    buildTypes {\n        release {\n            if (System.getenv("KEYSTORE_FILE")) signingConfig signingConfigs.store`,
  );
  swap(
    m,
    'android:launchMode="singleTask"',
    'android:launchMode="singleTask"\n            android:screenOrientation="portrait"',
  );
  swap(
    s,
    '<item name="android:background">@drawable/splash</item>',
    '<item name="windowSplashScreenBackground">#150d19</item>\n        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_round</item>\n        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>',
  );
} else {
  const p = 'ios/App/App.xcodeproj/project.pbxproj',
    i = 'ios/App/App/Info.plist',
    d = 'ios/App/App/AppDelegate.swift';
  /* the two classes ride along in a file the project already knows */
  write(
    d,
    `import DeclaredAgeRange\n${read(d)}\n${['AgePlugin.swift', 'GameViewController.swift'].map(f => read(`phone/ios/${f}`).replace(/^import \w+\n/gm, '')).join('\n')}`,
  );
  swap('ios/App/App/CapacitorView.swift', 'CAPBridgeViewController()', 'GameViewController()');
  write(
    'ios/App/App/App.entitlements',
    '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0">\n<dict>\n\t<key>com.apple.developer.declared-age-range</key>\n\t<true/>\n</dict>\n</plist>\n',
  );
  swap(
    p,
    /(\s*)PRODUCT_BUNDLE_IDENTIFIER = ([^;]+);/g,
    '$1CODE_SIGN_ENTITLEMENTS = App/App.entitlements;$1PRODUCT_BUNDLE_IDENTIFIER = $2;',
  );
  swap(p, /MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${M.version};`);
  swap(p, /CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${build};`);
  swap(p, /TARGETED_DEVICE_FAMILY = "1,2";/g, 'TARGETED_DEVICE_FAMILY = 1;');
  swap(
    i,
    /\t<key>UISupportedInterfaceOrientations<\/key>\n\t<array>[\s\S]*?<\/array>/,
    '\t<key>UISupportedInterfaceOrientations</key>\n\t<array>\n\t\t<string>UIInterfaceOrientationPortrait</string>\n\t</array>\n\t<key>ITSAppUsesNonExemptEncryption</key>\n\t<false/>',
  );
  const icons = 'ios/App/App/Assets.xcassets/AppIcon.appiconset';
  const name = JSON.parse(read(`${icons}/Contents.json`)).images.find(x => x.filename)?.filename;
  if (!name) {
    console.error('No place for the icon.');
    process.exit(1);
  }
  fs.copyFileSync(at('phone/icons/icon-1024.png'), at(icons, name));
}
console.log(`${kind} is ready: ${id}, version ${M.version}, build ${build}`);
