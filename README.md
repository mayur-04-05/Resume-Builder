# Premium Resume Builder Web Application

A full-stack, production-ready Resume Builder application. Features a premium split-screen editor, multi-theme customization, real-time scaling A4 previews, automatic background saves, full Undo/Redo historical state management, separate syncable master portfolios, and an administrator command console.

---

## Tech Stack Overview

- **Frontend client:** React, TypeScript, Vite, Zustand (state & history control), Tailwind CSS, Framer Motion (premium UI animations), Axios.
- **Backend API server:** FastAPI, Uvicorn, SQLAlchemy ORM, SQLite database, PyJWT (access token security).
- **Docker Support:** Dockerfiles for both services and a unified `docker-compose.yml` for orchestrating.

---

## Seeded Testing Credentials

On initial startup, the database creates two pre-configured accounts:
1. **Regular Demo Account:**
   - **Email:** `demo@example.com`
   - **Password:** `password123`
2. **Administrator Account:**
   - **Email:** `admin@example.com`
   - **Password:** `admin123`

---

## File Structure

```
resume_builder/
├── backend/
│   ├── app/
│   │   ├── api/          # Routers (auth, resumes, portfolio, admin)
│   │   ├── models/       # Declarative database tables
│   │   ├── schemas/      # Pydantic structural validation
│   │   ├── utils/        # Dependencies and JWT security
│   │   ├── database.py   # SQLAlchemy session engines
│   │   └── main.py       # FastAPI routing core & DB seeder
│   ├── requirements.txt  # Python requirements
│   ├── .env.example      # Env vars template
│   └── Dockerfile        # Container config
│
├── frontend/
│   ├── src/
│   │   ├── components/   # Reusable components
│   │   ├── forms/        # Accordions inputs & style forms
│   │   ├── layouts/      # MainLayout shell
│   │   ├── pages/        # Dashboard, builder, auth screens
│   │   ├── services/     # Axios HTTP client
│   │   ├── store/        # Zustand (authStore, resumeStore)
│   │   ├── templates/    # The 7 resume styling engines
│   │   ├── main.tsx
│   │   └── App.tsx
│   ├── package.json      # Node scripts & dependencies
│   ├── tsconfig.json     # Compiler rules
│   ├── tailwind.config.js# Styling specifications
│   └── Dockerfile        # Container config
│
├── docker-compose.yml    # Unified composition file
└── README.md             # This document
```

---

## Setup & Run Instructions

### Approach A: Docker Compose (Recommended)
Launch both services and database in containers with a single command from the project root:
```bash
docker compose up --build
```
- **Frontend URL:** [http://localhost:5173](http://localhost:5173)
- **Backend API URL:** [http://localhost:8000](http://localhost:8000)

---

### Approach B: Manual Local Setup

#### 1. Boot Backend Server
Navigate to the `backend` directory, initialize a virtual environment, and run installation:
```bash
cd backend
python -m venv venv
venv\Scripts\activate   # On Windows
source venv/bin/activate # On macOS/Linux

pip install -r requirements.txt
uvicorn app.main:app --reload
```
The FastAPI instance boots on [http://127.0.0.1:8000](http://127.0.0.1:8000). Inspect documentation at `/docs`.

#### 2. Launch Frontend Client
In a new terminal window, navigate to the `frontend` directory and boot Vite:
```bash
cd frontend
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Key Feature Designs

1. **Split-Screen Interactive Workspace:**
   - **Left Panel (35%):** A collapsible Form Accordion managing details (Profile details, work histories, schools, projects, skills). Changes prompt automatic saves.
   - **Right Panel (65%):** A sticky preview layout rendering the resume on an A4 dimension page. The view scales dynamically via CSS transforms between 50% and 150%.
2. **The Seven Premium Layout Templates:**
   - **ATS Classic:** Optimized single-column grid with clear headers to guarantee high scoring on parsing engines.
   - **Modern Sidebar:** Incorporates a colored sidebar housing links, contact information, and tech skills pills.
   - **Minimalist:** Ultra-clean spacing, thin dividers, muted margins.
   - **Professional:** Left border indicator highlights matching the custom primary colors, bold headers.
   - **Creative Bold:** A colorful header header block enclosing details, circular tags, circular pictures.
   - **Corporate:** A traditional block structure, centered headers, strict margins.
   - **Developer Mono:** Monospace formatting matching code layouts (`const developer = ...`), code tags.
3. **Zustand Undo/Redo Engine:**
   - Tracks a history stack of previous changes. Keyboards or mouse clicks allow users to revert mistakes or recover deleted items instantly.
4. **Debounced Auto-Saves:**
   - Pushes updates to the SQLite database automatically after 6 seconds of typing inactivity. Shows status updates in the header.
5. **JSON Portability:**
   - Exports the entire state into a `.json` text file. Allows users to back up CVs or import previously saved configurations.
6. **Master Portfolio Sync:**
   - An independent portfolio area to save master records. Clicking "Sync Portfolio" on the builder pulls this data directly, preventing repetitive entries.
7. **Admin Dashboard:**
   - Displays analytical stats (user count, database size, template distributions) and lists active users with options to grant admin privileges or delete accounts.
