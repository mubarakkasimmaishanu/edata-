/**
 * Postinstall patch for @capacitor/status-bar (Android edge-to-edge).
 *
 * WHY: Stock @capacitor/status-bar@6.0.3 calls deprecated Window.setStatusBarColor(),
 * which Google Play flags and Android 15/16 edge-to-edge ignores. The patched
 * StatusBar.java avoids deprecated system-bar color setters and preserves Play Store
 * edge-to-edge compliance.
 *
 * Runs automatically after `npm install` / `npm ci` (see "postinstall" in package.json).
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const pluginDir = path.join(root, 'node_modules', '@capacitor', 'status-bar');
const patchFile = path.join(root, 'patches', 'capacitor-status-bar-android', 'StatusBar.java');
const targetFile = path.join(
  pluginDir,
  'android',
  'src',
  'main',
  'java',
  'com',
  'capacitorjs',
  'plugins',
  'statusbar',
  'StatusBar.java'
);

if (!fs.existsSync(pluginDir)) {
  console.log('[patch-statusbar-android] plugin not installed, skipping.');
  process.exit(0);
}

if (!fs.existsSync(patchFile)) {
  console.error('[patch-statusbar-android] ERROR: missing patch file at ' + patchFile);
  process.exit(1);
}

const patchedSource = fs.readFileSync(patchFile, 'utf8');
if (/setStatusBarColor\s*\(/.test(patchedSource)) {
  console.error('[patch-statusbar-android] ERROR: patch file contains deprecated setStatusBarColor call.');
  process.exit(1);
}

fs.copyFileSync(patchFile, targetFile);
console.log('[patch-statusbar-android] Applied Android edge-to-edge StatusBar.java patch.');
