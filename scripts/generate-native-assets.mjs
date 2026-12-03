/**
 * Generates Android mipmap icons and iOS app icon from resources/icon.png
 * Run: npm run native:assets
 */
import { readFileSync, mkdirSync, copyFileSync, existsSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const sourceIcon = join(root, 'resources', 'icon.png');

let sharp;
try {
  sharp = (await import('sharp')).default;
} catch {
  console.error('Install sharp: npm install sharp --save-dev');
  process.exit(1);
}

if (!existsSync(sourceIcon)) {
  console.error('Missing resources/icon.png — run npm run icons first');
  process.exit(1);
}

const androidSizes = [
  { dir: 'mipmap-mdpi', size: 48 },
  { dir: 'mipmap-hdpi', size: 72 },
  { dir: 'mipmap-xhdpi', size: 96 },
  { dir: 'mipmap-xxhdpi', size: 144 },
  { dir: 'mipmap-xxxhdpi', size: 192 },
];

const iconBuffer = readFileSync(sourceIcon);

for (const { dir, size } of androidSizes) {
  const outDir = join(root, 'android', 'app', 'src', 'main', 'res', dir);
  mkdirSync(outDir, { recursive: true });
  const pipeline = sharp(iconBuffer).resize(size, size, { fit: 'contain', background: '#2563eb' });
  await pipeline.toFile(join(outDir, 'ic_launcher.png'));
  await pipeline.toFile(join(outDir, 'ic_launcher_round.png'));
  await pipeline.toFile(join(outDir, 'ic_launcher_foreground.png'));
  console.log(`Android ${dir}: ${size}px`);
}

// iOS app icon
const iosIconDir = join(root, 'ios', 'App', 'App', 'Assets.xcassets', 'AppIcon.appiconset');
mkdirSync(iosIconDir, { recursive: true });
await sharp(iconBuffer)
  .resize(1024, 1024, { fit: 'contain', background: '#2563eb' })
  .png()
  .toFile(join(iosIconDir, 'AppIcon-512@2x.png'));
console.log('iOS AppIcon-512@2x.png');

// Splash screens
const splashDirs = [
  'drawable', 'drawable-port-mdpi', 'drawable-port-hdpi', 'drawable-port-xhdpi',
  'drawable-port-xxhdpi', 'drawable-port-xxxhdpi',
];
for (const dir of splashDirs) {
  const outDir = join(root, 'android', 'app', 'src', 'main', 'res', dir);
  mkdirSync(outDir, { recursive: true });
  await sharp(iconBuffer)
    .resize(480, 480, { fit: 'contain', background: '#2563eb' })
    .png()
    .toFile(join(outDir, 'splash.png'));
}
console.log('Android splash screens updated');

console.log('Native assets generated successfully');
