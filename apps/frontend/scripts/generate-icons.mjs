#!/usr/bin/env node
/**
 * Generate PWA placeholder icons from an SVG source using sharp.
 * Produces PNG icons at all required sizes in public/icons/.
 *
 * Usage: node scripts/generate-icons.mjs
 */
import sharp from 'sharp';
import { mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = join(__dirname, '..', 'public', 'icons');
mkdirSync(outDir, { recursive: true });

const sizes = [72, 96, 128, 144, 152, 192, 384, 512];

// SVG template: "CP" initials on dark background (#0f172a) with a wrench accent
function createSvg(size) {
  const fontSize = Math.round(size * 0.38);
  const subtextSize = Math.round(size * 0.1);
  const wrenchSize = Math.round(size * 0.14);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${Math.round(size * 0.15)}" fill="#0f172a"/>
  <text x="50%" y="48%" text-anchor="middle" dominant-baseline="central"
        font-family="system-ui, -apple-system, sans-serif" font-weight="700"
        font-size="${fontSize}" fill="#ffffff" letter-spacing="${Math.round(size * 0.02)}">CP</text>
  <text x="50%" y="${Math.round(size * 0.72)}%" text-anchor="middle"
        font-family="system-ui, -apple-system, sans-serif" font-weight="400"
        font-size="${subtextSize}" fill="#94a3b8">AUTO PARTS</text>
  <!-- Wrench accent -->
  <g transform="translate(${Math.round(size * 0.72)}, ${Math.round(size * 0.12)}) rotate(30)">
    <rect x="0" y="0" width="${Math.round(wrenchSize * 0.25)}" height="${wrenchSize}" rx="${Math.round(wrenchSize * 0.1)}" fill="#3b82f6" opacity="0.8"/>
  </g>
</svg>`;
}

async function generate() {
  console.log('Generating PWA icons...');
  for (const size of sizes) {
    const svg = createSvg(size);
    const outPath = join(outDir, `icon-${size}x${size}.png`);
    await sharp(Buffer.from(svg))
      .resize(size, size)
      .png()
      .toFile(outPath);
    console.log(`  ✓ ${size}x${size}`);
  }

  // Also generate a screenshot placeholder (1280x720)
  const screenshotDir = join(__dirname, '..', 'public', 'screenshots');
  mkdirSync(screenshotDir, { recursive: true });
  const screenshotSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
    <rect width="1280" height="720" fill="#0f172a"/>
    <text x="50%" y="45%" text-anchor="middle" dominant-baseline="central"
          font-family="system-ui, -apple-system, sans-serif" font-weight="700"
          font-size="64" fill="#ffffff">Car Parts Store</text>
    <text x="50%" y="58%" text-anchor="middle"
          font-family="system-ui, -apple-system, sans-serif" font-weight="400"
          font-size="28" fill="#94a3b8">Quality auto parts for your vehicle</text>
  </svg>`;
  await sharp(Buffer.from(screenshotSvg))
    .resize(1280, 720)
    .png()
    .toFile(join(screenshotDir, 'home.png'));
  console.log('  ✓ screenshot 1280x720');

  console.log('Done!');
}

generate().catch((err) => {
  console.error('Icon generation failed:', err);
  process.exit(1);
});
