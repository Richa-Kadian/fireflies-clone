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
