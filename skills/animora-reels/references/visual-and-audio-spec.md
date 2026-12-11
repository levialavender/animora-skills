# Animora Reels — Visual, Character & Audio Specification

## 1. Visual Identity & Color System (Default Mode 2A)

- **Canvas**: `1080 × 1920` (9:16 vertical), `30 fps`, H.264 `yuv420p`, `crf=18`.
- **Line Art**: Uniform dark charcoal-ink outlines `#1E1B24` (`strokeWidth: 4.5–5.5` on characters/props, `strokeLinecap="round"`, `strokeLinejoin="round"`).
- **Color Blend**:
  - Characters & environments use **soft pastel cel fills** inspired by CurioVault so anime hair/uniforms are instantly recognizable.
  - Brand accent, glows, UI cards, arrows, particles, and subtitle keyword highlights anchor on **Animora Purple `#8B5CF6`**, **Lavender `#C4B5FD` / `#DDD6FE` / `#EDE9FE`**, and deep atmospheric night bases **`#171326` / `#0D0A14`**.

## 2. Dedicated 1-Frame Thumbnail Cover Architecture (Frame 0)

- **Frame 0 (`SCENES.thumb = { from: 0, duration: 1 }`)**: Renders `Scene00Thumbnail` + `<ThumbnailOverlay />` from `Overlays.tsx`.
  - **Content Rule**: Pure full **video title only** (NEVER episode numbers like *"Episode 04"*), upper ~30–32% open top zone with gradient scrim, bold `Fredoka` 700 typography (`66–74px`, stroke `13px #161122`, 1–2 glowing keyword accents), luminous divider line, curated 2D hero illustration below, and optional subtle bottom lowercase serif **`animor` + italic lavender `a`** watermark (`64px`, `bottom: 94px`).
  - **Isolation Rule**: ZERO `DynamicCaption`, ZERO `ScreenTitle`, ZERO `WhipWrapper` on Frame 0 (and omit `whipIn` on Scene 01 so Frame 1 is sharp).
- **Frame 1+ (`VO_START_FRAME = 1`)**: Wrap `<Audio>` (`vo.mp3`, `bgm.wav`, `sfx.wav`) and `<DynamicCaption captions={CAPTIONS} />` inside `<Sequence from={VO_START_FRAME} durationInFrames={TOTAL_FRAMES - VO_START_FRAME}>` so all millisecond timestamps from `vo_words.json` stay 1:1 aligned automatically!

## 3. Typography Stack

Load via `@remotion/google-fonts`:
- **`Fredoka` (600, 700)** — CurioVault-style dynamic word-by-word captions (`64px`, white `#FFFFFF` + `#C4B5FD` highlight, `-webkit-text-stroke: 11px #1E1B24`, `paintOrder: 'stroke fill'`), Frame 0 thumbnail title (`68px`), and bold top screen titles (`60px`, `#EDE9FE`).
- **`Plus Jakarta Sans` (500, 700, 800)** — Clean diagram pills, emotion tags, and the outro follow CTA (`30px`, `#DDD6FE`).
- **`Cormorant Garamond` (500, 600 normal & italic)** — Exclusive to the elegant lowercase **`animor` + italic lavender `a`** outro wordmark (`142px`) and Frame 0 thumbnail watermark (`64px`, `#FAF8FF` / `#C4B5FD`).

## 4. Character Rig Invariants (CurioVault × Anime Chibi/Stickman)

1. **SVG Paint Order (Enforced by `CharacterShell` in `CharacterPrimitives.tsx` — NEVER break this!)**:
   1. Contact ground shadow & optional ethereal aura (`aura={true}` uses `url(#characterAuraGrad)` — mount `<SharedDefs />` in every scene `<svg>`)
   2. `hairBack` prop — **MUST render BEFORE legs, arms, and torso** so long hair frames behind the uniform instead of covering it like a blanket!
   3. Legs (`renderStickLegs`: `strokeWidth=11` stick legs + rounded shoes / optional knee-high socks)
   4. Back arms (`renderStickArms`, unless `claspChest` or `reach`, which paint in front of torso)
   5. Torso / Uniform (`torsoFront` vs `torsoBack` props — back-view `walkAway` poses MUST use `torsoBack` showing back coat/sailor flap with NO front tie!)
   6. Front overlapping arms (`claspChest`, `reach`)
   7. Head (`r=53` pure white `#FFFFFF` circle + `renderFace` + `hairFront` prop for front view, or `headBack` prop for back view)
2. **10 Ready Expressions**: `neutral`, `happy`, `laugh`, `shocked`, `sad`, `teary`, `serious`, `thoughtful`, `gentleSmile`, `closedSmile`.
3. **9 Ready Poses**: `idle`, `walk`, `sit`, `wave`, `reach`, `handsHip`, `headDown`, `claspChest`, `walkAway`.
4. **Proportions & Safe Zones**:
   - Top title zone: `y = 140–300` (use explicit `\n` for balanced 2-line titles, zero orphan words).
   - Main character action stage: `y = 420–1490` (keep feet at `y <= 1500`).
   - Dynamic caption zone: `bottom: 245px` (`y ≈ 1560–1680`).
   - Sitting characters on couches MUST be positioned inside the seat cushion with backrest rendered BEFORE the character.

## 5. Transitions & Pacing

- Aim for a visual state change (pose swap, prop pop-in, zoom, cut, or whip-pan) every **2–3.5 seconds** — never leave a static image sitting for 6+ seconds.
- **Whip-Pan (`WhipWrapper`)**: 6-frame horizontal ease-out slide (`±520px`) + horizontal blur (`blurX * 0.45px`), paired with `sfx_whoosh()` (`70–780 Hz` pink noise + `55–95 Hz` sub body, `850 Hz` lowpass).
- **Freeze-Frame Zoom-Out**: Lock `animFrame = Math.min(frame, freezeAt)`, fire a brief 10-frame white flash + `sfx_freeze()`, then scale world `1.0 → 0.56` into a monitor bezel.
- **Emotional Outro**: Slow camera pull-back → dark purple rounded closing card (`ScreenTitle variant="card"` with perched lavender heart) → fade to `#0D0A14` → `AnimoraOutro` lowercase serif `animora` + balanced 2-line follow CTA (`+ FOLLOW` pill).

## 6. Audio Mastering, Render & Levia Bypass Commands

- **Audio Balance Check**: Run `volumedetect` on `vo.mp3` vs `bgm.wav` before final render so `bgm.wav` sits ~5–8 dB quieter than `vo.mp3` (handles quiet `-30 dB` ElevenLabs VOs cleanly before `loudnorm`).
- **Loudness Standard (TikTok / Shorts / Reels) + Levia Bypass (Bypass-Only Output Default)**:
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
  - Always run `levia_bypass.mjs` **LAST** (patches final 4 AAC samples inside the silent outro fade-out tail with two-LFE PCE + locks `©cmt` credit `@7levia on tiktok` without touching video frames; never re-mux with FFmpeg afterward!). Keep ONLY `out/<slug>_bypass.mp4` in `out/` unless the user explicitly asks to keep the unpatched master.
- Verify final output directly on `out/<slug>_bypass.mp4` via `ffprobe` (`1080×1920`, `30fps`, `h264`, `aac 48kHz stereo`, `TAG:comment=@7levia on tiktok`), `ffmpeg -t <dur_minus_0.5s> -i out/<slug>_bypass.mp4 -af volumedetect` (`mean_volume` `-16` to `-17.8 dB`, `max_volume` `-0.8` to `-1.5 dB`, no clipping — `-t` trims cleanly before the final 4-sample bypass tail), and visual inspection of **Frame 0 Thumbnail, Frame 1 Scene 01, 1 mid-scene frame, and 1 outro frame** via `read_file`.
