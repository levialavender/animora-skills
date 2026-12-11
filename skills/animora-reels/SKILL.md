---
name: animora-reels
description: >-
  Use when the user invokes /animora-reels or asks to create a new Animora 2D stickman/chibi
  anime-psychology vertical 9:16 video (TikTok/Shorts/Reels) from a storyboard, anime character
  references, and voiceover — including prompts like "bikin episode Animora baru", "buatkan video
  Animora tentang [anime/topik]", or remaking a story in Animora's CurioVault-inspired 2D vector style.
---

# Animora Reels — 2D Anime Stickman/Chibi Vertical Video Pipeline

## Overview

Produce `1080×1920` (`9:16`, `30fps`) Animora anime-psychology vertical videos in **CurioVault-inspired bold-outline 2D SVG vector puppet animation** using Remotion, opened by a dedicated **1-frame Thumbnail Cover at Frame 0**, synced word-for-word to the user's Indonesian voiceover from Frame 1, scored with auto-ducked 3-act felt-piano BGM + studio-safe SFX, finished with the signature lowercase **`animora`** serif outro + follow CTA, and exported directly as a loudness-mastered, **Levia Bypass**-patched upload-ready MP4 (no unpatched clean master kept unless explicitly requested).

All reusable scripts, audio synthesis primitives, bundled **Levia Bypass** (`levia_bypass.mjs`), and starter Remotion components live inside this skill folder (`$HOME/.gemini/config/skills/animora-reels/`). Always run bundled scripts through their interpreter (`python`, `powershell`, `node`), never by bare path.

> For **Stylized 3D Chibi / Toy-Toon Diorama** mode using Three.js r186 + `@remotion/three`, use the companion **`animora-reels-3d`** skill instead.

---

## Gate 1 — Mandatory Pre-Execution Confirmation (STOP Before Coding)

**NEVER write project files, generate audio, or start rendering before confirming ALL items below with the user (reply in Indonesian by default):**

1. **Frame 0 Thumbnail Khusus (Default: ON)**:
   - Dedicate **Frame 0 (`1/30 detik` pertama video)** purely as a stop-the-scroll **2D Cover Thumbnail** so TikTok/Reels/Shorts auto-pick or scrub cleanly to Frame 0.
   - **Title Rule**: Display ONLY the **full video title** (NEVER put episode numbers like *"Episode 04"* unless explicitly requested), styled bold in the upper ~30% open zone with 1–2 keyword accent glows over a curated 2D hero illustration (`Scene00Thumbnail.tsx` + `<ThumbnailOverlay />`).
   - Confirm whether to include the subtle bottom lowercase serif **`animora`** watermark (default: ON) and propose the cover composition.
   - ZERO `DynamicCaption`, ZERO `ScreenTitle`, ZERO whip-pan blur on Frame 0; actual video scenes, captions, and audio begin cleanly at **Frame 1 (`VO_START_FRAME = 1`)**.
2. **Storyboard & Anime Referensi**:
   - Ensure you have the episode's storyboard/script AND which anime/characters appear. If the user only provides a topic/anime without a storyboard yet, offer to draft the storyboard/script first before entering production.
   - **Always research canonical anime character appearances via `search_web` BEFORE proposing designs** (exact hair color/style, eye color, uniform, and iconic accessories — e.g. ribbons, open jackets, inner shirts, scars, props). Never guess anime details from memory alone.
   - Present the adapted CurioVault-style 2D stickman/chibi visual blueprint for every character to the user.
3. **Voiceover Audio**:
   - Ensure the user's VO file (`.mp3`/`.wav`/`.m4a`) is provided (if missing, ask the user for it before building timeline/scenes).
   - Inspect exact duration with `ffprobe` and show how the scenes map to **`1 frame Thumbnail` + real VO duration + `~3.8s` outro breathing room** (always sync to real VO timestamps, not rough storyboard draft numbers).
4. **Color Palette & Style** *(default: Mode 2A)*:
   - Confirm **Mode 2A (Pastel CurioVault full-color characters/backgrounds + Animora `#8B5CF6` purple & lavender identity)** vs monochrome B&W + purple only.
5. **Screen Titles & Captions** *(default: Bahasa Indonesia)*:
   - Confirm whether storyboard screen titles are translated to natural Bahasa Indonesia (default) + CurioVault dynamic word-by-word captions (`Fredoka` 700 white + `#1E1B24` outline + `#C4B5FD` purple keyword highlight).
6. **BGM, SFX, Outro & Levia Bypass**:
   - Confirm whether to synthesize 3-act felt-piano BGM + synced SFX via `scripts/audio_engine.py` (default) or mix a user-supplied BGM file.
   - Default outro is the signature **`animor` + italic lavender `a`** (`Cormorant Garamond` 600) lowercase serif wordmark + balanced 2-line follow CTA (`ctaLine1`/`ctaLine2` optional overrides on `AnimoraOutro`, `+ FOLLOW` pill).
   - Final render outputs **ONLY** the upload-ready **Levia Bypass**-patched `out/<slug>_bypass.mp4` (built-in Quality + FPS bypass with `@7levia on tiktok` metadata credit; intermediate clean master is deleted automatically unless user explicitly requests keeping both).

**Wait for explicit user confirmation before entering Production.**

---

## Production Pipeline

### Step 1 — Scaffold Episode Workspace (Zero `npm install` Wait)

Scaffold from the bundled template (automatically creates a directory junction to `d:\code\animora\node_modules` when available):

```powershell
powershell -File "$HOME\.gemini\config\skills\animora-reels\scripts\scaffold_episode.ps1" -TargetDir "<episode-dir>"
```

Default episode path if user doesn't specify one: `d:\code\animora\episodes\ep<NN>_<slug>`.

### Step 2 — Extract Word-Level Voiceover Timestamps

Copy the user's VO into `<episode-dir>\public\audio\vo.mp3` and align every word using the bundled script (which pipes `ffmpeg` PCM directly into `faster_whisper` to avoid PyAV `metadata_errors`):

```powershell
python "$HOME\.gemini\config\skills\animora-reels\scripts\align_vo.py" "<episode-dir>\public\audio\vo.mp3" -o "<episode-dir>\out\vo_words.json" --lang id
```

Pass `--prompt-file "<script.txt>"` (and optionally `--model small` if anime names need higher ASR accuracy) so Indonesian/anime terms align cleanly. Fix any ASR typos manually in `src/data/timeline.ts` while preserving the exact millisecond timestamps.

### Step 3 — Build Episode Characters, Frame 0 Thumbnail, Scenes & Timeline

Consult [references/visual-and-audio-spec.md](./references/visual-and-audio-spec.md) and build inside `<episode-dir>\src\`:
- **`src/data/timeline.ts`**:
  - Export `VO_START_FRAME = 1`, `SCENES.thumb = { from: 0, duration: 1 }`, `SCENES.s1 = { from: 1, ... }`, and `TOTAL_FRAMES = 1 + Math.round((voDuration + 3.8) * 30)`.
  - Keep `CAPTIONS` timestamps in **VO-relative seconds (`0.00s..voEnd`)** directly from `vo_words.json` — wrapping `<DynamicCaption>` inside `<Sequence from={VO_START_FRAME}>` aligns them 1:1 automatically!
- **`src/components/Characters.tsx`**: Build each anime character using `CharacterShell` from `CharacterPrimitives.tsx` (mount `<SharedDefs />` from `Backgrounds.tsx` inside each scene `<svg>` so aura/glow gradients resolve).
  - **CRITICAL Layer Invariant**: Pass long back hair in `hairBack` (rendered **behind** legs, arms, and torso) — NEVER render back hair inside the head group on top of the uniform.
  - **CRITICAL Back-View Invariant**: `torsoBack` MUST show the back of the coat/sailor collar with NO front tie or front shirt buttons.
  - **Seated Pose Invariant**: Render sofa backrest BEHIND the character and nestle the character onto the seat cushion.
- **`src/scenes/Scene00Thumbnail.tsx`** *(Frame 0 ONLY)*:
  - Curated 2D hero cover scene leaving the upper ~30% clean for `<ThumbnailOverlay />` from `Overlays.tsx` (full video title, zero episode numbers, optional subtle bottom `animora` watermark). No `WhipWrapper`, no `ScreenTitle`, no captions.
- **`src/scenes/Scene01..N.tsx`**:
  - Use `WhipWrapper` (`whipIn`/`whipOut` horizontal motion-blur transitions — omit `whipIn` on `Scene01` so Frame 1 starts tack-sharp right after Frame 0 Thumbnail!), `ScreenTitle` (use explicit `\n` for balanced 2-line wraps — no single orphan word on line 2), and `AnimoraOutro` on the final scene.
  - Change visual state (pose, expression, prop pop-in, zoom, cut, or transition) every **2–3.5 seconds** so the screen never feels static.
  - Keep character feet at `y <= 1500` so `DynamicCaption` (`bottom: 245px`) never cuts across faces or awkwardly slices legs.
- **`src/CharacterSheet.tsx`**: Create the lineup view (`CharacterLineup`, `1400×720`) showing all episode characters side-by-side with names & traits.
- **`src/MainVideo.tsx`**: Load `Fredoka` (600, 700), `Plus Jakarta Sans` (500, 700, 800), and `Cormorant Garamond` (500, 600 normal + italic) via `@remotion/google-fonts`. Mount `<Sequence from={0} durationInFrames={1}>` for `Scene00Thumbnail` + `<ThumbnailOverlay />`. Wrap `<Audio>` (`vo.mp3`, `bgm.wav`, `sfx.wav`) and `<DynamicCaption captions={CAPTIONS} />` inside `<Sequence from={VO_START_FRAME} durationInFrames={TOTAL_FRAMES - VO_START_FRAME}>` (hide captions during Outro!). Sequence `Scene01..N` starting from `SCENES.s1.from` (`1`).
- **`src/Root.tsx`**: Export `RemotionRoot` (imported by `src/index.ts`) registering `<Composition id="AnimoraEpisode" ... />` (`1080×1920`, `30fps`, `TOTAL_FRAMES`) and `<Still id="CharacterLineup" ... />` (`1400×720`).

### Step 4 — Generate 3-Act BGM & Studio-Safe SFX

Write `<episode-dir>\scripts\generate_audio.py` importing from `$HOME\.gemini\config\skills\animora-reels\scripts\audio_engine.py`:
- Set audio duration to `(TOTAL_FRAMES - VO_START_FRAME) / 30` seconds (matching `<Sequence from={1}>` 1:1 with `vo.mp3`).
- Score **3-act felt-piano + warm stereo pad BGM** matched to the episode's emotional turns, auto-ducked against `public/audio/vo.mp3` via `compute_vo_ducking_curve()`.
- Use ONLY the verified SFX primitives in `audio_engine.py`:
  - `sfx_whoosh()` — deep warm pink-noise swoosh (`70–780 Hz` + sub body, `850 Hz` lowpass; **NEVER** use high-pitched sine sweeps!).
  - `sfx_tv_glitch()` — soft warm CRT power-off (`vol <= 0.14`, `<= 1400 Hz`, 18ms ramp-in; **NEVER** harsh white-noise jump scares or 2kHz+ whines!).
  - `sfx_line_draw()` — delicate filtered brush + muted glass plucks (**NEVER** cartoon slide-whistles!).
  - `sfx_pop()`, `sfx_chime()`, `sfx_footstep()`, `sfx_freeze()`, `sfx_shimmer()`, `sfx_heartbeat()`, `sfx_soft_impact()`.
- Run `python scripts/generate_audio.py`, **listen directly to `public/audio/sfx.wav` and `public/audio/bgm.wav` via `read_file`** to confirm zero harsh frequencies or startling spikes, and check `volumedetect` on `vo.mp3` vs `bgm.wav` so `bgm.wav` sits ~5–8 dB quieter than `vo.mp3` (handles quiet `-30 dB` ElevenLabs VOs cleanly!).

---

## Gate 2 — Visual Preview QA & User Approval (STOP Before Full MP4 Render)

1. Run TypeScript check: `npx tsc --noEmit` (must exit 0).
2. Render `CharacterLineup` + **Frame 0 Thumbnail** + 8–11 key scene frames stitched into `out/preview_contact_sheet.jpg` (ALWAYS include `0` as the first frame!):
   ```powershell
   node scripts/render_preview.mjs --comp AnimoraEpisode --lineup CharacterLineup --frames "0,<scene-keyframes...>"
   ```
3. **Self-QA BEFORE showing the user**: Open `out/character_lineup.png`, `out/preview/kf_01_f0.jpg` (full-res Frame 0 Thumbnail!), and `out/preview_contact_sheet.jpg` with `read_file` and verify:
   - **Frame 0 Thumbnail**: Exact video title (no episode number), zero overlap over character faces/props, subtle `animora` watermark (if enabled), zero captions/HUD bleed.
   - Hair back layers sit BEHIND uniforms/arms (zero ghost/blanket overlap).
   - Back-view characters show clean uniform backs (no front tie showing).
   - Diagrams, arrows, speech bubbles, titles, and captions have ZERO collisions or awkward orphan words.
   - Outro shows lowercase **`animora`** in `Cormorant Garamond` + balanced 2-line follow CTA.
   - Fix any defects and re-render preview until clean.
4. Copy `character_lineup.png`, `out/preview/kf_01_f0.jpg` (as `thumbnail_frame0.jpg`), and `preview_contact_sheet.jpg` into the conversation's artifact directory, publish a user-facing preview artifact (`preview_sheet.md` with `RequestFeedback: true`), and **STOP for user approval** before rendering the full MP4 *(unless the user explicitly opted out of preview review in advance)*.

---

## Step 5 — Final Render, Loudness Mastering, Levia Bypass & Verification

After user approves (`"gas render"` / Proceed):

```powershell
$ErrorActionPreference = 'Stop'
npx remotion render src/index.ts AnimoraEpisode out/<slug>_raw.mp4 --codec=h264 --crf=18 --pixel-format=yuv420p --audio-bitrate=192k --browser-executable="C:\Program Files\Google\Chrome\Application\chrome.exe"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
ffmpeg -y -i out/<slug>_raw.mp4 -c:v copy -af "loudnorm=I=-15:TP=-1.0:LRA=9" -c:a aac -ar 48000 -b:a 192k -movflags +faststart out/<slug>.mp4 -loglevel error
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Remove-Item out/<slug>_raw.mp4 -Force
node "$HOME\.gemini\config\skills\animora-reels\scripts\levia_bypass.mjs" "out/<slug>.mp4"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Remove-Item out/<slug>.mp4 -Force
```

*(`levia_bypass.mjs` automatically outputs `out/<slug>_bypass.mp4` with two-LFE PCE Quality + FPS bypass and `@7levia on tiktok` comment metadata. Default policy: keep **ONLY** `out/<slug>_bypass.mp4` and delete intermediate `_raw` / unpatched master files unless the user explicitly asks to keep both. **ALWAYS run `levia_bypass.mjs` LAST — NEVER re-mux with FFmpeg after patching!**)*

**Verify before delivering (evidence before assertions):**
1. Run `ffprobe -v error -show_entries format=duration,size,bit_rate -show_entries format_tags=comment -show_entries stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate,channels -of default=noprint_wrappers=1 "out/<slug>_bypass.mp4"` to confirm `1080×1920`, `30fps`, `h264`, `aac 48kHz stereo`, exact duration, non-zero size, `TAG:comment=@7levia on tiktok`, and confirm no leftover unpatched master MP4 remains in `out/`.
2. Run `cmd /c "ffmpeg -t <dur_minus_0.5s> -i out/<slug>_bypass.mp4 -af volumedetect -f null NUL 2>&1" | Select-String "mean_volume|max_volume"` (trimming `0.5s` before the final 4-sample bypass tail so `volumedetect` prints cleanly!) to confirm broadcast TikTok/Shorts loudness (~`-16` to `-17.8 dB` mean, `-0.8` to `-1.5 dB` peak, zero clipping).
3. Confirm `[7levia] OK: ... | Status: Bypass applied` from `levia_bypass.mjs` stdout.
4. Extract and visually inspect via `read_file` directly from `out/<slug>_bypass.mp4`:
   - **Frame 0 (`-vf "select=eq(n\,0)"`)** — confirm dedicated Thumbnail Cover with zero captions!
   - **Frame 1 (`-vf "select=eq(n\,1)"`)** — confirm clean transition into Scene 01!
   - **1 mid-video scene frame + 1 outro frame**.

---

## Common Mistakes to Avoid

| Mistake | Fix |
|---|---|
| Long anime back hair covers torso/uniform | Put back hair in `CharacterShell.hairBack` (paints before legs/arms/torso) |
| Audio or captions bleed onto Frame 0 Thumbnail | Wrap `<Audio>` & `<DynamicCaption>` in `<Sequence from={VO_START_FRAME}>` (`VO_START_FRAME = 1`) and disable `whipIn` on Scene 01 |
| Re-muxing with FFmpeg after `levia_bypass.mjs` destroys the bypass patch | Always run `levia_bypass.mjs` as the **FINAL** step after `ffmpeg loudnorm` |
| Quiet ElevenLabs VO (`-30 dB`) gets drowned by default BGM | Compare `vo.mp3` vs `bgm.wav` with `volumedetect` so BGM sits ~5–8 dB quieter than VO before final `loudnorm` |
| High-pitched whip-pan sounds like a breath/gasp | Always use `audio_engine.sfx_whoosh()` (bandpass pink noise + sub, lowpass 850Hz) |
| Startling loud TV glitch | Always use `audio_engine.sfx_tv_glitch()` (`vol <= 0.14`, 18ms ramp, lowpass 1400Hz) |
| `faster_whisper` crashes with `av.open() metadata_errors` | Always use bundled `scripts/align_vo.py` (`ffmpeg` raw f32le pipe → numpy array) |
| Final MP4 sounds quiet on mobile (`-27 dB`) | Always run the final `ffmpeg loudnorm=I=-15:TP=-1.0:LRA=9` + `-movflags +faststart` pass |
| Single orphan word on line 2 of screen title or CTA | Use explicit `\n` or `<br />` to balance 2-line typography symmetrically |
| Skipping character canon research | Always `search_web` canonical hair/eyes/uniform/accessories before drawing characters |
