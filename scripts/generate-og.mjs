import { copyFile, mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { create } from "fontkitten";
import sharp from "sharp";

const asset = (path) => fileURLToPath(new URL(`../public/${path}`, import.meta.url));
const output = asset("og");
const ink = "#0f1125";
const fonts = {
  400: create(await readFile(asset("fonts/ibm-plex-sans-400.woff2"))),
  600: create(await readFile(asset("fonts/ibm-plex-sans-600.woff2"))),
};

const cards = [
  { name: "home", title: ["Track food", "and workouts"], detail: ["Calories, macros and progress", "iPhone, iPad and Android"] },
  { name: "support", title: ["Buff support"], detail: ["Accounts, subscriptions", "and app help"] },
  { name: "privacy", title: ["Privacy", "policy"], detail: ["How Buff stores and uses", "your information"] },
  { name: "terms", title: ["Terms of", "service"], detail: ["Using Buff and Buff+", "subscriptions"] },
];

const background = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <rect width="1200" height="630" fill="#b6ff51"/>
  <rect y="144" width="1200" height="630" rx="48" fill="#ffffff"/>
</svg>`);

async function text(value, size, weight, color, left, top) {
  // Render the site's font outlines to prevent silent system-font substitution.
  const font = fonts[weight];
  const scale = size / font.unitsPerEm;
  const tracking = weight === 600 ? -0.05 * font.unitsPerEm : 0;
  const glyphs = font.glyphsForString(value);
  let advance = 0;
  const paths = glyphs.map((glyph) => {
    const path = `<path transform="translate(${advance} 0)" d="${glyph.path.toSVG()}"/>`;
    advance += glyph.advanceWidth + tracking;
    return path;
  }).join("");
  const baseline = Math.max(0, ...glyphs.map((glyph) => glyph.bbox.maxY));
  const bottom = Math.min(0, ...glyphs.map((glyph) => glyph.bbox.minY));
  const width = Math.ceil((advance - tracking) * scale) + 2;
  const height = Math.ceil((baseline - bottom) * scale) + 2;
  if (left + width > 720) throw new Error(`Text overlaps the screenshots: ${value}`);
  const input = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <g fill="${color}" transform="translate(0 ${baseline * scale + 1}) scale(${scale} ${-scale})">${paths}</g>
  </svg>`)).png().toBuffer();
  return { input, left, top };
}

async function screenshot(path, width, left, top) {
  const image = sharp(asset(path)).resize({ width });
  const input = await image.png().toBuffer();
  const resized = await sharp(input).metadata();
  // Keep the original device bezel; crop only where it leaves the social card.
  return {
    input: await sharp(input).extract({
      left: 0,
      top: 0,
      width: Math.min(width, 1200 - left),
      height: Math.min(resized.height, 630 - top),
    }).png().toBuffer(),
    left,
    top,
  };
}

await mkdir(output, { recursive: true });
const logo = await sharp(asset("logo-ink.svg")).resize({ width: 210 }).png().toBuffer();
const progress = await screenshot("screenshots/progress.webp", 286, 1000, 250);
const today = await screenshot("screenshots/today.webp", 330, 752, 180);
const domain = await text("usebuff.app", 24, 400, ink, 64, 558);

for (const card of cards) {
  const layers = [
    { input: logo, left: 60, top: 28 },
    progress,
    today,
    domain,
  ];
  for (const [index, line] of card.title.entries()) {
    layers.push(await text(line, 76, 600, ink, 64, Math.round(236 + index * 76 * 0.98)));
  }
  for (const [index, line] of card.detail.entries()) {
    layers.push(await text(line, 27, 400, "#5b5c69", 64, 414 + index * 36));
  }
  await sharp(background).composite(layers).png({ compressionLevel: 9 }).toFile(`${output}/${card.name}.png`);
  console.log(`Generated og/${card.name}.png (1200 × 630)`);
}

await copyFile(`${output}/home.png`, asset("og.png"));
