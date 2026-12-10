"""PharmaAI Optional Flask + SQLite Backend API"""
import json
import os
import sqlite3
from flask import Flask, jsonify, request, send_from_directory

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pharma_ai.db')
DATA_JSON = os.path.join(BASE_DIR, 'data', 'medicines_database.json')

app = Flask(__name__, static_folder=BASE_DIR, static_url_path='')


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_db() as conn:
        with open(os.path.join(os.path.dirname(__file__), 'schema.sql'), 'r', encoding='utf-8') as f:
            conn.executescript(f.read())
        count = conn.execute('SELECT COUNT(*) FROM medicines').fetchone()[0]
        if count == 0 and os.path.exists(DATA_JSON):
            with open(DATA_JSON, 'r', encoding='utf-8') as f:
                data = json.load(f)
            for m in data.get('INITIAL_MEDICINES', []):
                conn.execute(
                    'INSERT OR IGNORE INTO medicines (id, name, formula, drug_class, indications, dose, mechanism, side_effects, contra_text) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
                    (m['id'], m['name'], m['formula'], m['drugClass'], ', '.join(m['indications']), m['dose'], m['mechanism'], m['sideEffects'], m['contraText'])
                )
            for fm in data.get('INITIAL_FORMULAS', []):
                conn.execute(
                    'INSERT OR IGNORE INTO combination_formulas (id, name, med_a_id, med_b_id, problem, synergy_type, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
                    (fm['id'], fm['name'], fm['medA'], fm['medB'], fm['problem'], fm['synergyType'], fm['notes'])
                )


@app.route('/')
def serve_index():
    return send_from_directory(BASE_DIR, 'index.html')


@app.route('/api/medicines', methods=['GET'])
def list_medicines():
    with get_db() as conn:
        rows = [dict(r) for r in conn.execute('SELECT * FROM medicines ORDER BY name').fetchall()]
    return jsonify(rows)


@app.route('/api/patients/<patient_name>', methods=['GET'])
def get_patient_history(patient_name):
    with get_db() as conn:
        rows = [dict(r) for r in conn.execute(
            'SELECT * FROM patient_folders WHERE LOWER(patient_name) = LOWER(?) ORDER BY saved_at DESC',
            (patient_name,)
        ).fetchall()]
    return jsonify(rows)


@app.route('/api/patients', methods=['POST'])
def save_patient_record():
    payload = request.get_json(force=True)
    with get_db() as conn:
        conn.execute(
            'INSERT INTO patient_folders (patient_name, problem_title, severity, age_group, med_a_id, med_b_id, verdict_badge, suitability_score) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            (
                payload.get('patientName', ''),
                payload.get('problemTitle', ''),
                payload.get('severity', 'Moderate'),
                payload.get('ageGroup', 'Adult'),
                payload.get('medAId', ''),
                payload.get('medBId', ''),
                payload.get('verdictBadge', ''),
                payload.get('score', 0)
            )
        )
    return jsonify({'status': 'saved'}), 201


if __name__ == '__main__':
    init_db()
    app.run(debug=True, port=5000)
