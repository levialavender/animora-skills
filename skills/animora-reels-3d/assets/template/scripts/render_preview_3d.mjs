import path from 'path';
import { execFileSync } from 'child_process';
import fs from 'fs';

/**
 * Parameterized 3D WebGL contact-sheet & character lineup renderer for Animora 3D episodes.
 * Usage: node scripts/render_preview_3d.mjs --comp AnimoraEpisode3D --lineup CharacterLineup3D --gl angle --frames "60,180,360,600,840,1080,1320,1560"
 */
const root = process.cwd();
const outDir = path.join(root, 'out', 'preview_3d');
fs.mkdirSync(outDir, { recursive: true });

const args = process.argv.slice(2);
const getArg = (flag, fallback = null) => {
  const idx = args.indexOf(flag);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback;
};

const compId = getArg('--comp', 'AnimoraEpisode3D');
const lineupId = getArg('--lineup', 'CharacterLineup3D');
const glBackend = getArg('--gl', 'angle');
const suffix = getArg('--suffix', '3d');
const frames = getArg('--frames', '0,60,180,360,600,840,1080,1320,1560')
  .split(',')
  .map((s) => parseInt(s.trim(), 10))
  .filter((n) => !Number.isNaN(n));

const { bundle } = await import('@remotion/bundler');
const { renderStill, selectComposition } = await import('@remotion/renderer');
const browserExecutable = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const chromiumOptions = { gl: glBackend };

console.log(`Bundling Remotion 3D project (gl=${glBackend})...`);
const serveUrl = await bundle({ entryPoint: path.join(root, 'src', 'index.ts'), onProgress: () => {} });

if (lineupId && lineupId !== 'none') {
  try {
    const t0 = Date.now();
    const charComp = await selectComposition({ serveUrl, id: lineupId, browserExecutable, chromiumOptions });
    await renderStill({
      composition: charComp,
      serveUrl,
      output: path.join(root, 'out', `character_lineup_${suffix}.png`),
      imageFormat: 'png',
      browserExecutable,
      chromiumOptions,
    });
    console.log(`Rendered out/character_lineup_${suffix}.png in ${((Date.now() - t0) / 1000).toFixed(2)}s`);
  } catch (e) {
    console.warn(`Skipping ${lineupId}:`, e.message);
  }
}

const mainComp = await selectComposition({ serveUrl, id: compId, browserExecutable, chromiumOptions });
const paths = [];
for (let i = 0; i < frames.length; i++) {
  const f = frames[i];
  const outPath = path.join(outDir, `kf_${String(i + 1).padStart(2, '0')}_f${f}.jpg`);
  const ft = Date.now();
  await renderStill({
    composition: mainComp,
    serveUrl,
    frame: f,
    output: outPath,
    imageFormat: 'jpeg',
    jpegQuality: 92,
    browserExecutable,
    chromiumOptions,
  });
  console.log(`Frame ${f} rendered in ${((Date.now() - ft) / 1000).toFixed(2)}s`);
  paths.push(outPath);
}

const cols = Math.min(4, paths.length);
const rows = Math.ceil(paths.length / cols);
const inputs = paths.flatMap((p) => ['-i', p]);
const filterInputs = paths.map((_, i) => `[${i}:v]scale=360:640[v${i}]`).join(';');
const concatList = paths.map((_, i) => `[v${i}]`).join('');
const filter = `${filterInputs};${concatList}concat=n=${paths.length}:v=1:a=0,tile=${cols}x${rows}:padding=10:margin=14:color=0x141024`;

execFileSync(
  'ffmpeg',
  [
    '-y',
    ...inputs,
    '-filter_complex',
    filter,
    '-frames:v',
    '1',
    '-q:v',
    '2',
    path.join(root, 'out', `preview_contact_sheet_${suffix}.jpg`),
  ],
  { stdio: 'inherit' }
);

console.log(`Contact sheet saved -> out/preview_contact_sheet_${suffix}.jpg`);
