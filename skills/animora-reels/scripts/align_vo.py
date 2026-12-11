"""Extract exact word-level timestamps from any voiceover audio file via ffmpeg + faster-whisper.

Bypasses PyAV container decoding (which raises metadata_errors on newer Python/av builds)
by piping 16kHz mono float32 PCM directly from ffmpeg into faster-whisper.
"""
import argparse
import json
import subprocess
from pathlib import Path
import numpy as np
from faster_whisper import WhisperModel


def get_duration(audio_path: Path) -> float:
    out = subprocess.check_output([
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        str(audio_path),
    ]).decode("utf-8").strip()
    return float(out)


def align_voiceover(
    audio_path: Path,
    out_json: Path,
    language: str = "id",
    model_size: str = "base",
    prompt_file: Path | None = None,
) -> dict:
    duration = get_duration(audio_path)
    pcm = subprocess.check_output([
        "ffmpeg", "-i", str(audio_path),
        "-f", "f32le", "-ac", "1", "-ar", "16000",
        "-loglevel", "error", "pipe:1",
    ])
    audio = np.frombuffer(pcm, dtype=np.float32)

    initial_prompt = None
    if prompt_file and prompt_file.exists():
        initial_prompt = prompt_file.read_text(encoding="utf-8").strip()

    model = WhisperModel(model_size, device="cpu", compute_type="int8")
    segments, _ = model.transcribe(
        audio,
        language=language,
        word_timestamps=True,
        initial_prompt=initial_prompt,
    )

    seg_list = []
    for seg in segments:
        words = [
            {"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)}
            for w in (seg.words or [])
        ]
        seg_list.append({
            "start": round(seg.start, 3),
            "end": round(seg.end, 3),
            "text": seg.text.strip(),
            "words": words,
        })

    result = {
        "audio": str(audio_path),
        "duration": round(duration, 3),
        "recommended_total_sec": round(duration + 3.8, 1),
        "segments": seg_list,
    }
    out_json.parent.mkdir(parents=True, exist_ok=True)
    out_json.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    return result


def main():
    parser = argparse.ArgumentParser(description="Extract word-level VO timestamps for Animora episodes")
    parser.add_argument("audio", type=Path, help="Input voiceover file (.mp3/.wav/.m4a)")
    parser.add_argument("-o", "--out", type=Path, required=True, help="Output JSON path")
    parser.add_argument("--lang", default="id", help="Whisper language code (default: id)")
    parser.add_argument("--model", default="base", help="Whisper model size (default: base)")
    parser.add_argument("--prompt-file", type=Path, default=None, help="Optional verbatim script txt for cleaner alignment")
    args = parser.parse_args()

    res = align_voiceover(args.audio, args.out, args.lang, args.model, args.prompt_file)
    print(f"Duration: {res['duration']}s | Recommended total (with outro): {res['recommended_total_sec']}s")
    for s in res["segments"]:
        print(f"  [{s['start']:5.2f} - {s['end']:5.2f}] {s['text']}")
    print(f"Saved word timestamps -> {args.out}")


if __name__ == "__main__":
    main()
