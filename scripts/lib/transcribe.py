#!/usr/bin/env python3
"""Transcribe an audio file with faster-whisper on CPU and print JSON cues.

Usage: transcribe.py <audio> [model]
       transcribe.py --selftest [model]
Output: [{"t": <seconds>, "text": "..."}, ...]

The local fallback when Groq is unavailable. Audio is decoded with ffmpeg
(already required by the archive) and handed to faster-whisper as samples,
so faster-whisper's own PyAV decoder is never used: PyAV releases changed
the API that decoder calls, which broke every local transcription.
"""
import json
import os
import subprocess
import sys
import tempfile

import numpy as np
from faster_whisper import WhisperModel

SAMPLE_RATE = 16000


def load_audio(path):
    """Mono 16 kHz float32 samples, decoded by ffmpeg."""
    out = subprocess.run(
        ["ffmpeg", "-nostdin", "-loglevel", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SAMPLE_RATE), "-"],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        check=True,
    ).stdout
    return np.frombuffer(out, dtype=np.float32)


def transcribe(model, audio):
    segments, _info = model.transcribe(audio, language="en", beam_size=1, vad_filter=True, condition_on_previous_text=False)
    cues = []
    for seg in segments:
        text = seg.text.strip()
        if text:
            cues.append({"t": int(seg.start), "text": text})
        if len(cues) % 200 == 0 and cues:
            print(f"[whisper] {int(seg.start) // 60} min", file=sys.stderr)
    return cues


def selftest(model_name):
    """Decode a generated 2-second tone with ffmpeg and run the real model over it."""
    with tempfile.TemporaryDirectory() as d:
        tone = os.path.join(d, "tone.mp3")
        subprocess.run(
            ["ffmpeg", "-nostdin", "-loglevel", "error", "-f", "lavfi", "-i", "sine=frequency=440:duration=2", "-ac", "1", "-ar", str(SAMPLE_RATE), tone],
            check=True,
        )
        audio = load_audio(tone)
        if not (1.5 * SAMPLE_RATE <= len(audio) <= 2.5 * SAMPLE_RATE):
            raise SystemExit(f"selftest: decoded {len(audio)} samples, expected about {2 * SAMPLE_RATE}")
        model = WhisperModel(model_name, device="cpu", compute_type="int8")
        transcribe(model, audio)
    print(f"local whisper selftest ok ({model_name})")


def main():
    if len(sys.argv) < 2:
        raise SystemExit("usage: transcribe.py <audio> [model] | --selftest [model]")
    model_name = sys.argv[2] if len(sys.argv) > 2 else "small.en"
    if sys.argv[1] == "--selftest":
        selftest(model_name)
        return
    model = WhisperModel(model_name, device="cpu", compute_type="int8")
    print(json.dumps(transcribe(model, load_audio(sys.argv[1]))))


if __name__ == "__main__":
    main()
