import os
from typing import Dict, List, Optional, Tuple


def transcribe_media_file(
    file_path: str, language: str = "English (Global)"
) -> Tuple[List[Dict], str, Optional[str]]:
    """
    Attempt real Speech-to-Text transcription when a supported engine is configured:
    1. Optional local `faster-whisper` (if installed and ENABLE_LOCAL_STT != 'false')
    2. Optional OpenAI Whisper API (if OPENAI_API_KEY is set)
    Returns (segments, stt_engine_used, error_or_notice).
    Never fabricates a fake transcript when no STT engine is available.
    """
    lang_code = "en" if "english" in language.lower() else None

    # 1. Try optional local faster-whisper
    if os.getenv("ENABLE_LOCAL_STT", "true").lower() == "true":
        try:
            from faster_whisper import WhisperModel  # type: ignore

            model_size = os.getenv("WHISPER_MODEL_SIZE", "tiny")
            model = WhisperModel(model_size, device="cpu", compute_type="int8")
            segments_iter, _info = model.transcribe(file_path, language=lang_code)
            parsed = []
            for seg in segments_iter:
                text = (seg.text or "").strip()
                if text:
                    parsed.append({
                        "speaker_name": "Speaker 1",
                        "start_time": round(float(seg.start), 2),
                        "end_time": round(float(seg.end), 2),
                        "text": text,
                    })
            if parsed:
                return parsed, f"faster-whisper ({model_size})", None
            return [], f"faster-whisper ({model_size})", "No speech detected in recording."
        except ImportError:
            pass
        except Exception as exc:
            return [], "faster-whisper", f"Local STT failed: {exc}"

    # 2. Try optional OpenAI Whisper API if OPENAI_API_KEY is configured
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if api_key:
        try:
            import urllib.request
            import json
            import uuid

            boundary = uuid.uuid4().hex
            with open(file_path, "rb") as f:
                file_bytes = f.read()
            filename = os.path.basename(file_path)

            parts = []
            parts.append(
                f"--{boundary}\r\nContent-Disposition: form-data; name=\"model\"\r\n\r\nwhisper-1\r\n".encode()
            )
            parts.append(
                f"--{boundary}\r\nContent-Disposition: form-data; name=\"response_format\"\r\n\r\nverbose_json\r\n".encode()
            )
            parts.append(
                f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"{filename}\"\r\nContent-Type: application/octet-stream\r\n\r\n".encode()
                + file_bytes
                + f"\r\n--{boundary}--\r\n".encode()
            )
            body = b"".join(parts)
            req = urllib.request.Request(
                "https://api.openai.com/v1/audio/transcriptions",
                data=body,
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": f"multipart/form-data; boundary={boundary}",
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=60) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            segs = data.get("segments", [])
            parsed = [
                {
                    "speaker_name": "Speaker 1",
                    "start_time": round(float(s.get("start", 0.0)), 2),
                    "end_time": round(float(s.get("end", 0.0)), 2),
                    "text": str(s.get("text", "")).strip(),
                }
                for s in segs
                if str(s.get("text", "")).strip()
            ]
            if not parsed and data.get("text"):
                parsed = [{
                    "speaker_name": "Speaker 1",
                    "start_time": 0.0,
                    "end_time": 10.0,
                    "text": str(data["text"]).strip(),
                }]
            return parsed, "openai-whisper", None
        except Exception as exc:
            return [], "openai-whisper", f"External Whisper STT failed: {exc}"

    return (
        [],
        "none",
        "Media saved. No local STT engine (faster-whisper) or OPENAI_API_KEY is configured — add or paste a transcript in the Transcript tab.",
    )
