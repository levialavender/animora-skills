#!/usr/bin/env node
/**
 * Levia Bypass CLI Runner
 * Built by 7levia (@7levia on tiktok)
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { patchMp4 } from './engine.mjs';

const OUTPUT_SUFFIX = '_bypass';

function buildOutputPath(inputPath) {
  const parsed = path.parse(path.resolve(inputPath));
  const ext = parsed.ext || '.mp4';
  const baseName = parsed.name.endsWith(OUTPUT_SUFFIX) ? parsed.name : `${parsed.name}${OUTPUT_SUFFIX}`;
  return path.join(parsed.dir, `${baseName}${ext}`);
}

function formatMB(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function main() {
  const inputs = process.argv.slice(2).filter((arg) => !arg.startsWith('-'));
  if (inputs.length === 0) {
    console.log('Levia Bypass — Built by 7levia (@7levia on tiktok)');
    console.log('Drag and drop one or more .mp4 files onto drop-here.bat to process.');
    process.exit(1);
  }

  let failed = 0;
  for (const inputArg of inputs) {
    const inputPath = path.resolve(inputArg);
    const startMs = Date.now();
    try {
      const fileBuf = await fs.readFile(inputPath);
      const outPath = buildOutputPath(inputPath);
      const { blob, info } = await patchMp4(fileBuf);
      const outBuf = Buffer.from(await blob.arrayBuffer());

      if (path.resolve(outPath) === inputPath) {
        const tmpPath = `${outPath}.tmp_${Date.now()}`;
        await fs.writeFile(tmpPath, outBuf);
        await fs.rename(tmpPath, outPath);
      } else {
        await fs.writeFile(outPath, outBuf);
      }

      const elapsed = Date.now() - startMs;
      const ch = info.channels === 2 ? 'stereo' : 'mono';
      const label = info.status === 'already-patched' ? 'Already patched' : 'Bypass applied';
      console.log(`\n[7levia] OK: ${path.basename(inputPath)} -> ${path.basename(outPath)} (${elapsed} ms)`);
      console.log(`  Audio  : AAC-LC ${info.sampleRate} Hz ${ch} | Status: ${label}`);
      console.log(`  Size   : ${formatMB(info.inputSize)} -> ${formatMB(info.outputSize)}`);
    } catch (err) {
      failed++;
      console.error(`\n[7levia] FAILED: ${path.basename(inputPath)} -> ${err.message}`);
    }
  }

  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(`[7levia] ERROR: ${err.message}`);
  process.exit(1);
});
