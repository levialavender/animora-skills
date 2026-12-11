#!/usr/bin/env node
/**
 * Shared Animora skill entry point for Levia Bypass (Quality + FPS MP4 Bypass).
 * Resolves the bundled core/cli.mjs relatively so the skill is 100% portable across machines.
 * Credit: 7levia (@7levia on tiktok)
 */
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cliPath = path.join(__dirname, 'levia-bypass', 'core', 'cli.mjs');
await import(pathToFileURL(cliPath).href);
