# Animora Skills (2D & 3D)

AI Agent Skills for producing `1080×1920` (`9:16`, `30fps`) **Animora** anime-psychology vertical videos (TikTok / Shorts / Reels) using **Remotion**, **Three.js r186**, **faster-whisper**, procedural 3-act felt-piano audio synthesis, and built-in **[Levia Bypass](https://github.com/levialavender/levia-bypass)**.

## Included Skills

| Skill | Style | Key Features |
|---|---|---|
| **`animora-reels`** | **2D Bold-Outline Vector Puppet** *(CurioVault-inspired)* | Dedicated Frame 0 Cover Thumbnail, canonical SVG anime rigs, word-by-word dynamic captions, 3-act felt-piano BGM + studio-safe SFX, lowercase `animora` serif outro, built-in Levia Bypass |
| **`animora-reels-3d`** | **Stylized 3D Chibi / Toy-Toon Diorama v2.0** *(Three.js r186 + `@remotion/three`)* | Sculpted Nendoroid chibi heads, 5-step hue-shifted anime cel-shading + angel-ring hair highlights, 1024px Kyoto-Animation jewel-eye textures, curved parametric 3D hair, 2-segment articulated walk cycles, deterministic single-`<ThreeCanvas>` camera choreography, built-in Levia Bypass |

## Repository Structure

```text
animora-skills/
├── README.md
└── skills/
    ├── animora-reels/
    │   ├── SKILL.md
    │   ├── references/visual-and-audio-spec.md
    │   ├── scripts/
    │   │   ├── align_vo.py
    │   │   ├── audio_engine.py
    │   │   ├── levia_bypass.mjs
    │   │   ├── levia-bypass/core/{cli.mjs,engine.mjs}
    │   │   └── scaffold_episode.ps1
    │   └── assets/template/
    └── animora-reels-3d/
        ├── SKILL.md
        ├── references/3d-visual-and-rig-spec.md
        ├── scripts/scaffold_episode_3d.ps1
        └── assets/template/
```

## Installation (Antigravity / Gemini Agent Skills)

Copy both folders inside `skills/` into your global skills directory (`~/.gemini/config/skills/`):

### Windows (PowerShell)
```powershell
git clone https://github.com/levialavender/animora-skills.git
Copy-Item ".\animora-skills\skills\animora-reels" "$HOME\.gemini\config\skills\animora-reels" -Recurse -Force
Copy-Item ".\animora-skills\skills\animora-reels-3d" "$HOME\.gemini\config\skills\animora-reels-3d" -Recurse -Force
```

### macOS / Linux
```bash
git clone https://github.com/levialavender/animora-skills.git
mkdir -p ~/.gemini/config/skills
cp -r ./animora-skills/skills/animora-reels ~/.gemini/config/skills/
cp -r ./animora-skills/skills/animora-reels-3d ~/.gemini/config/skills/
```

## Prerequisites

- **Node.js v18+** (Remotion & bundled Levia Bypass)
- **Python 3.10+** with `faster-whisper` and `numpy` (`pip install faster-whisper numpy`)
- **FFmpeg & FFprobe** on `PATH`
- **Google Chrome** (for Remotion headless / ANGLE WebGL rendering)

## Usage

Invoke either slash command in your agent chat along with a storyboard, narration script, and voiceover audio file:
- `/animora-reels` — 2D vector puppet video pipeline
- `/animora-reels-3d` — 3D Chibi / Toy-Toon Diorama video pipeline

Final exports automatically loudness-master to `-15 LUFS` and apply **Levia Bypass** (`<slug>_bypass.mp4`, with `@7levia on tiktok` metadata credit).

## Standalone Bypass Tool

Looking only for the drag-and-drop MP4 Quality + FPS bypass utility? Check out the standalone repository:
👉 **[levialavender/levia-bypass](https://github.com/levialavender/levia-bypass)**
