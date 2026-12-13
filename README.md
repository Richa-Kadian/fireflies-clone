# Fireflies.ai Clone — AI Meeting Notes & Transcription Platform

A fullstack web application modeled after the **Fireflies.ai** post-meeting workspace, built with **Next.js (TypeScript)**, **Python (FastAPI)**, and **SQLite**. The platform implements the Fireflies **Notebook** (date-grouped meetings library with channels, search, and filters) and **Notepad** (split-screen AI summary, interactive speaker-labeled transcript, bi-directional media player synchronization, action item tracking, and transcript-grounded Q&A).

---

## Live Demo

- **Frontend Application:** https://fireflies-clone-frontend-zvcz.onrender.com
- **Backend API:** https://fireflies-clone-backend-gg2q.onrender.com
- **Interactive API Docs (Swagger UI):** https://fireflies-clone-backend-gg2q.onrender.com/docs
- **GitHub Repository:** https://github.com/Richa-Kadian/fireflies-clone

> **Note:** Hosted on Render's free tier. Initial requests after periods of inactivity may experience a 30–60 second cold-start delay while the backend instance wakes up.

---

## Core Features

### Meetings Library & Notebook (`/`, `/home`)
- **Date-Grouped Meetings List:** Loads persisted meetings from SQLite with title, timestamp, duration, platform, host, participants, and channel/tag badges.
- **Search, Filtering & Sorting:** Filter by meeting title, participant name, date range (`date_from`, `date_to`), channel/tag, and `All | Hosted` scope; sort by recency or duration; one-click filter reset.
- **Global Transcript Search (`Ctrl + K`):** Searches across all meeting transcripts and navigates directly to the matching meeting and timestamp.
- **Responsive Workspace:** Full desktop dual-sidebar layout (primary icon rail + secondary Home/AskFred sidebar) and a dedicated 5-item mobile bottom navigation bar (`Home`, `Notebook`, `Capture`, `Calendar`, `Analytics`).

### Meeting Detail / Notepad (`/meetings/[id]`)
- **Interactive Transcript:** Speaker-labeled segments with timestamps, inline segment text/speaker editing, segment highlighting (starred), comments, and named soundbite clipping.
- **In-Transcript Search:** Find matches inside the active transcript with highlighted `<mark>` terms and next/previous navigation.
- **Bi-Directional Media Player Sync:** Clicking any transcript line seeks the player to that timestamp; continuous playback highlights and scrolls to the active segment. Supports `1x`–`2x` playback speed and ±10s skip.
  - Meeting 1 plays a bundled sample WAV file (`/audio/sample_meeting.wav`), and meetings with uploaded audio/video play their stored media via HTML5 `<audio>`/`<video>`.
  - Transcript-only meetings use a clearly labeled **Simulated** timeline player.
- **Deterministic Notes, Topics & Action Items:** Generates structured executive summaries, timestamped topic chapters, and named action items with assignee and due-date extraction. Supports manual action item creation, editing (title, assignee, due date, status), completion toggling, and deletion.
- **Export:** Download meeting notes and transcripts as Markdown (`.md`), plain text (`.txt`), or print/save as PDF via browser print.

### Capture, Tasks, Calendar & Workspace Modules
- **Capture Workflows:** Create meetings via form entry, pasted transcript text, `.txt`/`.vtt`/`.json` transcript file upload (up to 5 MB), or audio/video upload/browser recording (`.mp3`, `.wav`, `.m4a`, `.webm`, `.ogg`, `.mp4`, `.mov`, up to 50 MB).
- **Task Manager (`/welcome/tasks`):** Unified task view syncing meeting-linked action items and standalone tasks (`My Tasks` / `All Tasks`, grouping, status, assignee, due date) backed by SQLite.
- **AskFred Q&A (`/home`, `/meetings/[id]`):** Deterministic transcript-grounded Q&A returning clickable timestamp citations, with conversation history persisted in SQLite (`chat_conversations` and `chat_messages`).
- **Calendar & Meeting Prep (`/calendar`, `/welcome/meeting-prep`):** Local scheduled-meeting CRUD (`scheduled_meetings`) with link validation and talking points.
- **Additional Workspace Pages:** Daily Brief configuration (`/ai-skills/DailyBrief`), AI Skills (`/ai-skills`), Analytics (`/analytics`), Fred Bots (`/bots`), Scheduler (`/scheduler`), Email & Slack Assistants (`/assistants/email`, `/assistants/slack`), Integrations (`/integrations`), Upgrade (`/upgrade`), and Settings (`/settings`) with persisted Light/Dark theme (`ff_theme`).

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js `16.5.1` (App Router, Turbopack), React `19.3.1`, TypeScript `^5`, Tailwind CSS `4.3.3`, Lucide React `^1.91.0` |
| **Backend** | Python `3.12`, FastAPI `>=0.115.0`, SQLAlchemy `>=2.0.30`, Pydantic `>=2.7.0`, Uvicorn `>=0.30.0`, `python-multipart` |
| **Database** | SQLite (`fireflies.db`) with `PRAGMA foreign_keys=ON` cascade enforcement |
| **Testing** | `pytest`, TypeScript (`tsc --noEmit`), ESLint (`eslint-config-next`) |

---

## System Architecture

```mermaid
flowchart LR
  Browser[Browser Client] --> NextJS[Next.js App Router Frontend]
  NextJS -->|REST JSON / Multipart FormData| FastAPI[FastAPI Backend]
  FastAPI --> Parser[Transcript Parser & Deterministic Summarizer]
  FastAPI --> AskFred[AskFred Transcript Q&A]
  FastAPI --> Storage[Local Media Storage backend/uploads/media]
  FastAPI --> SQLite[(SQLite Database)]
```

1. **Client Layer:** The Next.js frontend communicates with the FastAPI backend over REST (`NEXT_PUBLIC_API_URL`) via `frontend/lib/api.ts`. Client-only UI preferences (theme, read notification IDs, and Personal Assistant panel toggles) are stored in `localStorage`.
2. **API & Service Layer:** FastAPI validates payloads using Pydantic v2 schemas, parses uploaded or pasted transcripts (`.txt`, `.vtt`, `.json`), runs deterministic summary/topic/action-item extraction (`transcript_parser.py`), and serves transcript-grounded Q&A (`askfred.py`).
3. **Persistence Layer:** SQLAlchemy ORM persists all meetings, transcripts, action items, topics, tags, comments, scheduled meetings, chats, daily brief settings, feedback, and demo bots to SQLite with cascading deletes enabled.

---

## Project Structure

```text
fireflies-clone/
├── README.md
├── render.yaml                       # Render backend deployment blueprint
├── backend/
│   ├── .env.example
│   ├── requirements.txt
│   ├── tests/
│   │   └── test_api.py               # FastAPI + SQLite integration test suite
│   └── app/
│       ├── main.py                   # App entry point, lifespan seeding, CORS, health & feedback
│       ├── database.py               # SQLAlchemy engine, PRAGMA foreign_keys=ON, migrations
│       ├── models.py                 # 13 SQLite ORM models
│       ├── schemas.py                # Pydantic request/response schemas
│       ├── seed.py                   # Idempotent 5-meeting demo seed script
│       ├── routers/
│       │   ├── meetings.py           # Meeting CRUD, upload, media streaming, search, export, AskFred
│       │   ├── action_items.py       # Meeting action items & standalone tasks CRUD
│       │   ├── segments.py           # Transcript segment edits, highlights, comments & soundbites
│       │   ├── calendar.py           # Scheduled meetings CRUD
│       │   └── chats.py              # AskFred chat history, Daily Brief config, demo bots
│       └── services/
│           ├── transcript_parser.py  # TXT/VTT/JSON parsing, deterministic summary/topics/tasks
│           ├── askfred.py            # Deterministic transcript-grounded Q&A & citations
│           └── transcription.py      # Optional Whisper STT hook (unconfigured by default)
└── frontend/
    ├── .env.example
    ├── package.json
    ├── next.config.ts
    ├── app/
    │   ├── page.tsx                  # Meetings Library / Notebook (/)
    │   ├── home/page.tsx             # Home AskFred & Personal Assistant workspace
    │   ├── meetings/[id]/page.tsx    # Split-screen Meeting Notepad & Media Player
    │   ├── welcome/tasks/page.tsx    # Task Manager
    │   ├── welcome/meeting-prep/     # Meeting Prep view
    │   ├── calendar/page.tsx         # Calendar & local scheduling
    │   ├── ai-skills/                # AI Skills & DailyBrief config
    │   ├── analytics/                # Analytics workspace
    │   ├── bots/                     # Fred Bots workspace
    │   ├── assistants/               # Email & Slack Assistant views
    │   ├── integrations/, scheduler/, settings/, profile/, uploads/, upgrade/, voice-agents/
    ├── components/
    │   ├── AppShell.tsx              # Shared desktop/mobile shell, navigation, profile menu
    │   ├── MediaPlayer.tsx           # Audio/video & simulated timeline player
    │   ├── CreateMeetingModal.tsx    # Capture modal (upload, paste, record, live-link)
    │   └── ...                       # Modals, drawers, sidebars, toast & theme providers
    └── lib/
        ├── api.ts                    # Typed REST API client
        ├── types.ts                  # Shared TypeScript interfaces
        ├── format.ts                 # Time, date, and formatting utilities
        └── notifications.ts          # Client notification derivation
```

---

## Database Design

All relational tables reside in SQLite with `PRAGMA foreign_keys=ON`. Child records linked to `meetings` or `transcript_segments` enforce `ON DELETE CASCADE`; `chat_conversations.meeting_id` uses `ON DELETE SET NULL`.

```mermaid
erDiagram
  MEETINGS ||--o{ PARTICIPANTS : has
  MEETINGS ||--o{ TRANSCRIPT_SEGMENTS : contains
  MEETINGS ||--o{ ACTION_ITEMS : tracks
  MEETINGS ||--o{ MEETING_TOPICS : outlines
  MEETINGS ||--o{ MEETING_TAGS : categorized_by
  MEETINGS ||--o{ CHAT_CONVERSATIONS : contextualizes
  TRANSCRIPT_SEGMENTS ||--o{ SEGMENT_COMMENTS : annotated_with
  CHAT_CONVERSATIONS ||--o{ CHAT_MESSAGES : contains

  MEETINGS {
    int id PK
    string title
    datetime date
    int duration_seconds
    string platform
    string host_name
    text summary_overview
    string media_path
    string processing_status
  }
  PARTICIPANTS {
    int id PK
    int meeting_id FK
    string name
    string email
    string role
  }
  TRANSCRIPT_SEGMENTS {
    int id PK
    int meeting_id FK
    string speaker_name
    float start_time
    float end_time
    text text
    bool is_highlighted
    string sentiment
    int order_index
  }
  ACTION_ITEMS {
    int id PK
    int meeting_id FK
    text text
    text description
    string status
    string assignee
    string due_date
    bool is_completed
  }
  MEETING_TOPICS {
    int id PK
    int meeting_id FK
    string title
    text summary
    float timestamp_seconds
    int order_index
  }
  MEETING_TAGS {
    int id PK
    int meeting_id FK
    string name
    string kind
  }
  SEGMENT_COMMENTS {
    int id PK
    int segment_id FK
    string author_name
    text content
    bool is_soundbite
    string soundbite_title
  }
  CHAT_CONVERSATIONS {
    int id PK
    string title
    int meeting_id FK
    datetime created_at
    datetime updated_at
  }
  CHAT_MESSAGES {
    int id PK
    int conversation_id FK
    string role
    text content
    text citations_json
  }
  SCHEDULED_MEETINGS {
    int id PK
    string title
    datetime scheduled_at
    int duration_minutes
    string status
  }
  DAILY_BRIEF_CONFIG {
    int id PK
    bool enabled
    string trigger_mode
    string frequency
    string schedule_time
    string scope
  }
  DEMO_BOTS {
    int id PK
    string name
    string role
    text prompt
  }
  FEEDBACK {
    int id PK
    int rating
    text comment
    string author_name
  }
```

### Table Summary (13 Tables)

| Table | Primary Key | Foreign Keys & Relationships |
| :--- | :--- | :--- |
| `meetings` | `id` | Parent entity for meeting metadata, summary, and media path |
| `participants` | `id` | `meeting_id` → `meetings.id` (`ON DELETE CASCADE`) |
| `transcript_segments` | `id` | `meeting_id` → `meetings.id` (`ON DELETE CASCADE`) |
| `action_items` | `id` | `meeting_id` → `meetings.id` (`ON DELETE CASCADE`, nullable for standalone tasks) |
| `meeting_topics` | `id` | `meeting_id` → `meetings.id` (`ON DELETE CASCADE`) |
| `meeting_tags` | `id` | `meeting_id` → `meetings.id` (`ON DELETE CASCADE`) |
| `segment_comments` | `id` | `segment_id` → `transcript_segments.id` (`ON DELETE CASCADE`) |
| `chat_conversations` | `id` | `meeting_id` → `meetings.id` (`ON DELETE SET NULL`, nullable) |
| `chat_messages` | `id` | `conversation_id` → `chat_conversations.id` (`ON DELETE CASCADE`) |
| `scheduled_meetings` | `id` | Standalone table for locally scheduled meetings and talking points |
| `daily_brief_config` | `id` | Standalone configuration row for Daily Brief preferences |
| `demo_bots` | `id` | Standalone table for custom Fred Bot definitions |
| `feedback` | `id` | Standalone table storing 1–5 star ratings and comments |

---

## API Overview

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health check |
| `POST` | `/api/admin/reset-demo` | Restores the 5 seeded demo meetings (returns `403` unless `ENABLE_DEMO_RESET=true` or valid `X-Admin-Token`) |
| `GET` | `/api/meetings` | List meetings with `search`, `participant`, `tag`, `date_from`, `date_to`, and `sort` query parameters |
| `GET` | `/api/meetings/search/global` | Cross-meeting transcript search (`q`) |
| `GET` | `/api/meetings/{meeting_id}` | Retrieve full meeting detail (participants, segments, topics, tags, action items, comments) |
| `POST` | `/api/meetings` | Create a meeting from form fields and/or pasted transcript text |
| `POST` | `/api/meetings/upload` | Create a meeting from an uploaded `.txt`, `.vtt`, or `.json` file (max 5 MB) |
| `POST` | `/api/meetings/upload-media` | Upload audio/video (`.mp3`, `.wav`, `.m4a`, `.webm`, `.ogg`, `.mp4`, `.mov`, max 50 MB) |
| `GET` | `/api/meetings/{meeting_id}/media` | Stream stored meeting media file |
| `POST` | `/api/meetings/{meeting_id}/transcript` | Attach raw transcript text to an existing meeting and extract summary/tasks |
| `POST` | `/api/meetings/{meeting_id}/regenerate-summary` | Re-run deterministic summary, topic, and action-item extraction |
| `PATCH` | `/api/meetings/{meeting_id}` | Update meeting title, participants, tags, platform, host, or summary overview |
| `DELETE` | `/api/meetings/{meeting_id}` | Delete a meeting, cascade child rows, and delete stored media |
| `POST` | `/api/meetings/{meeting_id}/ask` | Deterministic transcript-grounded Q&A with timestamp citations |
| `GET` | `/api/meetings/{meeting_id}/export` | Export meeting summary and transcript (`format=md` or `txt`) |
| `GET` / `POST` | `/api/tasks` | List all tasks or create a standalone task |
| `POST` | `/api/meetings/{meeting_id}/action-items` | Create a meeting-linked action item |
| `PATCH` / `DELETE` | `/api/action-items/{item_id}` | Update text/assignee/due date/status/completion or delete an action item |
| `PATCH` | `/api/segments/{segment_id}` | Edit speaker/text or toggle highlight on a transcript segment |
| `POST` | `/api/segments/{segment_id}/comments` | Add a comment or soundbite clip to a segment |
| `DELETE` | `/api/segments/comments/{comment_id}` | Delete a segment comment or soundbite |
| `GET` / `POST` | `/api/scheduled-meetings` | List or create locally scheduled meetings |
| `PATCH` / `DELETE` | `/api/scheduled-meetings/{scheduled_id}` | Update or delete a locally scheduled meeting |
| `GET` / `POST` | `/api/chats` | List AskFred conversations or start a new conversation |
| `GET` / `DELETE` | `/api/chats/{chat_id}` | Retrieve or delete a persisted AskFred conversation |
| `POST` | `/api/chats/{chat_id}/messages` | Append a follow-up question and response to a conversation |
| `GET` / `PUT` | `/api/daily-brief/config` | Read or update Daily Brief schedule/delivery preferences |
| `GET` / `POST` | `/api/bots` | List or create custom Fred Bots |
| `DELETE` | `/api/bots/{bot_id}` | Delete a custom Fred Bot |
| `POST` | `/api/feedback` | Submit user rating (`1`–`5`) and optional comment |

---

## Local Setup and Installation

### Prerequisites
- **Node.js** 20+ and **npm**
- **Python** 3.12+ and `pip`
- **Git**

### 1. Clone the Repository

```bash
git clone https://github.com/Richa-Kadian/fireflies-clone.git
cd fireflies-clone
```

### 2. Backend Setup (FastAPI + SQLite)

```bash
cd backend
python -m venv venv

# Windows PowerShell:
.\venv\Scripts\activate
# macOS / Linux:
# source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

- The backend starts at `http://localhost:8000` (Swagger UI at `http://localhost:8000/docs`).
- On first startup, SQLite tables are created automatically and **5 sample meetings** are seeded idempotently.

### 3. Frontend Setup (Next.js)

Open a new terminal in the repository root:

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

- The frontend starts at `http://localhost:3000`.

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Default | Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | `sqlite:///./fireflies.db` | SQLAlchemy database connection string (use `sqlite:////var/data/fireflies.db` with persistent disk) |
| `ALLOWED_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Comma-separated list of allowed CORS origins |
| `ENABLE_DEMO_RESET` | `false` | Enables `POST /api/admin/reset-demo` when set to `true` |
| `ADMIN_RESET_TOKEN` | `""` | Optional header token (`X-Admin-Token`) authorizing demo reset when `ENABLE_DEMO_RESET=false` |

### Frontend (`frontend/.env.local`)

| Variable | Default | Description |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Base URL of the FastAPI backend |

---

## Testing and Quality Checks

### Backend Integration Tests

```bash
cd backend
# Windows PowerShell:
.\venv\Scripts\pytest.exe -v
# macOS / Linux:
# ./venv/bin/pytest -v
```

Verified result: **9/9 tests passed** in `backend/tests/test_api.py`:
- `test_seed_idempotency`
- `test_full_meeting_lifecycle`
- `test_upload_txt_vtt_json_formats`
- `test_media_upload_streaming_and_named_action_extraction`
- `test_validation_errors_and_demo_reset`
- `test_nitin_coding_competition_summary_and_regeneration`
- `test_scheduled_meetings_crud`
- `test_action_item_extraction_accuracy_and_dedup`
- `test_chat_persistence_and_context_routing`

### Frontend Type Checking, Linting & Production Build

```bash
cd frontend
npx tsc --noEmit
npm run lint
npm run build
```

Verified results:
- `npx tsc --noEmit`: Passed with 0 TypeScript errors.
- `npm run lint`: Passed with 0 ESLint errors or warnings.
- `npm run build`: Passed cleanly, compiling all 22 Next.js App Router routes.

---

## Assumptions and Limitations

- **Deterministic NLP & AskFred (No External LLM):** Meeting summaries, topic chapters, action item extraction, and AskFred Q&A are powered by deterministic Python heuristics (`transcript_parser.py` and `askfred.py`) rather than external paid LLM APIs. Results are grounded directly in the meeting transcript.
- **Speech-to-Text Engine Unconfigured by Default:** `backend/app/services/transcription.py` includes hooks for optional `faster-whisper` or OpenAI Whisper transcription, which are not enabled in the default deployment. Uploaded or recorded audio/video files are stored and streamed for real playback, and transcripts are attached or uploaded manually without fabricating STT text.
- **Simulated Features & Placeholders:** Live meeting bot joining (`Add to live meeting` / `Voice Agents`), third-party OAuth integrations (Gmail, Slack, Zoom, Google Calendar, CRM connectors), team billing/upgrades, and authentication are simulated or presented as demo placeholders.
- **Render Free-Tier Constraints:**
  - **Cold Starts:** Free Render web services spin down after inactivity, causing a 30–60 second delay on the first request.
  - **Ephemeral Storage:** On Render's free tier without an attached persistent disk, SQLite (`fireflies.db`) and uploaded media files reset to the 5 seeded demo meetings whenever the backend container restarts or redeploys. `render.yaml` includes a `/var/data` persistent disk configuration for paid Render plans.
