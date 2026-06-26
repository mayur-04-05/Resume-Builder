# Resume Builder Web Application (Flask & SQLite)

A modern, full-featured resume builder web application featuring a premium split-panel interface. It replicates the functionality of professional builders like Resume.io and Reactive Resume.

---

## Key Features

1. **Split-Panel Architecture (Desktop Optimized)**
   - **Left Panel (35%):** A collapsible form accordion with inputs for Personal Information, Career Summary, Education, Experience, Projects, Skills, Certifications, Achievements, Languages, and custom sections.
   - **Right Panel (65%):** A real-time sticky A4 live preview card. Whenever you type or rearrange sections, the preview updates instantly.
2. **Interactive Customizations**
   - **Templates:** Instant switching between 5 professionally styled layouts: **ATS Classic, Modern Theme, Minimal Theme, Professional, and Creative**.
   - **Color & Fonts:** Tailor primary colors, font families (Inter, Poppins, Roboto, Times New Roman, Calibri, Arial), line spacing, and margins on the fly.
3. **Auto-Save Infrastructure**
   - A background interval triggers every 5 seconds, saving the unified resume JSON state directly to the SQLite backend database, with an automatic backup in the browser's `localStorage` as a fallback.
4. **Export Operations**
   - **Download PDF (Pixel Perfect):** Generates a PDF matches the styling in the live preview.
   - **Download DOCX:** Server-side export using `python-docx` for structured, editable files compatible with MS Word.
5. **AI Helper Integrations**
   - **AI Summary Generator:** Analyzes current professional titles and skills to draft customizable 3-sentence profiles.
   - **AI Skill Suggestion:** Suggests a list of technical tags matching the user's role.
6. **ATS Keyword Auditor**
   - Calculates a completeness score (0-100%) and runs a match checker comparing the resume content with a target job description to highlight matched and missing keywords.
7. **User Dashboard**
   - Multi-resume workspace allowing users to create, duplicate, edit, download, and delete resumes from a single panel.
8. **Responsive Layouts**
   - Clean maroon navigation bars, modern card elevations, smooth accordions, and flexible layouts across devices.

---

## File Structure

```
resume_builder/
│
├── requirements.txt      # Python package requirements
├── config.py            # Flask configuration parameters
├── extensions.py        # Database and authentication instances
├── models.py            # SQLite database models
├── sample_data.py       # Cleans and seeds SQLite with sample user
├── verify_app.py        # Self-diagnostics system check
├── app.py               # Main application entry point
│
├── routes/
│   ├── auth.py          # User Login/Registration/Forgot-Password
│   ├── dashboard.py     # Main home view workspace
│   └── resume.py        # Customizer controls, AI API endpoints, exporters
│
├── templates/
│   ├── base.html        # App layout shell
│   ├── dashboard.html   # User dashboard grid
│   ├── builder.html     # Real-time resume customizer
│   └── auth/            # Auth pages (login, register, forgot)
│
└── static/
    ├── css/
    │   ├── styles.css   # Global page styles
    │   └── builder.css  # CSS stylesheets for the templates
    └── js/
        └── builder.js   # Live state, event binds, drag & drop, exports
```

---

## Setup & Run Instructions

### 1. Create a Python Virtual Environment
Navigate to the project root directory and create a virtual environment:
```bash
python -m venv venv
venv\Scripts\activate   # On Windows
source venv/bin/activate # On macOS/Linux
```

### 2. Install Dependencies
Install all required packages from `requirements.txt`:
```bash
pip install -r requirements.txt
```

### 3. Initialize Database & Seed Sample Data
Execute the helper script to create the database schema and populate a pre-built developer resume:
```bash
python sample_data.py
```
This registers a default testing account:
- **Email:** `demo@example.com`
- **Password:** `password123`

### 4. Run Self-Checks
Validate imports, file presence, and database query states:
```bash
python verify_app.py
```

### 5. Launch the Server
Launch the local development server:
```bash
python app.py
```
Open [http://127.0.0.1:5000](http://127.0.0.1:5000) in your web browser to start building!
