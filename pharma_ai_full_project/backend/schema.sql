-- PharmaAI SQLite / SQL Database Schema
CREATE TABLE IF NOT EXISTS medicines (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    formula TEXT NOT NULL,
    drug_class TEXT NOT NULL,
    indications TEXT NOT NULL,
    dose TEXT NOT NULL,
    mechanism TEXT,
    side_effects TEXT,
    contra_text TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS combination_formulas (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    med_a_id TEXT NOT NULL,
    med_b_id TEXT NOT NULL,
    problem TEXT NOT NULL,
    synergy_type TEXT NOT NULL,
    notes TEXT,
    FOREIGN KEY (med_a_id) REFERENCES medicines(id),
    FOREIGN KEY (med_b_id) REFERENCES medicines(id)
);

CREATE TABLE IF NOT EXISTS patient_folders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_name TEXT NOT NULL,
    problem_title TEXT NOT NULL,
    severity TEXT,
    age_group TEXT,
    med_a_id TEXT NOT NULL,
    med_b_id TEXT NOT NULL,
    verdict_badge TEXT,
    suitability_score INTEGER,
    saved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
