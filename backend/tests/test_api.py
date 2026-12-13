import json
import os
import sys
from fastapi.testclient import TestClient

# Ensure backend root is on path and use an isolated test DB
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
os.environ["DATABASE_URL"] = "sqlite:///./test_fireflies.db"

from app.main import app  # noqa: E402
from app.database import Base, SessionLocal, engine  # noqa: E402
from app.models import (  # noqa: E402
    ActionItem,
    Meeting,
    MeetingTag,
    MeetingTopic,
    Participant,
    SegmentComment,
    TranscriptSegment,
)
from app.seed import seed_database  # noqa: E402


def setup_module():
    if os.path.exists("test_fireflies.db"):
        os.remove("test_fireflies.db")
    Base.metadata.create_all(bind=engine)


def teardown_module():
    engine.dispose()
    if os.path.exists("test_fireflies.db"):
        os.remove("test_fireflies.db")


def test_seed_idempotency():
    db = SessionLocal()
    try:
        seed_database(db)
        first_count = db.query(Meeting).count()
        seed_database(db)
        second_count = db.query(Meeting).count()
        assert first_count == 5
        assert second_count == 5
    finally:
        db.close()


def test_full_meeting_lifecycle():
    with TestClient(app) as client:
        # 1. Seeded meetings should exist
        res = client.get("/api/meetings")
        assert res.status_code == 200
        meetings = res.json()
        assert len(meetings) >= 5

        # 2. Search, filter, and sort
        assert len(client.get("/api/meetings?search=Roadmap").json()) >= 1
        assert len(client.get("/api/meetings?participant=Sarah").json()) >= 1
        assert len(client.get("/api/meetings?tag=Engineering").json()) >= 1
        oldest = client.get("/api/meetings?sort=oldest").json()
        newest = client.get("/api/meetings?sort=newest").json()
        assert oldest[0]["id"] != newest[0]["id"]

        # 3. Create a new meeting from raw transcript
        create_res = client.post(
            "/api/meetings",
            json={
                "title": "Sprint 15 Retrospective",
                "platform": "Zoom",
                "participants": ["Alex Rivera", "Jordan Lee"],
                "tags": ["Engineering", "Retro"],
                "raw_transcript": "[00:00] Alex Rivera: Let's review what went well.\n[00:15] Jordan Lee: We will automate CI checks next week.",
            },
        )
        assert create_res.status_code == 201
        created = create_res.json()
        assert created["title"] == "Sprint 15 Retrospective"
        assert len(created["transcript_segments"]) == 2
        assert len(created["action_items"]) >= 1
        mid = created["id"]
        seg_id = created["transcript_segments"][0]["id"]

        # 4. Update meeting metadata
        patch_res = client.patch(
            f"/api/meetings/{mid}",
            json={"title": "Sprint 15 Retro (Updated)", "participants": ["Alex Rivera", "Jordan Lee", "Samira"]},
        )
        assert patch_res.status_code == 200
        assert patch_res.json()["title"] == "Sprint 15 Retro (Updated)"
        assert len(patch_res.json()["participants"]) == 3

        # 5. Segment edit, highlight, comment, and soundbite
        seg_patch = client.patch(
            f"/api/segments/{seg_id}",
            json={"speaker_name": "Alex R.", "text": "Let's review wins.", "is_highlighted": True},
        )
        assert seg_patch.status_code == 200
        assert seg_patch.json()["is_highlighted"] is True

        cmt_res = client.post(
            f"/api/segments/{seg_id}/comments",
            json={"content": "Great opener!", "is_soundbite": True, "soundbite_title": "Opening Win"},
        )
        assert cmt_res.status_code == 201
        cmt_id = cmt_res.json()["id"]

        # 6. Action item CRUD
        ai_res = client.post(
            f"/api/meetings/{mid}/action-items",
            json={"text": "Publish retro notes", "assignee": "Alex Rivera"},
        )
        assert ai_res.status_code == 201
        ai_id = ai_res.json()["id"]

        toggle_res = client.patch(f"/api/action-items/{ai_id}", json={"is_completed": True})
        assert toggle_res.status_code == 200
        assert toggle_res.json()["is_completed"] is True

        # 7. AskFred Q&A + Export MD/TXT + Global search
        ask_res = client.post(f"/api/meetings/{mid}/ask", json={"question": "What are the action items?"})
        assert ask_res.status_code == 200
        assert "Publish retro notes" in ask_res.json()["answer"]

        md_export = client.get(f"/api/meetings/{mid}/export?format=md")
        assert md_export.status_code == 200
        assert "# Sprint 15 Retro (Updated)" in md_export.text

        txt_export = client.get(f"/api/meetings/{mid}/export?format=txt")
        assert txt_export.status_code == 200
        assert "ACTION ITEMS" in txt_export.text

        search_res = client.get("/api/meetings/search/global?q=automate")
        assert search_res.status_code == 200
        assert len(search_res.json()) >= 1

        # 8. Delete meeting and verify SQLite cascade deletion
        del_res = client.delete(f"/api/meetings/{mid}")
        assert del_res.status_code == 204
        assert client.get(f"/api/meetings/{mid}").status_code == 404

        db = SessionLocal()
        try:
            assert db.query(TranscriptSegment).filter(TranscriptSegment.meeting_id == mid).count() == 0
            assert db.query(Participant).filter(Participant.meeting_id == mid).count() == 0
            assert db.query(ActionItem).filter(ActionItem.meeting_id == mid).count() == 0
            assert db.query(MeetingTopic).filter(MeetingTopic.meeting_id == mid).count() == 0
            assert db.query(MeetingTag).filter(MeetingTag.meeting_id == mid).count() == 0
            assert db.query(SegmentComment).filter(SegmentComment.id == cmt_id).count() == 0
        finally:
            db.close()


def test_upload_txt_vtt_json_formats():
    with TestClient(app) as client:
        # TXT upload
        txt_res = client.post(
            "/api/meetings/upload",
            data={"title": "TXT Upload Test", "platform": "Uploaded", "participants": "Alice, Bob", "tags": "QA"},
            files={"file": ("notes.txt", b"[00:00] Alice: Hello team.\n[00:12] Bob: We will ship today.", "text/plain")},
        )
        assert txt_res.status_code == 201
        txt_id = txt_res.json()["id"]
        assert len(txt_res.json()["transcript_segments"]) == 2

        # VTT upload
        vtt_body = b"WEBVTT\n\n00:00:00.000 --> 00:00:10.000\n<v Alice>Welcome to the VTT sync.</v>\n\n00:00:10.000 --> 00:00:22.000\nBob: Thanks Alice!\n"
        vtt_res = client.post(
            "/api/meetings/upload",
            data={"title": "VTT Upload Test", "platform": "Uploaded"},
            files={"file": ("meeting.vtt", vtt_body, "text/vtt")},
        )
        assert vtt_res.status_code == 201
        vtt_id = vtt_res.json()["id"]
        assert len(vtt_res.json()["transcript_segments"]) == 2

        # JSON upload
        json_body = json.dumps([
            {"speaker": "Dana", "start": 0, "end": 12, "text": "JSON segment one."},
            {"speaker": "Eli", "start": 12, "end": 25, "text": "We should test JSON export."},
        ]).encode("utf-8")
        json_res = client.post(
            "/api/meetings/upload",
            data={"title": "JSON Upload Test", "platform": "Uploaded"},
            files={"file": ("meeting.json", json_body, "application/json")},
        )
        assert json_res.status_code == 201
        json_id = json_res.json()["id"]
        assert len(json_res.json()["transcript_segments"]) == 2

        # Cleanup uploaded test meetings
        for mid in (txt_id, vtt_id, json_id):
            assert client.delete(f"/api/meetings/{mid}").status_code == 204


def test_media_upload_streaming_and_named_action_extraction():
    with TestClient(app) as client:
        # Unsupported media extension
        bad = client.post(
            "/api/meetings/upload-media",
            data={"title": "Bad Media"},
            files={"file": ("virus.exe", b"mz", "application/octet-stream")},
        )
        assert bad.status_code == 400

        # Valid WAV upload
        wav_bytes = b"RIFF$\x00\x00\x00WAVEfmt \x10\x00\x00\x00\x01\x00\x01\x00@\x1f\x00\x00@\x1f\x00\x00\x01\x00\x08\x00data\x00\x00\x00\x00"
        up = client.post(
            "/api/meetings/upload-media",
            data={"title": "Local Mic Test", "platform": "Local Recording", "duration_seconds": "15"},
            files={"file": ("sample.wav", wav_bytes, "audio/wav")},
        )
        assert up.status_code == 201
        m = up.json()
        mid = m["id"]
        assert m["media_path"] == f"/api/meetings/{mid}/media"

        # Stream media back
        stream = client.get(f"/api/meetings/{mid}/media")
        assert stream.status_code == 200
        assert stream.content == wav_bytes

        # Attach transcript with named assignees & due date
        tx = (
            "00:00 Alex: Rahul, please complete the registration page by December 16.\n"
            "00:15 Alex: Priya will prepare the promotional poster.\n"
        )
        att = client.post(f"/api/meetings/{mid}/transcript", data={"raw_transcript": tx})
        assert att.status_code == 200
        att_data = att.json()
        assert "### Meeting Scope" in (att_data["summary_overview"] or "")
        assignees = {a["assignee"]: a for a in att_data["action_items"]}
        assert "Rahul" in assignees
        assert assignees["Rahul"]["due_date"].endswith("-12-16")
        assert "Priya" in assignees

        # Delete meeting & confirm media endpoint returns 404
        assert client.delete(f"/api/meetings/{mid}").status_code == 204
        assert client.get(f"/api/meetings/{mid}/media").status_code == 404


def test_validation_errors_and_demo_reset():
    with TestClient(app) as client:
        # Unsupported file extension
        bad_ext = client.post(
            "/api/meetings/upload",
            data={"title": "Bad Ext"},
            files={"file": ("audio.pdf", b"fake", "application/pdf")},
        )
        assert bad_ext.status_code == 400

        # Empty file
        empty_file = client.post(
            "/api/meetings/upload",
            data={"title": "Empty File"},
            files={"file": ("empty.txt", b"", "text/plain")},
        )
        assert empty_file.status_code == 400

        # Oversized file (> 5 MB)
        big_file = client.post(
            "/api/meetings/upload",
            data={"title": "Too Big"},
            files={"file": ("big.txt", b"a" * (5 * 1024 * 1024 + 10), "text/plain")},
        )
        assert big_file.status_code == 413

        # Missing meeting ID
        assert client.get("/api/meetings/999999").status_code == 404

        # Negative duration / timestamp validation
        neg_dur = client.post(
            "/api/meetings",
            json={"title": "Invalid Duration", "duration_seconds": -10, "participants": []},
        )
        assert neg_dur.status_code == 422

        neg_ts = client.post(
            "/api/meetings",
            json={
                "title": "Invalid Timestamp",
                "segments": [{"speaker_name": "Alex", "start_time": -5.0, "text": "Bad"}],
            },
        )
        assert neg_ts.status_code == 422

        # Reset demo data endpoint: disabled by default (403), allowed with ENABLE_DEMO_RESET=true
        os.environ.pop("ENABLE_DEMO_RESET", None)
        os.environ.pop("ADMIN_RESET_TOKEN", None)
        assert client.post("/api/admin/reset-demo").status_code == 403

        os.environ["ENABLE_DEMO_RESET"] = "true"
        reset_res = client.post("/api/admin/reset-demo")
        assert reset_res.status_code == 200
        assert reset_res.json()["meetings_count"] == 5
        os.environ.pop("ENABLE_DEMO_RESET", None)

        # Feedback persistence & validation
        bad_fb = client.post("/api/feedback", json={"rating": 6, "comment": "Invalid"})
        assert bad_fb.status_code == 422
        good_fb = client.post("/api/feedback", json={"rating": 5, "comment": "Great Home UI!"})
        assert good_fb.status_code == 201
        assert good_fb.json()["rating"] == 5


def test_nitin_coding_competition_summary_and_regeneration():
    transcript = (
        "00:00 Nitin: We are discussing the college coding competition.\n"
        "00:15 Rahul: I will create the registration website.\n"
        "00:30 Priya: I will prepare the event poster.\n"
        "00:45 Nitin: The registration deadline is Friday.\n"
    )
    with TestClient(app) as client:
        res = client.post(
            "/api/meetings",
            json={
                "title": "College Coding Competition Planning",
                "platform": "Google Meet",
                "participants": ["Nitin", "Rahul", "Priya"],
                "raw_transcript": transcript,
            },
        )
        assert res.status_code == 201
        data = res.json()
        mid = data["id"]
        assert "coding" in (data["summary_overview"] or "").lower() or "competition" in (data["summary_overview"] or "").lower()
        assert len(data["topics"]) >= 1
        action_texts = " ".join(a["text"] for a in data["action_items"]).lower()
        assert "registration website" in action_texts
        assert "event poster" in action_texts

        # Edit segment and regenerate summary
        seg_id = data["transcript_segments"][0]["id"]
        assert client.patch(
            f"/api/segments/{seg_id}",
            json={"text": "We are organizing the annual hackathon competition."},
        ).status_code == 200
        regen = client.post(f"/api/meetings/{mid}/regenerate-summary")
        assert regen.status_code == 200
        assert "hackathon" in (regen.json()["summary_overview"] or "").lower()

        assert client.delete(f"/api/meetings/{mid}").status_code == 204


def test_media_upload_streaming_and_named_action_extraction():
    with TestClient(app) as client:
        # Unsupported media extension
        bad = client.post(
            "/api/meetings/upload-media",
            data={"title": "Bad Media"},
            files={"file": ("virus.exe", b"mz", "application/octet-stream")},
        )
        assert bad.status_code == 400

        # Valid WAV upload
        wav_bytes = b"RIFF$\x00\x00\x00WAVEfmt \x10\x00\x00\x00\x01\x00\x01\x00@\x1f\x00\x00@\x1f\x00\x00\x01\x00\x08\x00data\x00\x00\x00\x00"
        up = client.post(
            "/api/meetings/upload-media",
            data={"title": "Local Mic Test", "platform": "Local Recording", "duration_seconds": "15"},
            files={"file": ("sample.wav", wav_bytes, "audio/wav")},
        )
        assert up.status_code == 201
        m = up.json()
        mid = m["id"]
        assert m["media_path"] == f"/api/meetings/{mid}/media"

        # Stream media back
        stream = client.get(f"/api/meetings/{mid}/media")
        assert stream.status_code == 200
        assert stream.content == wav_bytes

        # Attach transcript with named assignees & due date
        tx = (
            "00:00 Alex: Rahul, please complete the registration page by December 16.\n"
            "00:15 Alex: Priya will prepare the promotional poster.\n"
        )
        att = client.post(f"/api/meetings/{mid}/transcript", data={"raw_transcript": tx})
        assert att.status_code == 200
        att_data = att.json()
        assert "### Meeting Scope" in (att_data["summary_overview"] or "")
        assignees = {a["assignee"]: a for a in att_data["action_items"]}
        assert "Rahul" in assignees
        assert assignees["Rahul"]["due_date"].endswith("-12-16")
        assert "Priya" in assignees

        # Delete meeting & confirm media endpoint returns 404
        assert client.delete(f"/api/meetings/{mid}").status_code == 204
        assert client.get(f"/api/meetings/{mid}/media").status_code == 404


def test_scheduled_meetings_crud():
    with TestClient(app) as client:
        # Invalid URL scheme rejected
        bad = client.post(
            "/api/scheduled-meetings",
            json={
                "title": "Bad Link",
                "scheduled_at": "2026-12-20T10:00:00Z",
                "duration_minutes": 30,
                "meeting_link": "javascript:alert(1)",
            },
        )
        assert bad.status_code == 400

        # Create scheduled meeting
        created = client.post(
            "/api/scheduled-meetings",
            json={
                "title": "QA Calendar Sync",
                "scheduled_at": "2026-12-20T10:00:00Z",
                "duration_minutes": 45,
                "meeting_link": "https://meet.google.com/abc-defg-hij",
                "participants_text": "Alex Rivera, Sarah Chen",
            },
        )
        assert created.status_code == 201
        sid = created.json()["id"]

        # List includes created item
        listed = client.get("/api/scheduled-meetings")
        assert listed.status_code == 200
        assert any(item["id"] == sid for item in listed.json())

        # Update
        patched = client.patch(
            f"/api/scheduled-meetings/{sid}",
            json={"title": "QA Calendar Sync Updated", "duration_minutes": 60},
        )
        assert patched.status_code == 200
        assert patched.json()["title"] == "QA Calendar Sync Updated"

        # Delete
        assert client.delete(f"/api/scheduled-meetings/{sid}").status_code == 204
        listed_after = client.get("/api/scheduled-meetings").json()
        assert not any(item["id"] == sid for item in listed_after)


def test_action_item_extraction_accuracy_and_dedup():
    with TestClient(app) as client:
        transcript = (
            "00:00 Richa Kadian: Today we are discussing the development of our college website.\n"
            "00:15 Richa Kadian: We will use Next.js for the frontend and FastAPI for the backend.\n"
            "00:30 Rahul: I will complete the login page by December 18.\n"
            "00:45 Priya: I will design the dashboard by December 19.\n"
            "01:00 Aman: Our total project budget is 15000 rupees.\n"
            "01:15 Richa Kadian: Nitin, please complete the database integration by December 20.\n"
            "01:30 Nitin: I will complete the database integration by December 20.\n"
            "01:45 Rahul: We need to test all API endpoints before deployment.\n"
            "02:00 Priya: I will prepare the testing documentation by December 21.\n"
        )
        res = client.post(
            "/api/meetings",
            json={
                "title": "Regression Extraction Test",
                "date": "2026-12-13T10:00:00Z",
                "raw_transcript": transcript,
            },
        )
        assert res.status_code == 201
        data = res.json()
        mid = data["id"]
        items = data["action_items"]
        texts = [i["text"] for i in items]

        # 1. No truncated "Use Next"
        assert not any(t.strip().lower() == "use next" for t in texts)
        # 2. Deduplicated Nitin task (should appear only once)
        db_tasks = [i for i in items if "database integration" in i["text"].lower()]
        assert len(db_tasks) == 1
        assert db_tasks[0]["assignee"] == "Nitin"
        assert db_tasks[0]["due_date"] == "2026-12-20"
        # 3. Priya's 02:00 testing documentation task included with due date
        doc_tasks = [i for i in items if "testing documentation" in i["text"].lower()]
        assert len(doc_tasks) == 1
        assert doc_tasks[0]["assignee"] == "Priya"
        assert doc_tasks[0]["due_date"] == "2026-12-21"
        # 4. Collective statement assigned to Team, not Rahul
        api_tasks = [i for i in items if "api endpoints" in i["text"].lower()]
        assert len(api_tasks) == 1
        assert api_tasks[0]["assignee"] == "Team"
        assert api_tasks[0]["due_date"] is None
        # 5. Meaningful chapter titles (no "Today & Discussing" or "December & Design")
        topic_titles = [t["title"] for t in data["topics"]]
        assert not any("Today &" in t or "December &" in t or "Final &" in t for t in topic_titles)

        # Safe regeneration preserves manually edited & completed tasks
        first_id = items[0]["id"]
        patched = client.patch(
            f"/api/action-items/{first_id}",
            json={"text": "Custom Manual Task Title", "assignee": "Aman", "due_date": "2026-12-22", "is_completed": True},
        )
        assert patched.status_code == 200
        regen = client.post(f"/api/meetings/{mid}/regenerate-summary")
        assert regen.status_code == 200
        regen_items = {i["id"]: i for i in regen.json()["action_items"]}
        assert first_id in regen_items
        assert regen_items[first_id]["text"] == "Custom Manual Task Title"
        assert regen_items[first_id]["is_completed"] is True

        assert client.delete(f"/api/meetings/{mid}").status_code == 204


def test_chat_persistence_and_context_routing():
    with TestClient(app) as client:
        c1 = client.post("/api/chats", json={"question": "What can you help me with?"})
        assert c1.status_code == 201
        cid = c1.json()["id"]
        assert c1.json()["title"] == "Ways I can help"
        assert "Summarize meetings" in c1.json()["messages"][1]["content"]

        # Follow-up message
        c2 = client.post(f"/api/chats/{cid}/messages", json={"question": "List my meetings"})
        assert c2.status_code == 200
        assert len(c2.json()["messages"]) == 4

        # Retrieve persisted conversation
        fetched = client.get(f"/api/chats/{cid}")
        assert fetched.status_code == 200
        assert len(fetched.json()["messages"]) == 4

        assert client.delete(f"/api/chats/{cid}").status_code == 204
