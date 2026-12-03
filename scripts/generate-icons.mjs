/**
 * Generates PWA and Capacitor icon assets from public/logo.svg
 * Run: node scripts/generate-icons.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const logoPath = join(root, 'public', 'logo.svg');

let sharp;
try {
  sharp = (await import('sharp')).default;
} catch {
  console.error('Install sharp first: npm install sharp --save-dev');
  process.exit(1);
}

const svg = readFileSync(logoPath);

const sizes = [
  { name: 'icon-192x192.png', size: 192 },
  { name: 'icon-512x512.png', size: 512 },
  { name: 'apple-touch-icon.png', size: 180 },
  { name: 'favicon.ico', size: 32 },
];

mkdirSync(join(root, 'resources'), { recursive: true });

for (const { name, size } of sizes) {
  const outPath = join(root, 'public', name);
  const pipeline = sharp(svg).resize(size, size, { fit: 'contain', background: '#2563eb' });

  if (name.endsWith('.ico')) {
    await pipeline.png().toFile(outPath.replace('.ico', '.png'));
    // favicon.ico — use png as fallback; browsers accept png favicons via link tag
    await pipeline.png().toFile(join(root, 'public', 'favicon.png'));
    writeFileSync(outPath, await pipeline.png().toBuffer());
  } else {
    await pipeline.png().toFile(outPath);
  }
  console.log(`Generated ${name}`);
}

// Capacitor source icon (1024x1024)
await sharp(svg)
  .resize(1024, 1024, { fit: 'contain', background: '#2563eb' })
  .png()
  .toFile(join(root, 'resources', 'icon.png'));

console.log('Generated resources/icon.png for Capacitor');
