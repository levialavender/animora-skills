import path from 'path';
import { execFileSync } from 'child_process';
import fs from 'fs';

/**
 * Parameterized contact-sheet renderer for Animora episodes.
 * Usage: node scripts/render_preview.mjs --comp AnimoraEpisode --frames 60,150,240,360,540,780,1020,1260,1500,1680 [--lineup CharacterLineup]
 */
const args = process.argv.slice(2);
const getArg = (flag, fallback = null) => {
  const idx = args.indexOf(flag);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback;
};

const compId = getArg('--comp', 'AnimoraEpisode');
const lineupId = getArg('--lineup', 'CharacterLineup');
const framesArg = getArg('--frames', '0,60,180,360,600,840,1080,1320,1560');
const frames = framesArg.split(',').map((s) => parseInt(s.trim(), 10)).filter((n) => !Number.isNaN(n));

const root = process.cwd();
const outDir = path.join(root, 'out', 'preview');
fs.mkdirSync(outDir, { recursive: true });

const { bundle } = await import('@remotion/bundler');
const { renderStill, selectComposition } = await import('@remotion/renderer');
const browserExecutable = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

console.log('Bundling Remotion project...');
const serveUrl = await bundle({ entryPoint: path.join(root, 'src', 'index.ts'), onProgress: () => {} });

if (lineupId && lineupId !== 'none') {
  try {
    const charComp = await selectComposition({ serveUrl, id: lineupId, browserExecutable });
    await renderStill({
      composition: charComp,
      serveUrl,
      output: path.join(root, 'out', 'character_lineup.png'),
      imageFormat: 'png',
      browserExecutable,
    });
    console.log('Rendered out/character_lineup.png');
  } catch (e) {
    console.warn(`Skipping ${lineupId}:`, e.message);
  }
}

const mainComp = await selectComposition({ serveUrl, id: compId, browserExecutable });
const paths = [];
for (let i = 0; i < frames.length; i++) {
  const f = frames[i];
  const outPath = path.join(outDir, `kf_${String(i + 1).padStart(2, '0')}_f${f}.jpg`);
  console.log(`Rendering frame ${f}...`);
  await renderStill({
    composition: mainComp,
    serveUrl,
    frame: f,
    output: outPath,
    imageFormat: 'jpeg',
    jpegQuality: 92,
    browserExecutable,
  });
  paths.push(outPath);
}

const cols = Math.min(4, paths.length);
const rows = Math.ceil(paths.length / cols);
const inputs = paths.flatMap((p) => ['-i', p]);
const filterInputs = paths.map((_, i) => `[${i}:v]scale=360:640[v${i}]`).join(';');
const concatList = paths.map((_, i) => `[v${i}]`).join('');
const filter = `${filterInputs};${concatList}concat=n=${paths.length}:v=1:a=0,tile=${cols}x${rows}:padding=10:margin=14:color=0x141024`;

execFileSync('ffmpeg', [
  '-y',
  ...inputs,
  '-filter_complex', filter,
  '-frames:v', '1',
  '-q:v', '2',
  path.join(root, 'out', 'preview_contact_sheet.jpg'),
], { stdio: 'inherit' });

console.log('Preview contact sheet saved -> out/preview_contact_sheet.jpg');
