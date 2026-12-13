import re
from typing import List
from ..models import Meeting


def format_ts(seconds: float) -> str:
    mins = int(seconds // 60)
    secs = int(seconds % 60)
    return f"{mins:02d}:{secs:02d}"


def answer_meeting_question(meeting: Meeting, question: str) -> dict:
    """
    Transcript-grounded Q&A assistant (AskFred) that searches segments,
    action items, topics, and summary overview to answer user questions.
    """
    q_lower = question.lower().strip()
    q_terms = [
        t for t in re.findall(r"\b[a-zA-Z0-9]{3,}\b", q_lower)
        if t not in {"what", "when", "where", "which", "who", "how", "did", "was", "were", "the", "this", "that", "about", "meeting"}
    ]

    # Direct intent: action items / tasks / next steps
    if any(k in q_lower for k in ["action item", "task", "todo", "to-do", "next step", "assigned"]):
        if not meeting.action_items:
            return {
                "answer": "No action items were recorded for this meeting yet. You can add one from the Action Items tab in the left panel.",
                "citations": [],
            }
        lines = [
            f"• [{('Done' if a.is_completed else 'Open')}] {a.text}" + (f" (Assignee: {a.assignee})" if a.assignee else "")
            for a in meeting.action_items
        ]
        return {
            "answer": f"Here are the {len(meeting.action_items)} action items from \"{meeting.title}\":\n" + "\n".join(lines),
            "citations": [],
        }

    # Direct intent: summary / overview / takeaways
    if any(k in q_lower for k in ["summarize", "summary", "overview", "tl;dr", "tldr", "main takeaway"]):
        topic_str = ", ".join(t.title for t in meeting.topics) if meeting.topics else "general discussion"
        return {
            "answer": f"{meeting.summary_overview or 'No overview available.'}\n\nKey topics covered: {topic_str}.",
            "citations": [
                {"segment_id": s.id, "speaker": s.speaker_name, "timestamp": format_ts(s.start_time), "start_time": s.start_time}
                for s in meeting.transcript_segments[:2]
            ],
        }

    # Direct intent: participants / speakers
    if any(k in q_lower for k in ["who attended", "participants", "speakers", "who was in"]):
        names = [p.name for p in meeting.participants]
        return {
            "answer": f"Participants in \"{meeting.title}\": {', '.join(names) if names else 'None listed'}.",
            "citations": [],
        }

    # Score transcript segments by keyword overlap
    scored = []
    for seg in meeting.transcript_segments:
        text_lower = seg.text.lower()
        speaker_lower = seg.speaker_name.lower()
        score = sum(2 for term in q_terms if term in text_lower) + sum(1 for term in q_terms if term in speaker_lower)
        if score > 0:
            scored.append((score, seg))

    scored.sort(key=lambda x: x[0], reverse=True)
    top_hits = [seg for _, seg in scored[:3]]

    if top_hits:
        quotes = "\n".join(
            f"• {s.speaker_name} ({format_ts(s.start_time)}): \"{s.text}\""
            for s in top_hits
        )
        return {
            "answer": f"Based on the transcript for \"{meeting.title}\", here are the most relevant moments:\n\n{quotes}",
            "citations": [
                {
                    "segment_id": s.id,
                    "speaker": s.speaker_name,
                    "timestamp": format_ts(s.start_time),
                    "start_time": s.start_time,
                }
                for s in top_hits
            ],
        }

    return {
        "answer": (
            f"I couldn't find an exact match for \"{question}\" in the transcript of \"{meeting.title}\". "
            f"Try asking about key topics ({', '.join(t.title for t in meeting.topics[:3]) or 'summary, action items'}) "
            "or a specific participant's remarks."
        ),
        "citations": [],
    }


CAPABILITY_PATTERNS = (
    "what can you help",
    "what can you do",
    "how can you help",
    "what do you do",
    "capabilities",
    "help me",
)


def generate_chat_title(question: str, matched_meeting: Meeting | None = None) -> str:
    """Create a concise, meaningful sidebar title for a conversation."""
    q = question.strip()
    q_lower = q.lower()
    if any(p in q_lower for p in CAPABILITY_PATTERNS):
        return "Ways I can help"
    if matched_meeting is not None:
        short = matched_meeting.title[:34].strip()
        return f"{short}..." if len(matched_meeting.title) > 34 else short
    words = [w for w in re.split(r"\s+", q) if w]
    title = " ".join(words[:5])
    return title[:40] + ("..." if len(title) > 40 else "")


def _is_usable_meeting(meeting: Meeting) -> bool:
    return bool(meeting.transcript_segments) or bool(
        meeting.summary_overview and "no dialogue" not in meeting.summary_overview.lower()
    )


def _find_best_meeting(meetings: List[Meeting], question: str) -> Meeting | None:
    """Match the most relevant meeting by title/participants/topics, skipping empty 0-segment ones when possible."""
    q_lower = question.lower()
    q_terms = [
        t
        for t in re.findall(r"\b[a-zA-Z0-9]{3,}\b", q_lower)
        if t not in {"what", "when", "where", "which", "who", "how", "the", "this", "that", "about", "meeting", "summarize", "summary", "please", "tell"}
    ]
    if not meetings:
        return None

    scored: list[tuple[int, Meeting]] = []
    for m in meetings:
        title_lower = (m.title or "").lower()
        part_lower = " ".join((p.name or "").lower() for p in m.participants)
        topic_lower = " ".join((t.title or "").lower() for t in m.topics)
        score = 0
        for term in q_terms:
            if term in title_lower:
                score += 6
            if term in part_lower:
                score += 3
            if term in topic_lower:
                score += 2
        if score > 0:
            # Prefer meetings with actual transcript segments over empty recordings
            usable_bonus = 20 if len(m.transcript_segments) > 0 else 0
            scored.append((score + usable_bonus, m))

    if scored:
        scored.sort(key=lambda item: item[0], reverse=True)
        return scored[0][1]

    return None


def answer_workspace_question(
    meetings: List[Meeting],
    question: str,
    context_meeting_id: int | None = None,
) -> dict:
    """
    Deterministic workspace-level AskFred responder:
    1. Handles general capability & application questions honestly.
    2. Matches specific meetings by title/participants/topics (skipping 0-segment empty recordings when usable data exists).
    3. Searches across all usable meetings when no single meeting is named.
    """
    q_lower = question.lower().strip()

    # 1. General capability / help questions
    if any(p in q_lower for p in CAPABILITY_PATTERNS):
        return {
            "answer": (
                "I can help you in this workspace:\n\n"
                "• Summarize meetings, transcripts, notes, and uploaded recordings\n"
                "• Find key takeaways, decisions, action items, and follow-ups\n"
                "• Answer questions about meeting details with clickable timestamp citations\n"
                "• Help you prepare for upcoming meetings or review your Daily Brief\n"
                "• Search across your saved meeting transcripts\n\n"
                "Ask about a specific meeting by name (for example, \"Summarize my college coding competition meeting\") or ask about your open action items."
            ),
            "citations": [],
            "meeting_id": None,
            "meeting_title": None,
        }

    # 2. List meetings intent
    if any(k in q_lower for k in ["what meetings", "list meetings", "my meetings", "which meetings"]):
        usable = [m for m in meetings if _is_usable_meeting(m)]
        target = usable or meetings
        if not target:
            return {
                "answer": "You don't have any recorded meetings yet. Use Capture to upload a transcript or record audio.",
                "citations": [],
                "meeting_id": None,
                "meeting_title": None,
            }
        lines = [
            f"• {m.title} ({len(m.transcript_segments)} transcript segments, {len(m.action_items)} action items)"
            for m in target[:6]
        ]
        return {
            "answer": "Here are your available meetings:\n\n" + "\n".join(lines),
            "citations": [],
            "meeting_id": None,
            "meeting_title": None,
        }

    # 3. Specific meeting match from question
    matched = _find_best_meeting(meetings, question)

    # 4. Reuse conversation's context meeting if no new meeting was named
    if matched is None and context_meeting_id is not None:
        matched = next((m for m in meetings if m.id == context_meeting_id), None)

    if matched is not None:
        res = answer_meeting_question(matched, question)
        citations = [
            {**c, "meeting_id": matched.id, "meeting_title": matched.title}
            for c in res.get("citations", [])
        ]
        return {
            "answer": res["answer"],
            "citations": citations,
            "meeting_id": matched.id,
            "meeting_title": matched.title,
        }

    # 5. Cross-meeting action items intent
    if any(k in q_lower for k in ["action item", "task", "todo", "to-do", "next step"]):
        open_items = []
        for m in meetings:
            for a in m.action_items:
                if not a.is_completed:
                    open_items.append((m, a))
        if not open_items:
            return {
                "answer": "There are no open action items across your meetings right now.",
                "citations": [],
                "meeting_id": None,
                "meeting_title": None,
            }
        lines = [
            f"• {a.text}" + (f" (Assignee: {a.assignee})" if a.assignee else "") + f" — {m.title}"
            for m, a in open_items[:8]
        ]
        return {
            "answer": f"Here are your {len(open_items)} open action items across meetings:\n\n" + "\n".join(lines),
            "citations": [],
            "meeting_id": open_items[0][0].id,
            "meeting_title": open_items[0][0].title,
        }

    # 6. Cross-meeting transcript keyword search (preferring usable meetings)
    q_terms = [
        t
        for t in re.findall(r"\b[a-zA-Z0-9]{3,}\b", q_lower)
        if t not in {"what", "when", "where", "which", "who", "how", "did", "was", "were", "the", "this", "that", "about", "meeting"}
    ]
    usable_meetings = [m for m in meetings if len(m.transcript_segments) > 0]
    best_hits = []
    for m in usable_meetings:
        for seg in m.transcript_segments:
            text_l = seg.text.lower()
            score = sum(2 for term in q_terms if term in text_l)
            if score > 0:
                best_hits.append((score, m, seg))

    if best_hits:
        best_hits.sort(key=lambda x: x[0], reverse=True)
        top = best_hits[:3]
        quotes = "\n".join(
            f"• [{m.title}] {seg.speaker_name} ({format_ts(seg.start_time)}): \"{seg.text}\""
            for _, m, seg in top
        )
        return {
            "answer": f"Here is what I found across your meeting transcripts:\n\n{quotes}",
            "citations": [
                {
                    "meeting_id": m.id,
                    "meeting_title": m.title,
                    "segment_id": seg.id,
                    "speaker": seg.speaker_name,
                    "timestamp": format_ts(seg.start_time),
                    "start_time": seg.start_time,
                }
                for _, m, seg in top
            ],
            "meeting_id": top[0][1].id,
            "meeting_title": top[0][1].title,
        }

    titles = ", ".join(f"\"{m.title}\"" for m in usable_meetings[:3])
    return {
        "answer": (
            f"I couldn't find an exact match for \"{question}\" across your saved transcripts. "
            + (f"Try asking about one of your meetings such as {titles}, or ask \"What can you help me with?\"" if titles else "Upload or record a meeting transcript first.")
        ),
        "citations": [],
        "meeting_id": None,
        "meeting_title": None,
    }
