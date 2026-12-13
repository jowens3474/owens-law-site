#!/usr/bin/env python3
"""Transcribe an audio file with faster-whisper on CPU and print JSON cues.

Usage: transcribe.py <audio> [model]
Output: [{"t": <seconds>, "text": "..."}, ...]

Also importable without loading a model: apply_av_compat() works around
PyAV 19 removing the metadata_errors keyword from av.open(), which
faster-whisper 1.2.1 still passes when decoding audio.
"""
import json
import sys

_COMPAT_FLAG = "_metadata_errors_shim"


def apply_av_compat():
    """Make av.open() tolerate faster-whisper's metadata_errors keyword.

    Probes av.open() with the keyword. If av rejects it with a TypeError, av.open
    is replaced by a wrapper that drops only that keyword. Idempotent.
    """
    import av

    if getattr(av.open, _COMPAT_FLAG, False):
        return
    try:
        av.open("/nonexistent-path", mode="r", metadata_errors="ignore")
    except TypeError as e:
        if "metadata_errors" not in str(e):
            return
    except Exception:
        return  # keyword supported (file-not-found or similar)

    original_open = av.open

    def open_compat(*args, **kwargs):
        kwargs.pop("metadata_errors", None)
        return original_open(*args, **kwargs)

    setattr(open_compat, _COMPAT_FLAG, True)
    av.open = open_compat


def main():
    from faster_whisper import WhisperModel

    apply_av_compat()

    path = sys.argv[1]
    model_name = sys.argv[2] if len(sys.argv) > 2 else "small.en"

    model = WhisperModel(model_name, device="cpu", compute_type="int8")
    segments, info = model.transcribe(path, language="en", beam_size=1, vad_filter=True, condition_on_previous_text=False)
    cues = []
    for seg in segments:
        text = seg.text.strip()
        if text:
            cues.append({"t": int(seg.start), "text": text})
        if len(cues) % 200 == 0 and cues:
            print(f"[whisper] {int(seg.start) // 60} min", file=sys.stderr)
    print(json.dumps(cues))


if __name__ == "__main__":
    main()
