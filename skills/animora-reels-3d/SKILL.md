---
name: animora-reels-3d
description: >-
  Use when the user invokes /animora-reels-3d or asks to create a new 3D Animora chibi/toy-toon
  vertical 9:16 anime-psychology video (TikTok/Shorts/Reels) using Three.js and Remotion — including
  prompts like "bikin episode Animora 3D baru", "buatkan video Animora 3D tentang [anime/topik]", or
  converting an Animora storyboard into Stylized 3D Chibi / Toy-Toon Diorama animation.
---

# Animora Reels 3D — Stylized 3D Chibi / Toy-Toon Vertical Video Pipeline

## Overview

Produce `1080×1920` (`9:16`, `30fps`) Animora anime-psychology vertical videos in **Stylized 3D Chibi / Toy-Toon Diorama v2.0** style (sculpted Nendoroid chibi heads & plump cheeks, 5-step hue-shifted anime cel-shading + Fresnel rim + glossy hair angel-ring highlights, ultra-crisp 1024px sRGB Kyoto-Animation jewel-eye face textures, curved parametric 3D hair ribbons & seamless back curtains, 2-segment articulated limbs with biomechanical knee/ankle/elbow walk cycles, sculpted 3D pleated skirts & tailored outfits, 3-point studio lighting + `PCFShadowMap`, cinematic 3D camera choreography) using **Three.js r186** (`three@0.186.1`) + **`@remotion/three`** + **`@react-three/fiber@^8`**, opened by a dedicated **1-frame Thumbnail Cover at Frame 0**, synced word-for-word to Indonesian voiceover from Frame 1, scored with auto-ducked 3-act felt-piano BGM + studio-safe SFX, finished with the signature lowercase **`animora`** serif outro + `+ FOLLOW` CTA, and exported directly as a loudness-mastered, **Levia Bypass**-patched upload-ready MP4 (no unpatched clean master kept unless explicitly requested).

- For **2D bold-outline vector** mode instead of 3D, use the companion **`animora-reels`** skill.
- Always follow the installed **`threejs-*`** skills (`threejs-fundamentals`, `threejs-materials`, `threejs-lighting`, `threejs-geometry`, `threejs-textures`, `threejs-shaders`, `threejs-react-three-fiber`) for Three.js r186 correctness.
- Reuse VO alignment (`align_vo.py`), studio-safe audio synthesis (`audio_engine.py`), and bundled **Levia Bypass** (`levia_bypass.mjs`) directly from the sibling `animora-reels/scripts/` directory (`$HOME/.gemini/config/skills/animora-reels/scripts/`). Always run bundled scripts through their interpreter (`python`, `powershell`, `node`), never by bare path.

---

## Gate 1 — Mandatory Pre-Execution Confirmation (STOP Before Coding)

**NEVER write project files, generate audio, or start rendering before confirming ALL items below with the user (reply in Indonesian by default):**

1. **Frame 0 Thumbnail Khusus (Default: ON)**:
   - Dedicate **Frame 0 (`1/30 detik` pertama video)** purely as a stop-the-scroll **3D Cover Thumbnail** so TikTok/Reels/Shorts auto-pick or scrub cleanly to Frame 0.
   - **Title Rule**: Display ONLY the **full video title** (NEVER put episode numbers like *"Episode 04"* unless explicitly requested), styled bold in the upper ~30% open zone with 1–2 keyword accent glows over a curated 3D hero cover diorama.
   - Confirm whether to include the subtle bottom lowercase serif **`animora`** watermark (default: ON) and propose the 3D hero cover composition.
   - ZERO `DynamicCaption`, ZERO `ScreenTitle`, ZERO whip-pan blur on Frame 0; actual video scenes, captions, and audio begin cleanly at **Frame 1 (`VO_START_FRAME = 1`)**.
2. **Storyboard & Anime Referensi**:
   - Ensure you have the episode's storyboard/script AND which anime/characters appear. If the user only gives a topic/anime without a storyboard yet, offer to draft the storyboard/script first before entering production.
   - **Always research canonical anime character appearances via `search_web` BEFORE sculpting 3D models** (exact hair color/length/bangs, eye color, uniform type — sailor/blazer/open jacket/casual, and iconic accessories like ribbons, ahoge, halos, props). Never guess anime details from memory alone.
   - Present the adapted **3D Chibi / Toy-Toon Diorama** visual blueprint for every character & 3D environment to the user.
3. **Voiceover Audio**:
   - Ensure the user's VO file (`.mp3`/`.wav`/`.m4a`) is provided (if missing, ask the user for it before building timeline/scenes).
   - Inspect exact duration with `ffprobe` and map scenes to **`1 frame Thumbnail` + real VO duration + `~3.8s` outro breathing room** (always sync to real VO timestamps).
4. **3D Visual Style & Palette** *(default: Style #1 Toy-Toon Diorama + Mode 2A)*:
   - Confirm **Style #1 (Stylized 3D Chibi / Toy-Toon Diorama)** with pastel canonical anime characters/rooms + Animora `#8B5CF6` purple & lavender identity (or dark thriller/moody Mode 2A variant if the storyboard calls for it, while keeping shadows readable).
5. **Screen Titles & Captions** *(default: Bahasa Indonesia)*:
   - Confirm natural Bahasa Indonesia screen titles + CurioVault dynamic word-by-word captions (`Fredoka` 700 white + `#1E1B24` outline + `#C4B5FD` purple highlight).
6. **BGM, SFX, Outro & Levia Bypass**:
   - Confirm synthesizing 3-act felt-piano BGM + studio-safe SFX via `animora-reels/scripts/audio_engine.py` (default) vs user-supplied BGM.
   - Default outro is the signature **`animor` + italic lavender `a`** (`Cormorant Garamond` 600) lowercase serif wordmark + balanced 2-line follow CTA (`+ FOLLOW` pill).
   - Final render outputs **ONLY** the upload-ready **Levia Bypass**-patched `out/<slug>_3d_bypass.mp4` (built-in Quality + FPS bypass with `@7levia on tiktok` metadata credit; intermediate clean master is deleted automatically unless user explicitly requests keeping both).

**Wait for explicit user confirmation before entering Production.**

---

## Production Pipeline

### Step 1 — Scaffold 3D Episode Workspace (Zero `npm install` Wait)

Scaffold from the bundled 3D template (automatically junctions `d:\code\animora\node_modules` which already includes `three@0.186.1`, `@remotion/three`, `@react-three/fiber@^8`, `@types/three`, and `remotion`):

```powershell
powershell -File "$HOME\.gemini\config\skills\animora-reels-3d\scripts\scaffold_episode_3d.ps1" -TargetDir "<episode-dir>"
```

Default episode path if user doesn't specify one: `d:\code\animora\episodes\ep<NN>_<slug>_3d`.

### Step 2 — Extract Word-Level Voiceover Timestamps

Copy the user's VO into `<episode-dir>\public\audio\vo.mp3` and align every word with the shared script (pipes `ffmpeg` PCM directly into `faster_whisper` to avoid PyAV `metadata_errors`):

```powershell
python "$HOME\.gemini\config\skills\animora-reels\scripts\align_vo.py" "<episode-dir>\public\audio\vo.mp3" -o "<episode-dir>\out\vo_words.json" --lang id
```

Pass `--prompt-file "<script.txt>"` (and optionally `--model small` for anime names). Fix any ASR typos manually in `src/data/timeline.ts` while preserving millisecond timestamps.

### Step 3 — Build 3D Characters, Frame 0 Thumbnail, 3D Scenes & Single-`<ThreeCanvas>` Composition

Consult [references/3d-visual-and-rig-spec.md](./references/3d-visual-and-rig-spec.md) and build inside `<episode-dir>\src\`:
- **`src/data/timeline.ts`**:
  - Export `VO_START_FRAME = 1`, `SCENES.thumb = { from: 0, duration: 1 }`, `SCENES.s1 = { from: 1, ... }`, and `TOTAL_FRAMES = 1 + Math.round((voDuration + 3.8) * 30)`.
  - Keep `CAPTIONS` timestamps in **VO-relative seconds (`0.00s..voEnd`)** directly from `vo_words.json` — wrapping `<DynamicCaption>` inside `<Sequence from={VO_START_FRAME}>` aligns them 1:1 automatically!
- **`src/three/Characters3D.tsx`**: Build each anime character using **`ChibiShell3D`** + sculpted outfit presets (`SailorUniform3D` with true 3D pleated skirt & puffy bow, `BlazerUniform3D` with beveled 3D necktie, `OpenJacketUniform3D` curved wrap shell, `WinterCoat3D`, `CasualSweater3D`) from `ChibiPrimitives3D.tsx`, and sculpted curved hair builders (`SculptedHairBase3D`, `LayeredBangs3D`, `LayeredBackHair3D`, `CurvedHairStrand3D`, `CurvedAhoge3D`, `SculptedRibbonBow3D`) from `HairSculpt3D.tsx`:
  - **CRITICAL Sculpted Hair & Shading Invariant (v2.0)**: ALWAYS use `useToonMat(hex, ghostTint, opacity, undefined, 0, 'hair')` for hair materials (enables glossy anime "angel-ring" crown highlights & hue-shifted cel shadows!) and pass `browColor` to `ChibiShell3D` so eyebrows harmonize with the character's hair. NEVER use stiff raw `ConeGeometry` bangs or flat full spheres — compose hair with `SculptedHairBase3D` + `LayeredBangs3D` + `LayeredBackHair3D` (continuous sculpted back curtain eliminating rear-view gaps!) + custom `CurvedHairStrand3D` / `CurvedAhoge3D`. Keep back hair cleanly behind torso (`z <= -0.22`).
  - **CRITICAL LatheGeometry Winding Invariant**: Any custom `THREE.LatheGeometry` profile MUST order its `Vector2` points strictly from **bottom (`-Y`) to top (`+Y`)**; top-to-bottom ordering flips all normals inward and makes torsos see-through!
  - **CRITICAL Articulated Walk & Pose Invariant**: `ChibiShell3D` provides full 2-segment limbs (hip → thigh → knee → calf → ankle → sculpted shoe; shoulder → upper arm → elbow → forearm → sculpted thumb-hand) with a deterministic biomechanical walk cycle (double-peaked knee flexion, heel-strike/toe-off ankle pitch, pelvic bounce/sway, spine counter-twist, delayed elbow swing) and true 90°-knee seated poses.
  - **CRITICAL Aura Invariant**: `ChibiShell3D` renders `aura={true}` as a soft backlit radial glow + delicate halo rings — **NEVER** enclose characters in a hard opaque Fresnel egg sphere.
- **`src/three/scenes/Scene00Thumbnail3D.tsx`** *(Frame 0 ONLY)*:
  - Curated 3D hero cover composition leaving the top ~32% clean/dark for the bold video title (`<ThumbnailOverlay />` from `Overlays.tsx`). Ensure zero floating props or overlapping limbs cross character faces.
- **`src/three/scenes/Scene01..N_3D.tsx`**:
  - Every scene receives `frame: number` (local scene frame) and is **100% deterministic** (NEVER accumulate `useFrame` delta!).
  - **CRITICAL Backdrop Invariant**: Set background & fog with `<SceneBackdrop color="..." />` from `PropsAndEnvs3D.tsx` — **NEVER** put `<color attach="background" />` inside a child `<group>` (leaves background black!).
  - **CRITICAL Camera & Framing Invariant**: Use `<CameraRig position={[x, y, z]} lookAt={[tx, ty, tz]} fov={44} />`. Account for vertical 9:16 frustum (`visibleWidth = 0.5625 * visibleHeight`), keep feet grounded cleanly above `DynamicCaption` (`bottom: 245px`), and prevent foreground heads from blocking background TVs or rear characters (elevate rear center character or TV when needed!).
  - Use `compactInsideFrame={true}` on `SchoolHallway3D` (or bound diorama widths) whenever zooming out into a framed monitor bezel so scenery never overflows the bezel.
  - Keep night/TV-off/dark-thriller scenes readable with soft cool moonlight fill (`hemisphereLight` ~0.64–0.78 + directional rim ~0.92–1.2).
- **`src/three/MainVideo3D.tsx`**:
  - Load `Fredoka`, `Plus Jakarta Sans`, and `Cormorant Garamond` (normal + italic) via `@remotion/google-fonts`.
  - Wrap `<Audio>` layers (`vo.mp3`, `bgm.wav`, `sfx.wav`) AND `<DynamicCaption captions={CAPTIONS} />` inside `<Sequence from={VO_START_FRAME} durationInFrames={TOTAL_FRAMES - VO_START_FRAME}>` (hide `DynamicCaption` on Frame 0 and during Outro!).
  - Mount **ONE persistent `<ThreeCanvas>`** (`shadows="percentage"`, `dpr={1}`, `gl={{ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.06 }}`) switching `frame === 0` (`Scene00Thumbnail3D`) and `Scene01..N_3D` cleanly by `frame`. Guard whip-pan blur with `if (frame <= 1) return {};` so Frame 0 and Frame 1 stay tack-sharp.
  - Render `<ThumbnailOverlay />` ONLY when `frame === 0`, and wrap each scene's 2D HUD (`ScreenTitle`, pills, `AnimoraOutro`) inside `<Sequence from={SCENES.sN.from} durationInFrames={SCENES.sN.duration}>`.
- **`src/three/CharacterSheet3D.tsx`**: 1400×720 3D studio lineup showcase (`CharacterLineup3D`) displaying all episode 3D chibi characters side-by-side (keep background props strictly behind `z <= -1.9` so legs are unobstructed).
- **`src/Root.tsx`**: Export `RemotionRoot` registering `<Composition id="AnimoraEpisode3D" ... />` (`1080×1920`, `30fps`, `TOTAL_FRAMES`) and `<Still id="CharacterLineup3D" ... />` (`1400×720`).

### Step 4 — Generate 3-Act BGM & Studio-Safe SFX

Write `<episode-dir>\scripts\generate_audio.py` importing from `$HOME\.gemini\config\skills\animora-reels\scripts\audio_engine.py`:
- Set audio duration to `(TOTAL_FRAMES - VO_START_FRAME) / 30` seconds (matching `<Sequence from={1}>` 1:1 with `vo.mp3`).
- Score 3-act felt-piano + warm stereo pad BGM auto-ducked against `public/audio/vo.mp3` via `compute_vo_ducking_curve()`.
- Use ONLY verified studio-safe SFX (`sfx_whoosh()`, `sfx_tv_glitch()`, `sfx_line_draw()`, `sfx_pop()`, `sfx_chime()`, `sfx_footstep()`, `sfx_freeze()`, `sfx_shimmer()`, `sfx_heartbeat()`, `sfx_soft_impact()`).
- Run `python scripts/generate_audio.py`, **listen directly to `public/audio/sfx.wav` and `public/audio/bgm.wav` via `read_file`**, and check `volumedetect` on `vo.mp3` vs `bgm.wav` so `bgm.wav` sits ~5–8 dB quieter than `vo.mp3` (ElevenLabs VOs can be ~`-30 dB` mean — scale BGM gain down to `0.35–0.42` if needed so speech always dominates cleanly!).

---

## Gate 2 — 3D Visual Preview QA & User Approval (STOP Before Full MP4 Render)

1. Run TypeScript check: `npx tsc --noEmit` (must exit 0).
2. Render `CharacterLineup3D` + **Frame 0 Thumbnail** + 10–11 key frames across all scenes via Chrome ANGLE WebGL (ALWAYS include `0` as the first frame!):
   ```powershell
   node scripts/render_preview_3d.mjs --comp AnimoraEpisode3D --lineup CharacterLineup3D --gl angle --frames "0,<scene-keyframes...>"
   ```
3. **Self-QA BEFORE showing the user**: Open `out/character_lineup_3d.png`, `out/preview_3d/kf_01_f0.jpg` (full-res Frame 0 Thumbnail!), and `out/preview_contact_sheet_3d.jpg` with `read_file` and verify:
   - **Frame 0 Thumbnail**: Exact video title (no episode number), clean readability scrim, zero overlap over character faces/props, subtle `animora` watermark (if enabled), zero caption/HUD bleed.
   - **Characters**: Big Nendoroid eyes sit naturally on lower-mid face (hair dome stops cleanly ABOVE brows — never covering eyes!). Sculpted hair bangs emerge seamlessly from the dome (no bulbous blobs, no protruding contrasting cone bases). Back-view hair has no dark self-shadow ring. Shoulders join torsos cleanly; auras use soft backlit radial glow (no hard egg capsule or hard square glow plane). Seated/crouched characters touch seat/pedestal cleanly without hovering.
   - **Scenes**: Every scene has the intended background color (`<SceneBackdrop />` working — no accidental black sky on bright scenes!). Foreground characters/props never cover TVs or rear characters; wide multi-character shots fit inside 9:16 horizontal bounds; floating sparkles stay below `ScreenTitle`; captions sit below feet.
   - Fix any defects and re-render preview until clean.
4. Copy `character_lineup_3d.png`, `out/preview_3d/kf_01_f0.jpg` (as `thumbnail_frame0_3d.jpg`), and `preview_contact_sheet_3d.jpg` into the conversation's artifact directory, publish `preview_sheet_3d.md` (`UserFacing: true`, `RequestFeedback: true`), and **STOP for user approval** before rendering the full MP4 *(unless the user explicitly opted out of preview review in advance)*.

---

## Step 5 — Final WebGL Render, Loudness Mastering, Levia Bypass & Verification

After user approves:

```powershell
$ErrorActionPreference = 'Stop'
npx remotion render src/index.ts AnimoraEpisode3D out/<slug>_3d_raw.mp4 --codec=h264 --crf=18 --pixel-format=yuv420p --audio-bitrate=192k --gl=angle --concurrency=2 --browser-executable="C:\Program Files\Google\Chrome\Application\chrome.exe"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
ffmpeg -y -i out/<slug>_3d_raw.mp4 -c:v copy -af "loudnorm=I=-15:TP=-1.0:LRA=9" -c:a aac -ar 48000 -b:a 192k -movflags +faststart out/<slug>_3d.mp4 -loglevel error
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Remove-Item out/<slug>_3d_raw.mp4 -Force
node "$HOME\.gemini\config\skills\animora-reels\scripts\levia_bypass.mjs" "out/<slug>_3d.mp4"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Remove-Item out/<slug>_3d.mp4 -Force
```

*(`levia_bypass.mjs` automatically outputs `out/<slug>_3d_bypass.mp4` with two-LFE PCE Quality + FPS bypass and `@7levia on tiktok` comment metadata. Default policy: keep **ONLY** `out/<slug>_3d_bypass.mp4` and delete intermediate `_raw` / unpatched master files unless the user explicitly asks to keep both. **ALWAYS run `levia_bypass.mjs` LAST — NEVER re-mux with FFmpeg after patching!**)*

**Verify before delivering (evidence before assertions):**
1. Run `ffprobe -v error -show_entries format=duration,size,bit_rate -show_entries format_tags=comment -show_entries stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate,channels -of default=noprint_wrappers=1 "out/<slug>_3d_bypass.mp4"` to confirm `1080×1920`, `30fps`, `h264`, `aac 48kHz stereo`, exact duration, non-zero size, `TAG:comment=@7levia on tiktok`, and confirm no leftover unpatched master MP4 remains in `out/`.
2. Run `cmd /c "ffmpeg -t <dur_minus_0.5s> -i out/<slug>_3d_bypass.mp4 -af volumedetect -f null NUL 2>&1" | Select-String "mean_volume|max_volume"` (trimming `0.5s` before the final 4-sample bypass tail so `volumedetect` prints cleanly!) to confirm TikTok/Shorts loudness (`-16` to `-17.8 dB` mean, `-0.8` to `-1.5 dB` peak, zero clipping).
3. Confirm `[7levia] OK: ... | Status: Bypass applied` from `levia_bypass.mjs` stdout.
4. Extract and visually inspect via `read_file` directly from `out/<slug>_3d_bypass.mp4`:
   - **Frame 0 (`-vf "select=eq(n\,0)"`)** — confirm dedicated Thumbnail Cover with zero captions!
   - **Frame 1 (`-vf "select=eq(n\,1)"`)** — confirm clean transition into Scene 01!
   - **1 mid-video 3D scene frame + 1 outro frame**.

---

## Common 3D Mistakes to Avoid

| Mistake | Fix |
|---|---|
| Full `<sphereGeometry>` hair dome swallows character eyes | Use upper crown hemisphere (`thetaLength = Math.PI * 0.46`) + separate back nape shell (`castShadow={false}`) + tucked `HairSpike` bangs matching dome color |
| `<color attach="background" />` inside a child `<group>` leaves sky pitch-black | Always use `<SceneBackdrop color="..." />` (`useThree().scene.background`) |
| Multiple `<ThreeCanvas>` across `<Sequence>`s cause blank frames or slow renders | Mount ONE persistent `<ThreeCanvas>` and switch scenes by `frame` |
| `useFrame` delta animation drifts when Remotion seeks or renders in parallel | Drive 100% of animation & camera deterministically from `frame` + `<CameraRig />` |
| Audio or captions bleed onto Frame 0 Thumbnail | Wrap `<Audio>` & `<DynamicCaption>` in `<Sequence from={VO_START_FRAME}>` (`VO_START_FRAME = 1`) and guard whip-pan `if (frame <= 1) return {};` |
| Re-muxing with FFmpeg after `levia_bypass.mjs` destroys the bypass patch | Always run `levia_bypass.mjs` as the **FINAL** step after `ffmpeg loudnorm` |
| Quiet ElevenLabs VO (`-30 dB`) gets drowned by default BGM | Compare `vo.mp3` vs `bgm.wav` with `volumedetect` so BGM sits ~5–8 dB quieter than VO before final `loudnorm` |
| Hard Fresnel egg sphere or solid glow rectangle ruins silhouettes | Use soft additive radial glow texture (`getSoftAuraTexture()` / `getCrimsonAuraTexture()`) |
| High WebGL concurrency exhausts GPU VRAM during full render | Render with `--gl=angle --concurrency=2` on Chrome |
| Dark/TV-off room becomes unreadable pitch-black | Keep cool moonlight `hemisphereLight` (~0.64–0.78) + directional rim (~0.92–1.2) |
| High-pitched whip-pan or startling TV glitch SFX | Always reuse `animora-reels/scripts/audio_engine.py` (`sfx_whoosh()`, `sfx_tv_glitch()`) |
| Plain untextured `<planeGeometry>` sunbeams create harsh rectangular white/blue slashes | Always texture volumetric light shafts with a 4-edge feathered alpha `CanvasTexture` fading to `0` on all 4 edges |
| `aura={true}` additive glow behind blonde/light-haired characters blows out cel hair shading in golden-hour shots | Disable `aura={true}` on bright golden-hour shots for light-haired characters and keep key directional light `~1.45–1.55` |
