# PharmaAI — AI-Based Pharmaceutical Formulation & Combination System

A full-stack pharmaceutical decision-support web application with modular HTML, CSS, JavaScript, JSON database, and an optional Python Flask + SQLite backend.

## Project Structure
```text
pharma-ai-full-project/
├── index.html                  # Main entry page (modular HTML)
├── pharma_ai_standalone.html   # Single-file standalone build
├── css/
│   └── styles.css              # Custom styling & animations
├── js/
│   ├── database.js             # Medicines, formulas, presets & seasonal data
│   ├── ai_engine.js            # Two-medicine AI compatibility & interaction engine
│   └── app.js                  # UI rendering, patient folders & event handlers
├── data/
│   └── medicines_database.json # Structured JSON database of all medicines & formulas
├── backend/
│   ├── app.py                  # Optional Flask REST API server
│   ├── schema.sql              # SQLite relational database schema
│   └── requirements.txt        # Python dependencies
├── .gitignore
└── README.md
```

## Features
- **Login & Registration Gate**: Role-based authentication (`Clinical Pharmacist`, `Physician`, `Pharmaceutical Researcher`) and instant demo login.
- **Clinical Problem Intake & Patient Folders**: Enter/modify problems, allergies, and organ flags; save patient records by **Patient Name** and recall previously prescribed medicines.
- **Two-Medicine AI Comparator & 3 Seasonal Medicines**: Side-by-side comparison, Chart.js radar chart, **Green (Okay)** / **Red (Not Okay)** suitability badges, one-click AI swap recommendations, and seasonal medicine checks (`Winter`, `Summer`, `Monsoon`).
- **Medicines & Molecular Formula Database**: Full CRUD table with verified chemical formulas, formula occurrence counts, and CSV export.

## Running the Project
- **Frontend Only / GitHub Pages**: Open `index.html` in any browser or enable GitHub Pages on the repository root.
- **With Python Backend**:
  ```bash
  cd backend
  pip install -r requirements.txt
  python app.py
  ```
