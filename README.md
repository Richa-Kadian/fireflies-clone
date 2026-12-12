# Fireflies.ai Clone — Meeting Notes & Transcription Platform

An educational fullstack clone of **Fireflies.ai** built with **Next.js (TypeScript)**, **Python (FastAPI)**, and **SQLite** for the Scaler SDE Fullstack Assignment. It recreates the **Fireflies Notebook** (Meetings Library with channels rail and date-grouped meetings) and **Fireflies Notepad** (split-screen AI Summary + Smart Search / Conversation Intelligence + Interactive Transcript + AskFred AI + Pinned Media Player).

---

## Assignment Requirements & Implementation Status

### Mandatory Requirements
- **Meetings Library / Dashboard (`/`):** Date-grouped meetings list from SQLite with title, date, duration, participants, search, participant/date/tag filters, `All | Hosted` view toggle, recency/duration sorting, and navbar with user profile & settings.
- **Meeting / Transcript Detail View (`/meetings/[id]`):** Interactive speaker-labeled transcript with timestamps, bi-directional seek-bar synchronization, playback speed (`1x`–`2x`), ±10s skip, and in-transcript search (`Find or Replace`) with highlighted `<mark>` matches and Prev/Next jump.
- **AI Summary & Notes:** Executive overview (`General Summary`), keywords/channels, clickable topic chapters, and action items with AskFred `✦ Draft` quick actions.
- **Meeting & Action Item CRUD:** Create via `.txt`/`.vtt`/`.json` upload, pasted transcript, or form (`Capture` modal); edit metadata/participants/tags/overview; delete with confirmation modal; add/edit/complete/delete action items; persisted in SQLite.
- **Mocked / Placeholder Sections:** Live call bot (`Voice Agents`), third-party integrations (`/integrations`), team invites/sharing, and default logged-in user (`/settings`).

### Optional / Bonus Features Implemented
- **Real Sample Audio Playback:** Meeting 1 plays a locally hosted original WAV file (`/audio/sample_meeting.wav`) via HTML5 `<audio>`, while other meetings use a clearly badged `"Simulated"` timeline player.
- **Smart Search / Conversation Intelligence:** Dynamic AI Filters (`Questions`, `Tasks`, `Starred`, `Clips`), sentiment breakdown, and per-speaker talktime bars.
- **AskFred AI Chat:** Deterministic transcript-grounded Q&A with suggested prompts and clickable timestamp citations.
- **Highlights, Comments & Soundbites:** Star segments, attach notes, and clip named soundbites.
- **Global Search (`Ctrl + K`):** Searches across all meeting transcripts and jumps directly to the matching timestamp.
- **Export:** Download Markdown (`.md`), plain text (`.txt`), or Print / Save as PDF.
- **Dark Mode:** Persisted Light / Dark theme toggle matching Fireflies' `#121216` dark workspace.
- **Mobile Workspace & Connected Navigation:** Responsive 5-item mobile bottom navigation (`Home`, `Notebook`, `Capture`, `Calendar`, `Analytics`), Home Personal Assistant (`Daily Brief`, `Meeting Prep`, `Tasks` drawers & preferences), shared Capture bottom sheet, `/profile`, `/calendar` (`scheduled_meetings` SQLite CRUD), `/analytics` (with dismissible demo upgrade sheet), `/ai-skills` (Discover / Active / Feed), and route-aware back navigation.

---

## Tech Stack

- **Frontend:** Next.js 16 (App Router, TypeScript), Tailwind CSS v4, Lucide React
- **Backend:** Python 3.12, FastAPI, SQLAlchemy 2.0, Pydantic v2, Uvicorn
- **Database:** SQLite (`backend/fireflies.db`) with enforced foreign key cascades (`PRAGMA foreign_keys=ON`)

---

## Architecture Diagram

```mermaid
flowchart LR
  User[Browser UI] --> NextJS[Next.js App Router Frontend]
  NextJS -->|REST JSON / Multipart| FastAPI[FastAPI Backend]
  FastAPI --> Parser[Transcript Parser & AI Insights]
  FastAPI --> AskFred[AskFred Grounded Q&A]
  FastAPI --> SQLite[(SQLite fireflies.db)]
```

---

## Database ER Diagram & Schema

```mermaid
erDiagram
  MEETINGS ||--o{ PARTICIPANTS : has
  MEETINGS ||--o{ TRANSCRIPT_SEGMENTS : contains
  MEETINGS ||--o{ ACTION_ITEMS : tracks
  MEETINGS ||--o{ MEETING_TOPICS : outlines
  MEETINGS ||--o{ MEETING_TAGS : categorized_by
  TRANSCRIPT_SEGMENTS ||--o{ SEGMENT_COMMENTS : annotated_with
  SCHEDULED_MEETINGS {
    int id PK
    string title
    datetime scheduled_at
    int duration_minutes
    string status
  }
  FEEDBACK {
    int id PK
    int rating
    string comment
    string author_name
  }
```

All child tables enforce foreign key constraints with `ON DELETE CASCADE` (via `PRAGMA foreign_keys=ON` and non-destructive column migrations in `backend/app/database.py`):

1. **`meetings`**: `id` (PK), `title`, `date`, `duration_seconds`, `platform`, `host_name`, `summary_overview`, `media_filename`, `media_type`, `media_path`, `processing_status`, `processing_error`, `language`, `capture_source`, `created_at`, `updated_at`
2. **`participants`**: `id` (PK), `meeting_id` (FK → `meetings.id`), `name`, `email`, `role`, `avatar_color`
3. **`transcript_segments`**: `id` (PK), `meeting_id` (FK → `meetings.id`), `speaker_name`, `start_time`, `end_time`, `text`, `is_highlighted`, `sentiment`, `order_index`
4. **`action_items`**: `id` (PK), `meeting_id` (FK → `meetings.id`), `text`, `assignee`, `due_date`, `is_completed`, `created_at`
5. **`meeting_topics`**: `id` (PK), `meeting_id` (FK → `meetings.id`), `title`, `summary`, `timestamp_seconds`, `order_index`
6. **`meeting_tags`**: `id` (PK), `meeting_id` (FK → `meetings.id`), `name`, `kind` (`tag` | `keyword` | `channel`)
7. **`segment_comments`**: `id` (PK), `segment_id` (FK → `transcript_segments.id`), `author_name`, `content`, `is_soundbite`, `soundbite_title`, `created_at`
8. **`feedback`**: `id` (PK), `rating` (`1`–`5`), `comment`, `author_name`, `created_at`
9. **`scheduled_meetings`**: `id` (PK), `title`, `scheduled_at` (indexed), `duration_minutes`, `meeting_link`, `participants_text`, `status`, `created_at`

> **Note on Notifications & UI Preferences:** Notifications are derived on the client from SQLite meetings/action items/scheduled meetings, with read/unread state persisted in `localStorage` (`fireflies_read_notification_ids_v1`). Personal Assistant toggles and Calendar notetaker preferences are also persisted in `localStorage`.

---

## API Endpoint Overview

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check |
| `POST` | `/api/admin/reset-demo` | Restore the 5 default seeded demo meetings (disabled by default: returns `403` unless `ENABLE_DEMO_RESET=true` or `X-Admin-Token` matches `ADMIN_RESET_TOKEN`) |
| `GET` | `/api/meetings` | List meetings (`search`, `participant`, `tag`, `date_from`, `date_to`, `sort`) |
| `GET` | `/api/meetings/search/global` | Global search across all meeting transcripts (`q`) |
| `GET` | `/api/meetings/{id}` | Get full meeting detail (transcript, summary, topics, action items) |
| `POST` | `/api/meetings` | Create meeting from form or pasted transcript |
| `POST` | `/api/meetings/upload` | Upload `.txt`, `.vtt`, or `.json` transcript file (max 5 MB) |
| `POST` | `/api/meetings/upload-media` | Upload `.mp3`, `.wav`, `.m4a`, `.webm`, `.ogg`, `.mp4`, or `.mov` recording (max 50 MB) to `backend/uploads/media/` and attempt optional STT |
| `GET` | `/api/meetings/{id}/media` | Stream stored audio/video file for a meeting (`FileResponse`) |
| `POST` | `/api/meetings/{id}/transcript` | Attach/parse raw transcript on an existing media meeting & regenerate summary/action items |
| `POST` | `/api/meetings/{id}/regenerate-summary` | Regenerate deterministic summary, topics, and action items from current transcript segments |
| `PATCH` | `/api/meetings/{id}` | Update meeting metadata, participants, tags, or summary |
| `DELETE` | `/api/meetings/{id}` | Delete meeting and cascade related records (also removes stored media file) |
| `POST` | `/api/meetings/{id}/ask` | AskFred AI Q&A grounded in the meeting transcript |
| `GET` | `/api/meetings/{id}/export` | Export meeting summary & transcript as `.md` or `.txt` |
| `POST` | `/api/meetings/{id}/action-items` | Add an action item |
| `PATCH` | `/api/action-items/{item_id}` | Edit or toggle completion of an action item |
| `DELETE` | `/api/action-items/{item_id}` | Delete an action item |
| `PATCH` | `/api/segments/{segment_id}` | Edit speaker/text or toggle highlight on a transcript segment |
| `POST` | `/api/segments/{segment_id}/comments` | Add a comment or clip a soundbite on a transcript segment |
| `DELETE` | `/api/segments/comments/{comment_id}` | Delete a comment or soundbite |
| `POST` | `/api/feedback` | Persist user rating (`1`–`5`) and optional comment in SQLite |
| `GET` | `/api/scheduled-meetings` | List locally scheduled demo meetings ordered by `scheduled_at` |
| `POST` | `/api/scheduled-meetings` | Create a locally scheduled demo meeting (validates `http://`/`https://` link) |
| `PATCH` | `/api/scheduled-meetings/{id}` | Update a locally scheduled demo meeting |
| `DELETE` | `/api/scheduled-meetings/{id}` | Delete a locally scheduled demo meeting |

---

## Setup & Running Locally

### 1. Backend (FastAPI + SQLite)

```bash
cd backend
python -m venv venv
# Windows PowerShell:
.\venv\Scripts\activate
# macOS/Linux:
# source venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

- FastAPI runs at `http://localhost:8000` (Swagger UI at `http://localhost:8000/docs`).
- On startup, SQLite tables are created automatically and **5 sample meetings** are seeded idempotently.

### 2. Frontend (Next.js TypeScript)

```bash
cd frontend
npm install
npm run dev
```

- Frontend runs at `http://localhost:3000`.
- Copy `frontend/.env.example` to `frontend/.env.local` and set `NEXT_PUBLIC_API_URL=http://localhost:8000`.

---

## Testing & Verification

- **Backend (`cd backend && .\venv\Scripts\pytest.exe -v`):** **7/7 tests passing** in `backend/tests/test_api.py` (`test_seed_idempotency`, `test_full_meeting_lifecycle`, `test_upload_txt_vtt_json_formats`, `test_media_upload_streaming_and_named_action_extraction`, `test_validation_errors_and_demo_reset`, `test_nitin_coding_competition_summary_and_regeneration`, `test_scheduled_meetings_crud`), 0 warnings.
- **Backend Restart Persistence:** Verified across 3 `uvicorn` restarts using an isolated SQLite DB (`0` duplicate seeds, `0` orphaned rows after cascade delete).
- **Frontend (`cd frontend && npx tsc --noEmit && npm run lint && npm run build`):** Passed with 0 TypeScript errors, 0 ESLint errors/warnings, and clean production build across `/`, `/home`, `/profile`, `/calendar`, `/analytics`, `/ai-skills`, `/meetings/[id]`, `/integrations`, and `/settings`.
- **Browser E2E QA (Playwright):** Verified at `360×800`, `390×844`, `430×932` mobile and `1440×900` desktop viewports with 0 console errors and 0 failed `/api/` requests, covering Home, Personal Assistant drawers, Capture bottom sheet, Mobile Notebook, Profile, Calendar CRUD, Analytics, AI Skills, Notifications, Notepad sync, and shared data consistency.

---

## Deployment Instructions (Vercel + Render)

1. **Backend on Render:**
   - Connect the public GitHub repo to Render using `render.yaml` (`rootDir: backend`, persistent disk mounted at `/var/data` with `DATABASE_URL=sqlite:////var/data/fireflies.db`).
   - Set `ALLOWED_ORIGINS` to your Vercel production URL (e.g. `https://your-app.vercel.app`).
2. **Frontend on Vercel:**
   - Import the repo in Vercel with Root Directory set to `frontend` (`frontend/vercel.json`).
   - Set `NEXT_PUBLIC_API_URL` to your Render HTTPS URL (e.g. `https://fireflies-clone-api.onrender.com`).

---

## Screenshots (`docs/screenshots/`)

- `docs/screenshots/01_meetings_notebook.png` — Meetings Notebook (Light Mode)
- `docs/screenshots/08_dark_notebook.png` — Meetings Notebook (Dark Mode)
- `docs/screenshots/02_meeting_notepad.png` — Fireflies Notepad & Pinned Media Player
- `docs/screenshots/03_smart_search_intel.png` — Smart Search / Conversation Intelligence
- `docs/screenshots/04_meeting_info_modal.png` — Meeting Info Modal
- `docs/screenshots/05_dark_mode_notepad.png` — Dark Mode Notepad + AskFred + Action Items
- `docs/screenshots/06_integrations.png` — Integrations Hub (Coming Soon)
- `docs/screenshots/07_mobile_notebook.png` — Responsive Mobile Layout (390×844)
- `docs/screenshots/mobile_home.png` — Mobile Home Dashboard & Personal Assistant
- `docs/screenshots/mobile_capture_sheet.png` — Shared Mobile Capture Bottom Sheet
- `docs/screenshots/mobile_notebook.png` — Mobile Week-Grouped Notebook & Channel Bar
- `docs/screenshots/mobile_profile.png` — Mobile Profile & Storage View
- `docs/screenshots/mobile_calendar.png` — Mobile Calendar & Local Scheduling
- `docs/screenshots/mobile_analytics.png` — Mobile Analytics & Upgrade Preview Modal

---

## Known Limitations & Future Improvements

- **Speech-to-Text Engine Unconfigured by Default:** `backend/app/services/transcription.py` supports optional local `faster-whisper` or `OPENAI_API_KEY`, but neither is installed/configured in the default local environment (`faster_whisper: False`, `whisper: False`). Recorded or uploaded audio/video files are saved to `backend/uploads/media/` and streamed via `GET /api/meetings/{id}/media` for real playback, and users attach/paste/upload transcripts via `POST /api/meetings/{id}/transcript` without fabricated STT output.
- **Simulated Timeline for Transcript-Only Meetings:** Meeting 1 plays `/audio/sample_meeting.wav` and media-uploaded meetings play their stored audio/video via HTML5 `<audio>`/`<video>`, while transcript-only meetings use a clearly badged `"Simulated"` timeline.
- **Deterministic AI & Mocked Auth:** Summaries, action items, and AskFred run deterministically in Python without external LLM keys, live meeting bot joining is simulated, and user auth is mocked (`Alex Rivera`).
- **Future Improvements:** Add optional PostgreSQL migration, S3 audio storage, Whisper async STT queue, and OAuth2/JWT team workspaces.

---

## Documentation

- [Deployment Guide](./docs/DEPLOYMENT.md)
