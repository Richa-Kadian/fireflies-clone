import json
import re
from collections import Counter
from typing import Dict, List, Optional, Tuple

AVATAR_COLORS = [
    "#6D28D9",
    "#2563EB",
    "#059669",
    "#D97706",
    "#DC2626",
    "#DB2777",
    "#0891B2",
    "#4F46E5",
]

STOPWORDS = {
    "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for", "of", "with",
    "by", "from", "is", "are", "was", "were", "be", "been", "being", "have", "has",
    "had", "do", "does", "did", "will", "would", "could", "should", "may", "might",
    "must", "can", "i", "you", "he", "she", "it", "we", "they", "me", "him", "her",
    "us", "them", "my", "your", "our", "their", "this", "that", "these", "those",
    "what", "which", "who", "when", "where", "why", "how", "so", "if", "then",
    "just", "like", "yeah", "yes", "no", "okay", "ok", "right", "well", "um", "uh",
    "actually", "basically", "really", "think", "going", "know", "want", "need",
    "make", "get", "let", "see", "also", "about", "there", "here", "all", "some",
}


def parse_timestamp_to_seconds(ts: str) -> float:
    """Convert HH:MM:SS(.ms) or MM:SS(.ms) into seconds."""
    ts = ts.strip().replace(",", ".")
    parts = ts.split(":")
    try:
        if len(parts) == 3:
            return int(parts[0]) * 3600 + int(parts[1]) * 60 + float(parts[2])
        if len(parts) == 2:
            return int(parts[0]) * 60 + float(parts[1])
        return float(parts[0])
    except ValueError:
        return 0.0


def parse_raw_transcript(raw_text: str, filename: Optional[str] = None) -> List[Dict]:
    """
    Parse .json, .vtt, or plain .txt transcripts into normalized segments:
    [{"speaker_name": str, "start_time": float, "end_time": float|None, "text": str}]
    """
    content = raw_text.strip()
    if not content:
        return []

    # 1. JSON format
    if (filename and filename.lower().endswith(".json")) or content.startswith("[") or content.startswith("{"):
        try:
            data = json.loads(content)
            items = data.get("segments", data.get("transcript", [])) if isinstance(data, dict) else data
            if isinstance(items, list):
                parsed = []
                for idx, item in enumerate(items):
                    if not isinstance(item, dict):
                        continue
                    text = str(item.get("text") or item.get("content") or "").strip()
                    if not text:
                        continue
                    speaker = str(item.get("speaker") or item.get("speaker_name") or f"Speaker {(idx % 2) + 1}").strip()
                    start = item.get("start_time", item.get("start", idx * 15.0))
                    if isinstance(start, str):
                        start = parse_timestamp_to_seconds(start)
                    end = item.get("end_time", item.get("end"))
                    if isinstance(end, str):
                        end = parse_timestamp_to_seconds(end)
                    parsed.append({
                        "speaker_name": speaker,
                        "start_time": float(start),
                        "end_time": float(end) if end is not None else float(start) + 12.0,
                        "text": text,
                    })
                if parsed:
                    return parsed
        except json.JSONDecodeError:
            pass

    # 2. WebVTT format
    if "WEBVTT" in content[:50].upper() or "-->" in content:
        lines = content.splitlines()
        parsed = []
        current_start = 0.0
        current_end = None
        buffer: List[str] = []

        time_pattern = re.compile(r"(\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d{1,3})?)\s*-->\s*(\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d{1,3})?)")

        def flush_vtt():
            nonlocal buffer
            if not buffer:
                return
            joined = " ".join(buffer).strip()
            buffer = []
            if not joined:
                return
            speaker = "Speaker 1"
            text = joined
            v_match = re.match(r"^<v\s+([^>]+)>(.+)$", joined)
            if v_match:
                speaker = v_match.group(1).strip()
                text = re.sub(r"</v>$", "", v_match.group(2)).strip()
            elif ":" in joined and len(joined.split(":", 1)[0]) < 32:
                possible_speaker, rest = joined.split(":", 1)
                if possible_speaker.strip() and rest.strip():
                    speaker = possible_speaker.strip()
                    text = rest.strip()
            parsed.append({
                "speaker_name": speaker,
                "start_time": current_start,
                "end_time": current_end if current_end is not None else current_start + 10.0,
                "text": text,
            })

        for line in lines:
            stripped = line.strip()
            if not stripped:
                flush_vtt()
                continue
            if stripped.upper().startswith("WEBVTT") or stripped.isdigit():
                continue
            m = time_pattern.search(stripped)
            if m:
                flush_vtt()
                current_start = parse_timestamp_to_seconds(m.group(1))
                current_end = parse_timestamp_to_seconds(m.group(2))
            else:
                buffer.append(stripped)
        flush_vtt()
        if parsed:
            return parsed

    # 3. Plain text with optional [MM:SS] or Speaker: prefixes
    parsed = []
    current_time = 0.0
    line_pattern = re.compile(
        r"^(?:\[?(\d{1,2}:\d{2}(?::\d{2})?)\]?\s*)?(?:([A-Za-z0-9_ .'-]{1,35}):\s+)?(.+)$"
    )
    for idx, raw_line in enumerate(content.splitlines()):
        line = raw_line.strip()
        if not line:
            continue
        m = line_pattern.match(line)
        if m:
            ts_str, speaker, text = m.group(1), m.group(2), m.group(3)
            if ts_str:
                current_time = parse_timestamp_to_seconds(ts_str)
            speaker_name = speaker.strip() if speaker else f"Speaker {(idx % 2) + 1}"
            parsed.append({
                "speaker_name": speaker_name,
                "start_time": current_time,
                "end_time": current_time + 14.0,
                "text": text.strip(),
            })
            current_time += 14.0

    return parsed


def _format_ts(seconds: float) -> str:
    mins = int(max(0, seconds) // 60)
    secs = int(max(0, seconds) % 60)
    return f"{mins:02d}:{secs:02d}"


def _extract_due_date(text: str) -> Optional[str]:
    m = re.search(
        r"\bby\s+((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}|monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|next\s+week|this\s+week|end\s+of\s+week)\b",
        text,
        re.I,
    )
    return m.group(1) if m else None


def generate_ai_insights(
    title: str, segments: List[Dict]
) -> Tuple[str, List[Dict], List[Dict], List[str]]:
    """
    Deterministic Fireflies-style structured summary, action item extraction,
    timestamped chapters, and keywords grounded strictly in transcript segments.
    """
    if not segments:
        return (
            f"### Meeting Scope\n- Session \"{title}\" recorded. Add or transcribe dialogue to generate structured notes.",
            [],
            [],
            ["meeting"],
        )

    all_text = " ".join(s["text"] for s in segments)
    words = re.findall(r"\b[a-zA-Z]{4,}\b", all_text.lower())
    filtered = [w for w in words if w not in STOPWORDS]
    top_keywords = [w for w, _ in Counter(filtered).most_common(6)] or ["discussion", "planning"]

    # Build structured Fireflies sections grounded in actual segments
    sections: List[str] = []

    # 1. Meeting Scope (opening segments)
    scope_lines = [
        f"- {s['text'].strip()} ({_format_ts(s['start_time'])})"
        for s in segments[: min(2, len(segments))]
    ]
    sections.append("### Meeting Scope\n" + "\n".join(scope_lines))

    # 2. Main Discussion (middle/remaining non-task segments)
    tech_cues = ("next.js", "react", "fastapi", "python", "sqlite", "postgres", "api", "frontend", "backend", "database", "architecture", "ui", "ux")
    budget_cues = ("budget", "cost", "price", "rupees", "dollars", "$", "₹", "thousand", "million", "funding")
    decision_cues = ("agreed", "confirmed", "decided", "finalized", "lock in", "approved", "ship")
    deadline_cues = ("deadline", "due", "by friday", "by monday", "by tomorrow", "next week", "dec ", "jan ")

    tech_pts, budget_pts, decision_pts, deadline_pts, general_pts = [], [], [], [], []
    for s in segments:
        low = s["text"].lower()
        bullet = f"- {s['text'].strip()} ({_format_ts(s['start_time'])})"
        if any(c in low for c in tech_cues):
            tech_pts.append(bullet)
        elif any(c in low for c in budget_cues):
            budget_pts.append(bullet)
        elif any(c in low for c in decision_cues):
            decision_pts.append(bullet)
        elif any(c in low for c in deadline_cues):
            deadline_pts.append(bullet)
        elif s not in segments[:2]:
            general_pts.append(bullet)

    if general_pts:
        sections.append("### Main Discussion\n" + "\n".join(general_pts[:4]))
    if tech_pts:
        sections.append("### Technical Requirements\n" + "\n".join(tech_pts[:4]))
    if decision_pts:
        sections.append("### Key Decisions\n" + "\n".join(decision_pts[:4]))
    if budget_pts:
        sections.append("### Budget & Resources\n" + "\n".join(budget_pts[:3]))
    if deadline_pts:
        sections.append("### Deadlines & Next Steps\n" + "\n".join(deadline_pts[:4]))

    overview = "\n\n".join(sections)

    # Extract action items with accurate named-assignee detection
    action_items: List[Dict] = []
    # Pattern 1: "Rahul, please complete X" or "Rahul will create X" or "Priya needs to prepare X"
    named_task_re = re.compile(
        r"\b([A-Z][a-z]+)(?:,\s*please|\s+will|\s+needs\s+to|\s+should|\s+to)\s+([^.?!]+)",
    )
    action_cues = (
        "will ", "need to ", "needs to ", "let's ", "please ", "action item",
        "follow up", "send ", "prepare ", "schedule ", "review ", "update ", "share ", "create ", "develop ", "fix ",
    )

    for seg in segments:
        txt = seg["text"].strip()
        due = _extract_due_date(txt)
        matches = list(named_task_re.finditer(txt))
        if matches:
            for m in matches:
                candidate_name = m.group(1).strip()
                task_body = m.group(2).strip()
                if candidate_name.lower() in {"we", "i", "they", "you", "it", "this", "that", "there", "the"}:
                    assignee = seg["speaker_name"] if candidate_name.lower() == "i" else None
                else:
                    assignee = candidate_name
                clean_task = task_body[0].upper() + task_body[1:] if task_body else txt
                action_items.append({
                    "text": clean_task[:160],
                    "assignee": assignee,
                    "due_date": due,
                    "is_completed": False,
                })
                if len(action_items) >= 6:
                    break
        elif any(cue in txt.lower() for cue in action_cues) and not txt.endswith("?"):
            action_items.append({
                "text": txt[:160],
                "assignee": seg["speaker_name"],
                "due_date": due,
                "is_completed": False,
            })
        if len(action_items) >= 6:
            break

    # Generate topics / outline chapters within valid duration
    topics: List[Dict] = []
    chunk_size = max(1, len(segments) // 3)
    for i in range(0, len(segments), chunk_size):
        chunk = segments[i : i + chunk_size]
        first_seg = chunk[0]
        chunk_words = re.findall(r"\b[a-zA-Z]{4,}\b", " ".join(c["text"] for c in chunk).lower())
        chunk_kw = [w for w in chunk_words if w not in STOPWORDS]
        topic_kw = Counter(chunk_kw).most_common(2)
        label = " & ".join(w.capitalize() for w, _ in topic_kw) if topic_kw else f"Part {len(topics) + 1}"
        topics.append({
            "title": label,
            "summary": first_seg["text"][:150] + ("..." if len(first_seg["text"]) > 150 else ""),
            "timestamp_seconds": first_seg["start_time"],
        })
        if len(topics) >= 4:
            break

    return overview, action_items, topics, top_keywords
