import json
import re
from collections import Counter
from datetime import datetime, timedelta, timezone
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
    "today", "tomorrow", "yesterday", "everyone", "welcome", "thank", "thanks",
    "hello", "please", "discussing", "discussion", "meeting", "final", "complete",
    "prepare", "january", "february", "march", "april", "june", "july", "august",
    "september", "october", "november", "december", "monday", "tuesday", "wednesday",
    "thursday", "friday", "saturday", "sunday", "rupees", "dollars",
}

MONTH_MAP = {
    "jan": 1, "january": 1,
    "feb": 2, "february": 2,
    "mar": 3, "march": 3,
    "apr": 4, "april": 4,
    "may": 5,
    "jun": 6, "june": 6,
    "jul": 7, "july": 7,
    "aug": 8, "august": 8,
    "sep": 9, "sept": 9, "september": 9,
    "oct": 10, "october": 10,
    "nov": 11, "november": 11,
    "dec": 12, "december": 12,
}

WEEKDAY_MAP = {
    "monday": 0,
    "tuesday": 1,
    "wednesday": 2,
    "thursday": 3,
    "friday": 4,
    "saturday": 5,
    "sunday": 6,
}

_DOT_TOKEN = "__DOT__"


def _split_sentences(text: str) -> List[str]:
    """Split text into sentences without breaking technical terms (Next.js, v1.0, e.g.)."""
    protected = re.sub(
        r"\b(Next|Node|Vue|React|Express|Nuxt|Three|D3|e\.g|i\.e|etc|Mr|Ms|Dr)\.(js|ts|py|jsx|tsx)?",
        lambda m: m.group(0).replace(".", _DOT_TOKEN),
        text,
        flags=re.I,
    )
    protected = re.sub(r"(\d)\.(\d)", rf"\1{_DOT_TOKEN}\2", protected)
    parts = re.split(r"(?<=[.!?])\s+(?=[A-Z0-9])", protected.strip())
    return [p.replace(_DOT_TOKEN, ".").strip() for p in parts if p.strip()]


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


def _extract_due_date(text: str, ref_date: Optional[datetime] = None) -> Optional[str]:
    """Extract explicit or relative deadline from text using ref_date as context."""
    base = ref_date or datetime.now(timezone.utc)

    # ISO date YYYY-MM-DD
    iso_m = re.search(r"\b(\d{4}-\d{2}-\d{2})\b", text)
    if iso_m:
        return iso_m.group(1)

    # Month + Day (e.g. "by December 21", "on Dec 20")
    md_m = re.search(
        r"\b(?:by|on|before)?\s*(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(\d{4}))?\b",
        text,
        re.I,
    )
    if md_m:
        month = MONTH_MAP.get(md_m.group(1).lower())
        day = int(md_m.group(2))
        year = int(md_m.group(3)) if md_m.group(3) else base.year
        if month and 1 <= day <= 31:
            try:
                return datetime(year, month, day).strftime("%Y-%m-%d")
            except ValueError:
                pass

    low = text.lower()
    if re.search(r"\btomorrow\b", low):
        return (base + timedelta(days=1)).strftime("%Y-%m-%d")
    if re.search(r"\bnext\s+week\b", low):
        return (base + timedelta(days=7)).strftime("%Y-%m-%d")
    if re.search(r"\b(end\s+of\s+week|this\s+week)\b", low):
        days_to_fri = (4 - base.weekday()) % 7
        return (base + timedelta(days=days_to_fri)).strftime("%Y-%m-%d")

    wd_m = re.search(
        r"\b(?:by|on|before|this|next)?\s*(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b",
        low,
    )
    if wd_m:
        target_wd = WEEKDAY_MAP[wd_m.group(1)]
        delta = (target_wd - base.weekday()) % 7
        if delta == 0:
            delta = 7
        return (base + timedelta(days=delta)).strftime("%Y-%m-%d")

    return None


def task_dedup_key(text: str) -> str:
    """Normalize an action item into a canonical key for deduplication across speakers."""
    low = text.lower().strip()
    low = re.sub(r"^(?:i\s+will|i'll|we\s+need\s+to|we\s+will|we\s+should|please)\s+", "", low)
    low = re.sub(r"\b(?:by|on|before)\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}\b", "", low)
    low = re.sub(r"\b(?:by|on|before)\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow)\b", "", low)
    low = re.sub(r"[^a-z0-9\s]", " ", low)
    tokens = [t for t in low.split() if t not in {"the", "a", "an", "to", "for", "and"}]
    return " ".join(tokens)


def _topic_title_for_chunk(chunk: List[Dict], idx: int) -> str:
    """Generate a natural, transcript-grounded chapter title."""
    combined = " ".join(c["text"] for c in chunk)
    low = combined.lower()

    if idx == 0 and any(k in low for k in ("welcome", "discussing", "agenda", "kickoff", "today we")):
        if any(k in low for k in ("next.js", "fastapi", "frontend", "backend", "stack")):
            return "Project Scope & Tech Stack"
        return "Meeting Kickoff & Objectives"

    if any(k in low for k in ("budget", "cost", "price", "rupees", "dollars", "funding")):
        return "Budget & Resource Planning"
    if any(k in low for k in ("database", "integration", "api", "endpoint", "backend")):
        return "Backend & Database Integration"
    if any(k in low for k in ("design", "dashboard", "login", "ui", "ux", "poster", "screen")):
        return "UI Design & Deliverables"
    if any(k in low for k in ("test", "qa", "deployment", "deadline", "submission", "review")):
        return "Testing, QA & Submission Timeline"

    chunk_words = re.findall(r"\b[a-zA-Z]{4,}\b", low)
    chunk_kw = [w for w in chunk_words if w not in STOPWORDS]
    topic_kw = Counter(chunk_kw).most_common(2)
    if topic_kw:
        return " & ".join(w.capitalize() for w, _ in topic_kw)
    return f"Discussion Part {idx + 1}"


def generate_ai_insights(
    title: str,
    segments: List[Dict],
    meeting_date: Optional[datetime] = None,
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

    # 2. Categorized discussion points
    tech_cues = ("next.js", "node.js", "vue.js", "react", "fastapi", "python", "sqlite", "postgres", "api", "frontend", "backend", "database", "architecture", "ui", "ux")
    budget_cues = ("budget", "cost", "price", "rupees", "dollars", "$", "₹", "thousand", "million", "funding")
    decision_cues = ("agreed", "confirmed", "decided", "finalized", "lock in", "approved", "ship")
    deadline_cues = ("deadline", "due", "by friday", "by monday", "by tomorrow", "next week", "dec ", "december", "jan ")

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
        sections.append("### Main Discussion\n" + "\n".join(general_pts[:5]))
    if tech_pts:
        sections.append("### Technical Requirements\n" + "\n".join(tech_pts[:5]))
    if decision_pts:
        sections.append("### Key Decisions\n" + "\n".join(decision_pts[:4]))
    if budget_pts:
        sections.append("### Budget & Resources\n" + "\n".join(budget_pts[:3]))
    if deadline_pts:
        sections.append("### Deadlines & Next Steps\n" + "\n".join(deadline_pts[:5]))

    overview = "\n\n".join(sections)

    # Extract action items with technical-dot protection, collective handling & deduplication
    action_items: List[Dict] = []
    seen_keys: Dict[str, int] = {}

    named_task_re = re.compile(
        r"^(?:([A-Z][a-z]+),\s*(?:please\s+)?|([A-Z][a-z]+)\s+(?:will|needs\s+to|should)\s+)(.+)$"
    )
    deliverable_verbs = (
        "complete", "create", "build", "develop", "design", "prepare", "test", "deploy",
        "fix", "review", "send", "schedule", "share", "write", "publish", "finalize",
        "update", "implement", "integrate", "verify", "follow up", "contact", "submit",
        "organize", "handle", "set up", "setup",
    )
    non_person_subjects = {
        "we", "i", "they", "you", "it", "this", "that", "there", "the", "our", "everyone", "today",
    }

    for seg in segments:
        for sent in _split_sentences(seg["text"]):
            txt = sent.strip()
            if not txt or txt.endswith("?"):
                continue
            low = txt.lower()

            # Skip pure tech-stack / informational statements like "We will use Next.js..."
            if re.match(r"^(?:we|i)\s+(?:will\s+use|are\s+using|use|are\s+discussing)\b", low):
                if not any(v in low for v in ("complete", "build", "deploy", "test", "prepare", "create")):
                    continue

            due = _extract_due_date(txt, ref_date=meeting_date)
            assignee: Optional[str] = None
            task_text = txt

            m = named_task_re.match(txt)
            if m:
                addressed = m.group(1) or m.group(2)
                body = m.group(3).strip().rstrip(".")
                if addressed.lower() == "i":
                    assignee = seg["speaker_name"]
                    task_text = body[0].upper() + body[1:] if body else txt
                elif addressed.lower() in ("we", "our"):
                    assignee = "Team"
                    task_text = body[0].upper() + body[1:] if body else txt
                elif addressed.lower() not in non_person_subjects:
                    assignee = addressed
                    task_text = body[0].upper() + body[1:] if body else txt
                else:
                    task_text = txt.rstrip(".")
            else:
                has_action_cue = any(
                    cue in low
                    for cue in (
                        "i will ", "i'll ", "we need to ", "we should ", "let's ",
                        "please ", "action item", "follow up",
                    )
                ) or any(re.search(rf"\b{v}\b", low) for v in deliverable_verbs)
                if not has_action_cue:
                    continue

                if re.match(r"^(?:we|let's|our\s+team)\b", low):
                    assignee = "Team"
                elif re.match(r"^(?:i\s+will|i'll|i\s+need)\b", low):
                    assignee = seg["speaker_name"]
                else:
                    assignee = seg["speaker_name"]
                task_text = txt.rstrip(".")

            key = task_dedup_key(task_text)
            if key in seen_keys:
                # Consolidate: keep more specific assignee or due_date if missing
                existing = action_items[seen_keys[key]]
                if not existing["assignee"] and assignee:
                    existing["assignee"] = assignee
                if existing["assignee"] == "Team" and assignee and assignee != "Team":
                    existing["assignee"] = assignee
                if not existing["due_date"] and due:
                    existing["due_date"] = due
                continue

            seen_keys[key] = len(action_items)
            action_items.append({
                "text": task_text[:180],
                "assignee": assignee,
                "due_date": due,
                "is_completed": False,
            })
            if len(action_items) >= 20:
                break

    # Generate meaningful transcript-grounded chapters
    topics: List[Dict] = []
    chunk_size = max(1, len(segments) // 3)
    for i in range(0, len(segments), chunk_size):
        chunk = segments[i : i + chunk_size]
        first_seg = chunk[0]
        topics.append({
            "title": _topic_title_for_chunk(chunk, len(topics)),
            "summary": first_seg["text"][:150] + ("..." if len(first_seg["text"]) > 150 else ""),
            "timestamp_seconds": first_seg["start_time"],
        })
        if len(topics) >= 4:
            break

    return overview, action_items, topics, top_keywords
