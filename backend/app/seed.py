from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
from .models import (
    ActionItem,
    Meeting,
    MeetingTag,
    MeetingTopic,
    Participant,
    SegmentComment,
    TranscriptSegment,
)
from .services.transcript_parser import AVATAR_COLORS


def seed_database(db: Session) -> None:
    """Seed the SQLite database with realistic Fireflies meetings if empty."""
    if db.query(Meeting).count() > 0:
        return

    now = datetime.now(timezone.utc)

    sample_meetings = [
        {
            "title": "Q4 Product Roadmap & AI Notepad Sync",
            "date": now - timedelta(hours=3),
            "duration_seconds": 360,
            "platform": "Zoom",
            "host_name": "Alex Rivera",
            "summary_overview": (
                "The product and engineering leads aligned on Q4 priorities for the Fireflies Notepad "
                "redesign, focusing on faster transcript search, real-time AskFred citations, and "
                "one-click CRM action-item syncing. The team agreed to ship the interactive seek bar "
                "by Friday and defer custom PDF branding to Sprint 14."
            ),
            "participants": [
                ("Alex Rivera", "alex@acme.io", "Host"),
                ("Sarah Chen", "sarah@acme.io", "PM Lead"),
                ("Marcus Vance", "marcus@acme.io", "Staff Engineer"),
                ("Priya Nair", "priya@acme.io", "Product Designer"),
            ],
            "tags": [
                ("Product", "channel"),
                ("Roadmap", "tag"),
                ("Q4 Planning", "tag"),
                ("AskFred", "keyword"),
                ("Transcript Search", "keyword"),
            ],
            "topics": [
                ("Notepad UI Performance & Seek Sync", "Benchmarked transcript rendering and synced audio seek bar latency under 40ms.", 0.0),
                ("AskFred Citation Links", "Agreed to attach clickable timestamp pills to every AskFred response.", 115.0),
                ("CRM & Action Item Export", "Scoped HubSpot and Notion export milestones for Sprint 14.", 235.0),
            ],
            "action_items": [
                ("Ship bi-directional transcript-to-audio seek bar in staging", "Marcus Vance", "Dec 15", False),
                ("Finalize Figma specs for AskFred citation pills", "Priya Nair", "Dec 16", True),
                ("Share Q4 release checklist with customer success", "Sarah Chen", "Dec 18", False),
            ],
            "segments": [
                ("Alex Rivera", 0.0, 28.0, "Thanks everyone for joining the Q4 Product Roadmap sync. Today we want to lock in the Notepad V2 scope and confirm our launch timeline.", "neutral"),
                ("Sarah Chen", 28.0, 62.0, "Our top customer request this quarter is instant search within long transcripts. Users want highlighted matches and keyboard navigation between hits.", "positive"),
                ("Marcus Vance", 62.0, 105.0, "On the engineering side, we refactored the transcript virtualizer and linked every segment timestamp directly to the media player state.", "neutral"),
                ("Priya Nair", 105.0, 148.0, "I love how clean the split-screen feels now. For AskFred on the right panel, adding clickable timestamp pills will let users verify answers in one click.", "positive"),
                ("Alex Rivera", 148.0, 192.0, "Agreed. Marcus, can we ship the bi-directional seek bar in staging by Friday so the team can QA it over the weekend?", "question"),
                ("Marcus Vance", 192.0, 235.0, "Yes, I will push the seek bar PR tonight and deploy to staging by Friday afternoon.", "positive"),
                ("Sarah Chen", 235.0, 285.0, "Great. Let's also make sure action items support inline editing, assignee tags, and completion toggles without page reloads.", "neutral"),
                ("Priya Nair", 285.0, 325.0, "I will finalize the Figma specs for the AskFred citation pills and share the updated tokens tomorrow morning.", "neutral"),
                ("Alex Rivera", 325.0, 360.0, "Awesome alignment everyone. Sarah, please share the Q4 release checklist with customer success by next Wednesday.", "positive"),
            ],
            "comments": [
                (1, "Alex Rivera", "Key customer pain point — let's prioritize match highlighting.", True, "Customer Demand: Transcript Search"),
                (5, "Sarah Chen", "Confirmed Friday staging target.", False, None),
            ],
        },
        {
            "title": "Enterprise Discovery Call — Acme Corp",
            "date": now - timedelta(days=1, hours=2),
            "duration_seconds": 310,
            "platform": "Google Meet",
            "host_name": "Alex Rivera",
            "summary_overview": (
                "Discovery call with Acme Corp's VP of Revenue Operations regarding rolling out "
                "automated meeting transcription for a 120-person sales org. Key requirements include "
                "SOC2 compliance, Salesforce call logging, and soundbite sharing for onboarding."
            ),
            "participants": [
                ("Alex Rivera", "alex@acme.io", "Host"),
                ("Elena Rostova", "elena@acmecorp.com", "VP RevOps"),
                ("David Kim", "dkim@acmecorp.com", "Sales Enablement"),
            ],
            "tags": [
                ("Sales", "channel"),
                ("Enterprise", "tag"),
                ("Discovery", "tag"),
                ("Salesforce", "keyword"),
                ("SOC2", "keyword"),
            ],
            "topics": [
                ("Current Meeting Workflow Pain Points", "Reps spend 4 hours weekly writing manual CRM call notes.", 0.0),
                ("Security & Compliance Requirements", "Reviewed SOC2 Type II and GDPR data retention controls.", 120.0),
                ("Pilot Rollout & Success Metrics", "Proposed 30-day pilot with 25 account executives.", 220.0),
            ],
            "action_items": [
                ("Send SOC2 Type II report and security whitepaper to Elena", "Alex Rivera", "Dec 14", True),
                ("Set up 25-seat sandbox workspace for Acme Corp pilot", "Alex Rivera", "Dec 17", False),
                ("Share sample onboarding soundbite playlist with David", "David Kim", "Dec 19", False),
            ],
            "segments": [
                ("Alex Rivera", 0.0, 35.0, "Hi Elena and David, thanks for carving out time today. I'd love to hear how your sales team currently captures call notes.", "neutral"),
                ("Elena Rostova", 35.0, 82.0, "Honestly, our AEs spend nearly four hours a week manually copying notes into Salesforce, and half the action items still fall through the cracks.", "neutral"),
                ("David Kim", 82.0, 120.0, "From enablement, we also struggle to share great objection-handling moments with new hires. Clipping soundbites would be huge for us.", "positive"),
                ("Alex Rivera", 120.0, 175.0, "That's a classic use case. Every call gets an AI summary, extracted action items, and you can clip soundbites directly from any transcript line.", "positive"),
                ("Elena Rostova", 175.0, 220.0, "Before we run a pilot, our InfoSec team will need your SOC2 Type II report and confirmation on data retention policies.", "question"),
                ("Alex Rivera", 220.0, 268.0, "I will send our SOC2 Type II report right after this call and spin up a 25-seat sandbox for your pilot team.", "positive"),
                ("David Kim", 268.0, 310.0, "Sounds great. Let's aim to kick off the 30-day pilot next Monday.", "positive"),
            ],
            "comments": [
                (2, "Alex Rivera", "Great soundbite use case for sales enablement!", True, "Why Acme Wants Soundbites"),
            ],
        },
        {
            "title": "Backend Architecture & SQLite Schema Review",
            "date": now - timedelta(days=2, hours=5),
            "duration_seconds": 280,
            "platform": "Microsoft Teams",
            "host_name": "Marcus Vance",
            "summary_overview": (
                "Engineering deep-dive reviewing the normalized SQLite schema, cascade deletes, "
                "and FastAPI router modularity. The team validated foreign-key pragma enforcement "
                "and agreed on clean REST endpoints for meetings, segments, and action items."
            ),
            "participants": [
                ("Marcus Vance", "marcus@acme.io", "Host"),
                ("Alex Rivera", "alex@acme.io", "Engineering Manager"),
                ("Liam O'Connor", "liam@acme.io", "Backend Engineer"),
            ],
            "tags": [
                ("Engineering", "channel"),
                ("Architecture", "tag"),
                ("FastAPI", "keyword"),
                ("SQLite", "keyword"),
            ],
            "topics": [
                ("Relational Schema & Foreign Keys", "Enabled PRAGMA foreign_keys=ON for cascade deletes.", 0.0),
                ("Transcript Ingestion Pipeline", "Supporting .txt, .vtt, and .json transcript uploads.", 130.0),
            ],
            "action_items": [
                ("Add automated test coverage for VTT and JSON transcript parsers", "Liam O'Connor", "Dec 16", False),
                ("Document ER diagram and API endpoints in README", "Marcus Vance", "Dec 17", False),
            ],
            "segments": [
                ("Marcus Vance", 0.0, 42.0, "Let's walk through our SQLite schema for the meeting platform. We have seven core tables with foreign keys pointing to meetings.", "neutral"),
                ("Liam O'Connor", 42.0, 90.0, "Make sure we enable PRAGMA foreign_keys=ON on every SQLite connection so deleting a meeting cleanly cascades to segments and action items.", "neutral"),
                ("Marcus Vance", 90.0, 130.0, "Good catch—that's already wired into the SQLAlchemy connect event listener.", "positive"),
                ("Alex Rivera", 130.0, 185.0, "What about users uploading their own transcripts? We should support .txt, .vtt, and .json seamlessly.", "question"),
                ("Liam O'Connor", 185.0, 235.0, "I built a unified parser that handles WebVTT timestamps, JSON segment arrays, and plain Speaker: text lines, and then auto-generates topics and action items.", "positive"),
                ("Marcus Vance", 235.0, 280.0, "Perfect. Liam, please add unit tests for all three formats, and I will document the schema in our README.", "neutral"),
            ],
            "comments": [],
        },
        {
            "title": "Design System Critique — Fireflies Aesthetic",
            "date": now - timedelta(days=4, hours=1),
            "duration_seconds": 240,
            "platform": "Zoom",
            "host_name": "Priya Nair",
            "summary_overview": (
                "Reviewed the visual hierarchy, typography, and color tokens for the workspace. "
                "Confirmed the signature indigo/violet AI accents, crisp neutral borders, and "
                "accessible contrast across both light and dark modes."
            ),
            "participants": [
                ("Priya Nair", "priya@acme.io", "Host"),
                ("Sarah Chen", "sarah@acme.io", "PM Lead"),
                ("Alex Rivera", "alex@acme.io", "Engineering Manager"),
            ],
            "tags": [
                ("Design", "channel"),
                ("UI/UX", "tag"),
                ("Dark Mode", "keyword"),
            ],
            "topics": [
                ("Color Palette & Brand Tokens", "Paired slate neutrals with Fireflies purple (#6D28D9) and amber CTAs.", 0.0),
                ("Split-Screen Notepad Ergonomics", "Balanced 45/55 split between AI Summary and Transcript.", 125.0),
            ],
            "action_items": [
                ("Verify WCAG AA contrast on dark mode transcript highlights", "Priya Nair", "Dec 15", True),
                ("Add collapsible left sidebar for smaller laptop viewports", "Alex Rivera", "Dec 18", False),
            ],
            "segments": [
                ("Priya Nair", 0.0, 48.0, "Today we're reviewing the Fireflies Notepad aesthetic. We want a calm, high-contrast canvas where the transcript and summary breathe.", "neutral"),
                ("Sarah Chen", 48.0, 96.0, "The purple AI badges for AskFred and key topics immediately signal what's AI-generated versus raw dialogue.", "positive"),
                ("Alex Rivera", 96.0, 150.0, "How should the split-screen behave on 13-inch laptops?", "question"),
                ("Priya Nair", 150.0, 198.0, "Let's make the left navigation sidebar collapsible and keep a 45-55 split between the summary panel and the transcript panel.", "positive"),
                ("Sarah Chen", 198.0, 240.0, "Love it. Also let's include a dark mode toggle in the top navbar for late-night review sessions.", "positive"),
            ],
            "comments": [],
        },
        {
            "title": "Customer Onboarding Check-in — Nova Health",
            "date": now - timedelta(days=6),
            "duration_seconds": 210,
            "platform": "Google Meet",
            "host_name": "Sarah Chen",
            "summary_overview": (
                "30-day onboarding review with Nova Health. Their clinical operations team is "
                "saving 6 hours per week using automated meeting summaries and requested tag-based "
                "filtering for HIPAA-safe internal retrospectives."
            ),
            "participants": [
                ("Sarah Chen", "sarah@acme.io", "Host"),
                ("Dr. Maya Patel", "maya@novahealth.org", "Clinical Ops"),
            ],
            "tags": [
                ("Customer Success", "channel"),
                ("Onboarding", "tag"),
                ("Healthcare", "keyword"),
            ],
            "topics": [
                ("30-Day Usage & Time Savings", "Nova Health logged 42 meetings in their first month.", 0.0),
                ("Channel & Tag Filtering Request", "Requested quick tag filters in the Meetings Library.", 110.0),
            ],
            "action_items": [
                ("Enable tag filtering on the Meetings dashboard", "Sarah Chen", "Dec 20", False),
                ("Schedule 60-day executive business review", "Dr. Maya Patel", "Jan 10", False),
            ],
            "segments": [
                ("Sarah Chen", 0.0, 45.0, "Hi Dr. Patel! How has the first month been for your clinical operations team?", "neutral"),
                ("Dr. Maya Patel", 45.0, 105.0, "It's been transformative. We've logged 42 meetings and saved at least six hours a week on follow-up notes.", "positive"),
                ("Sarah Chen", 105.0, 155.0, "That's wonderful to hear. Are there any friction points we can smooth out?", "question"),
                ("Dr. Maya Patel", 155.0, 210.0, "Being able to filter the meetings library by custom tags like 'Retrospective' or 'Clinical' would save us a lot of scrolling.", "neutral"),
            ],
            "comments": [],
        },
    ]

    for m_data in sample_meetings:
        meeting = Meeting(
            title=m_data["title"],
            date=m_data["date"],
            duration_seconds=m_data["duration_seconds"],
            platform=m_data["platform"],
            host_name=m_data["host_name"],
            summary_overview=m_data["summary_overview"],
        )
        db.add(meeting)
        db.flush()

        for idx, (name, email, role) in enumerate(m_data["participants"]):
            db.add(
                Participant(
                    meeting_id=meeting.id,
                    name=name,
                    email=email,
                    role=role,
                    avatar_color=AVATAR_COLORS[idx % len(AVATAR_COLORS)],
                )
            )

        for tag_name, kind in m_data["tags"]:
            db.add(MeetingTag(meeting_id=meeting.id, name=tag_name, kind=kind))

        for idx, (topic_title, topic_summary, ts) in enumerate(m_data["topics"]):
            db.add(
                MeetingTopic(
                    meeting_id=meeting.id,
                    title=topic_title,
                    summary=topic_summary,
                    timestamp_seconds=ts,
                    order_index=idx,
                )
            )

        for text, assignee, due_date, completed in m_data["action_items"]:
            db.add(
                ActionItem(
                    meeting_id=meeting.id,
                    text=text,
                    assignee=assignee,
                    due_date=due_date,
                    is_completed=completed,
                )
            )

        segment_objs = []
        for idx, (speaker, start, end, text, sentiment) in enumerate(m_data["segments"]):
            seg = TranscriptSegment(
                meeting_id=meeting.id,
                speaker_name=speaker,
                start_time=start,
                end_time=end,
                text=text,
                sentiment=sentiment,
                order_index=idx,
                is_highlighted=(idx == 1),
            )
            db.add(seg)
            segment_objs.append(seg)

        db.flush()

        for seg_idx, author, content, is_soundbite, sb_title in m_data["comments"]:
            if 0 <= seg_idx < len(segment_objs):
                db.add(
                    SegmentComment(
                        segment_id=segment_objs[seg_idx].id,
                        author_name=author,
                        content=content,
                        is_soundbite=is_soundbite,
                        soundbite_title=sb_title,
                    )
                )

    db.commit()
