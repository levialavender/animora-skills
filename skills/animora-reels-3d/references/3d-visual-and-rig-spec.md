# Animora Reels 3D — Visual, Chibi Rig, Camera & WebGL Render Spec

## 1. Visual Identity & Core 3D Style (Style #1: Toy-Toon / Nendoroid Diorama)

- **Canvas**: `1080 × 1920` (9:16 vertical), `30 fps`, H.264 `yuv420p`, `crf=18`.
- **Rendering Stack**: `three@0.186.1` + `@remotion/three` + `@react-three/fiber@^8.17.10` (React 18 compatible), obeying installed `threejs-*` skills (`threejs-fundamentals`, `threejs-materials`, `threejs-lighting`, `threejs-geometry`, `threejs-textures`, `threejs-shaders`, `threejs-react-three-fiber`).
- **Shading System (v2.0 Studio Anime Cel-Toon)**:
  - **5-step silky smooth-anime toon ramp**: `DataTexture` `new Uint8Array([116, 162, 206, 238, 255])` (`THREE.RedFormat`, `LinearFilter`, default `NoColorSpace`) via `createAnimeToonMaterial()` (`customProgramCacheKey: 'animora-anime-toon-v2'`).
  - **Per-Variant Anime Shader Enhancements** (`variant: 'cloth' | 'skin' | 'hair' | 'accent'`): hue-shifted shadows (rosy peach shadows on skin `#F5B8A8`, cool plum-violet shadows on cloth/hair — never muddy grey!), crisp view-space Fresnel studio rim highlight, velvety skin subsurface warmth, and glossy anime hair **"angel ring"** crown highlight band!
  - **Renderer Setup**: `shadows="percentage"` (uses `PCFShadowMap` without deprecation warning), `toneMapping: THREE.ACESFilmicToneMapping`, `toneMappingExposure: 1.06`, `antialias: true`, `preserveDrawingBuffer: true`, `dpr={1}`.
  - **Color System (Mode 2A)**: Pastel cel-shaded canonical anime characters & tactile miniature 3D rooms/environments anchored on **Animora Purple `#8B5CF6`**, **Lavender `#C4B5FD` / `#DDD6FE` / `#EDE9FE`**, and deep atmospheric night bases **`#171326` / `#0D0A14`**.

## 2. Dedicated 1-Frame Thumbnail Cover Architecture (Frame 0)

- **Frame 0 (`SCENES.thumb = { from: 0, duration: 1 }`)**: Renders `Scene00Thumbnail3D` inside the single persistent `<ThreeCanvas>` + `<ThumbnailOverlay />` from `Overlays.tsx`.
  - **Content Rule**: Pure full **video title only** (NEVER episode numbers like *"Episode 04"*), upper ~30–32% open sky with top gradient scrim, bold `Fredoka` 700 typography (`66–74px`, stroke `13px #161122`, 1–2 glowing keyword accents), luminous divider line, curated 3D hero diorama below, and optional subtle bottom lowercase serif **`animor` + italic lavender `a`** watermark (`64px`, `bottom: 94px`).
  - **Isolation Rule**: ZERO `DynamicCaption`, ZERO `ScreenTitle`, ZERO whip-pan blur (`if (frame <= 1) return {};`).
- **Frame 1+ (`VO_START_FRAME = 1`)**: Wrap `<Audio>` (`vo.mp3`, `bgm.wav`, `sfx.wav`) and `<DynamicCaption captions={CAPTIONS} />` inside `<Sequence from={VO_START_FRAME} durationInFrames={TOTAL_FRAMES - VO_START_FRAME}>` so all millisecond timestamps from `vo_words.json` stay 1:1 aligned with zero manual offset math!

## 3. Deterministic Single-`<ThreeCanvas>` Architecture (CRITICAL for Remotion)

- **ONE persistent `<ThreeCanvas>`** for the entire episode (`MainVideo3D.tsx`) switching Frame 0 Thumbnail and all episode scenes by Remotion `frame` — NEVER mount multiple `<ThreeCanvas>` components (prevents WebGL context churn & blank frames).
- **100% Frame-Driven Animation**: Drive all motion, walks, particles, camera positions, and shader uniforms deterministically from Remotion's `useCurrentFrame()` — **NEVER** accumulate `useFrame((_, delta) => ...)` state!
- **Synchronous Camera & Scene Backdrop**:
  - Always position the camera with `<CameraRig position={[x, y, z]} lookAt={[tx, ty, tz]} fov={44} />` (`useLayoutEffect` calling `camera.lookAt()` + `camera.updateMatrixWorld()`).
  - Always set root `scene.background` and `scene.fog` via `<SceneBackdrop color="..." fogNear={...} fogFar={...} />` — **NEVER** put `<color attach="background" />` inside a child `<group>` (in R3F that attaches to the group instead of `THREE.Scene`, causing black skies!).

## 4. Vertical 9:16 PerspectiveCamera Frustum & Safe Zones

For `1080 × 1920` (`aspect = 0.5625`) at `fov = 44°` (`tan(22°) ≈ 0.404`):
- `visibleHeight = 2 × distance × 0.404`
- `visibleWidth = 0.5625 × visibleHeight`
  - At `z = 6.5`: `visibleHeight ≈ 5.25`, `visibleWidth ≈ 2.95` (`x ∈ [-1.47, +1.47]`)
  - At `z = 7.5`: `visibleHeight ≈ 6.06`, `visibleWidth ≈ 3.41` (`x ∈ [-1.70, +1.70]`)
- **UI Safe Zones**:
  - Top `ScreenTitle`: upper ~18% (`y = 140–300px`). Clamp floating 3D sparkles/props below top title zone.
  - Bottom `DynamicCaption`: `bottom: 245px` (`y ≈ 1560–1680px`). Ground character feet at `y = 0` and aim `lookAt.y ≈ 1.4–1.6` so feet stay cleanly above captions!
  - Multi-character shots (2–4 characters): keep side-by-side characters within `|x| <= 1.0` at `z = 7.2` or stagger along Z (`z = -1.2`, `0`, `+1.2`), and elevate rear center character on a subtle dais if a foreground character stands center, guaranteeing ZERO head overlap!

## 5. Sculpted 3D Chibi Character Invariants v2.0 (`ChibiShell3D` + `HairSculpt3D` + `chibiGeometry`)

1. **Sculpted Nendoroid Head & 1024px Jewel-Eye Face (Feet planted at exact `y = 0.000`, height `~1.90` units)**:
   - Vertex-sculpted Nendoroid head (`getSculptedChibiHeadGeometry()` in warm luminous peach porcelain `#FFD8C2`): soft rounded cranium, plump adorable lower-mid cheeks, subtle refined eye plane, gentle chin taper, sculpted 3D anime ears with warm inner concha, and tiny subtle 3D nose relief.
   - **1024×1024 Kyoto-Animation Jewel-Eye Face Cap**: `getSculptedFaceCapGeometry()` conforms identically to `deformChibiHeadVertex()` at `+0.0085` clearance, textured by `getFaceTexture()` (`SRGBColorSpace`): clipped almond sclera with upper-lid cast shadow, multi-stop radiant jewel iris + lower bounce-light crescent + triple specular catchlights, sculpted tapered eyelashes with outer wing flicks, double-eyelid creases, **hair-matched tapered eyebrows** (`browColor`), soft airbrushed cheek blush, 5-frame smooth half-blink transitions, and 12 expressions (`neutral`, `gentleSmile`, `happy`, `laugh`, `closedSmile`, `sad`, `teary`, `shocked`, `serious`, `determined`, `smirk`, `thoughtful`).
2. **Sculpted Curved 3D Anime Hair (`HairSculpt3D.tsx`)**:
   - **Organic Crown & Nape (`SculptedHairBase3D`)**: Arched sculpted hairline with crown parting dimple (stops cleanly ABOVE eyebrows — never a flat bowl-cut hemisphere!) + seamless back nape shell (`castShadow={false}`).
   - **Parametric Curved Hair Locks (`CurvedHairStrand3D` / `LayeredBangs3D`)**: Catmull-Rom swept diamond-almond cross-sections with outward cel-shading spine ridges and sharp tapered tips hugging the forehead and cheeks naturally with gentle `frame`-driven sway — ZERO stiff raw `ConeGeometry` spikes!
   - **Continuous Sculpted Back Curtain (`LayeredBackHair3D`)**: Smooth cohesive sculpted back-hair mantle (`shortSpiky`, `bobInward`, `shoulderWavy`, `longFlowing`) tucked seamlessly into the upper crown (`y = +0.22`), eliminating separated tentacle gaps & zebra striping in back views!
   - **Hair Material**: ALWAYS use `useToonMat(hex, ghostTint, opacity, undefined, 0, 'hair')` for the glossy anime angel-ring highlight!
3. **Full 2-Segment Articulated Skeleton & Biomechanical Walk Cycle**:
   - **Arms**: Shoulder cap → seamless tangent-matched tapered upper sleeve → elbow joint (`exact radius match`, zero Michelin-Man bumps!) → tapered forearm → cuff rim → **sculpted Nendoroid hand with inner thumb** (`getSculptedHandGeometry`).
   - **Legs**: Hip joint tucked cleanly inside coat/skirt hem → seamless tapered thigh → knee joint → tapered calf + 3D rolled sock cuff torus → ankle joint → **sculpted 3D anime shoe** (`loafer`, `maryJane` with strap & buckle, or `sneaker`, flat outsole resting at exact `y = 0.000`).
   - **Biomechanical Walk Cycle (`computeWalkKinematics`)**: 100% deterministic from `frame` — double-peaked knee flexion (contact shock-absorb + deep graceful swing clearance), heel-strike → flat-stance → toe-off ankle pitch, grounded pelvic bounce (lowest at contact, highest at passing), lateral hip weight shift & roll, counter-twisting spine with subtle forward lean, opposite-phase arm swing with delayed elbow flexion, and delayed head/hair follow-through!
   - **Upgraded Poses**: All 10 poses (`idle`, `walk`, `walkAway`, `sit` with real 90° bent knees, `wave`, `reach`, `handsHip` with bent elbows on waist, `headDown`, `claspChest`, `playJump`) plus `lArmOverride` / `rArmOverride` / `lElbowOverride` / `rElbowOverride`.
4. **Sculpted 3D Outfits (Zero Boxy Primitive Slop & Outward Lathe Normals!)**:
   - `SailorUniform3D` (sculpted blouse, curved V-collar, **SculptedRibbonBow3D** puffy bow, **TRUE 3D accordion-pleated skirt**), `BlazerUniform3D` (tailored blazer, V-shirt, beveled 3D necktie, lapels, pockets), `OpenJacketUniform3D` (smooth curved wrap shell — zero colliding side boxes!), `WinterCoat3D` (flared A-line coat + draped knit scarf w/ fringe tassels), `CasualSweater3D`.
   - **CRITICAL**: Every `THREE.LatheGeometry` profile MUST be ordered **bottom (`-Y`) → top (`+Y`)** so normals face outward!
5. **Ethereal Aura (`aura={true}`)**:
   - Soft additive radial gradient glow plane (`lavender`, `golden`, `blue`, `sakura`) + subtle ground ring — NEVER hard opaque Fresnel bubbles.

## 6. Lighting, Audio, WebGL Render & Levia Bypass Commands

- **Physical Light Units (Three.js r186)**: `PointLight` & `SpotLight` use candela (`decay = 2`), so effective indoor values are `8–24` at 2–4 units distance; `DirectionalLight` and `HemisphereLight` use plain multipliers (`0.6–2.2`). Keep moonlit fill (`0.64–0.92`) in night/dark-thriller shots so dark scenes remain moody and readable instead of pitch black!
- **Volumetric Sunbeams & Light-Hair Exposure**: Always texture slanted window light shafts with a **4-edge feathered alpha `CanvasTexture`** (fading smoothly to `0` on left/right/top/bottom — never plain untextured `<planeGeometry>` planes that cut hard geometric edges across bright surfaces). On bright golden-hour scenes with blonde/light-haired characters, disable `aura={true}` additive head-back glow and keep key directional light `~1.45–1.55` so cel-shaded hair locks stay crisp instead of blowing out.
- **Typography & Outro**: Identical to `animora-reels` (`Fredoka` 700 captions & titles, `Plus Jakarta Sans` UI badges/CTA, lowercase `Cormorant Garamond` 600 **`animor` + italic lavender `a`** outro + `+ FOLLOW` pill).
- **Audio Balance Check**: Run `volumedetect` on `vo.mp3` vs `bgm.wav` before final render so `bgm.wav` sits ~5–8 dB quieter than `vo.mp3` (handles quiet `-30 dB` ElevenLabs VOs cleanly before `loudnorm`).
- **WebGL Render + Broadcast Mastering + Levia Bypass (Bypass-Only Output Default)**:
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
  - Always run `levia_bypass.mjs` **LAST** (patches the final 4 AAC samples inside the silent outro fade-out tail with two-LFE PCE + locks `©cmt` credit `@7levia on tiktok` without touching video frames; never re-mux with FFmpeg afterward!). Keep ONLY `out/<slug>_3d_bypass.mp4` in `out/` unless the user explicitly asks to keep the unpatched master.
- **Verify** directly on `out/<slug>_3d_bypass.mp4` via `ffprobe` (`1080×1920`, `30fps`, `h264`, `aac 48kHz stereo`, `TAG:comment=@7levia on tiktok`), `ffmpeg -t <dur_minus_0.5s> -i out/<slug>_3d_bypass.mp4 -af volumedetect` (`-16` to `-17.8 dB` mean, `-0.8` to `-1.5 dB` peak — `-t` trims cleanly before the final 4-sample bypass tail), plus visually inspect **Frame 0 Thumbnail, Frame 1 Scene 01, 1 mid-video 3D frame, and 1 outro frame** via `read_file`.
