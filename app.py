import os
import json
import sqlite3
from flask import Flask, request, jsonify, render_template, send_from_directory

app = Flask(__name__)
DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'database.sqlite')

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    conn.execute('''
        CREATE TABLE IF NOT EXISTS submissions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            unit_name TEXT NOT NULL,
            report_year INTEGER NOT NULL,
            report_quarter INTEGER NOT NULL,
            data TEXT NOT NULL,
            status TEXT DEFAULT 'draft',
            created_at DATETIME DEFAULT (datetime('now', 'localtime')),
            updated_at DATETIME DEFAULT (datetime('now', 'localtime'))
        )
    ''')
    conn.commit()
    conn.close()

init_db()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/admin')
def admin():
    return render_template('admin.html')

@app.route('/api/submit', methods=['POST'])
def submit():
    try:
        body = request.get_json()
        unit_name = body.get('unit_name')
        report_year = body.get('report_year')
        report_quarter = body.get('report_quarter')
        data = body.get('data')
        status = body.get('status', 'draft')

        if not unit_name or not report_year or not report_quarter or not data:
            return jsonify({'error': '缺少必填字段'}), 400

        conn = get_db()
        conn.execute(
            'INSERT INTO submissions (unit_name, report_year, report_quarter, data, status) VALUES (?, ?, ?, ?, ?)',
            (unit_name, report_year, report_quarter, json.dumps(data, ensure_ascii=False), status)
        )
        conn.commit()
        submission_id = conn.execute('SELECT last_insert_rowid() as id').fetchone()['id']
        conn.close()
        return jsonify({'success': True, 'id': submission_id})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/submit/<int:submission_id>', methods=['PUT'])
def update_submission(submission_id):
    try:
        body = request.get_json()
        unit_name = body.get('unit_name')
        report_year = body.get('report_year')
        report_quarter = body.get('report_quarter')
        data = body.get('data')
        status = body.get('status', 'draft')

        conn = get_db()
        conn.execute(
            'UPDATE submissions SET unit_name=?, report_year=?, report_quarter=?, data=?, status=?, updated_at=datetime("now", "localtime") WHERE id=?',
            (unit_name, report_year, report_quarter, json.dumps(data, ensure_ascii=False), status, submission_id)
        )
        conn.commit()
        conn.close()
        return jsonify({'success': True})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/submissions')
def list_submissions():
    try:
        conn = get_db()
        rows = conn.execute('SELECT * FROM submissions ORDER BY updated_at DESC').fetchall()
        conn.close()
        result = []
        for row in rows:
            item = dict(row)
            try:
                item['data'] = json.loads(item['data'])
            except:
                pass
            result.append(item)
        return jsonify(result)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/submission/<int:submission_id>')
def get_submission(submission_id):
    try:
        conn = get_db()
        row = conn.execute('SELECT * FROM submissions WHERE id=?', (submission_id,)).fetchone()
        conn.close()
        if not row:
            return jsonify({'error': '未找到'}), 404
        item = dict(row)
        try:
            item['data'] = json.loads(item['data'])
        except:
            pass
        return jsonify(item)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/submission/<int:submission_id>', methods=['DELETE'])
def delete_submission(submission_id):
    try:
        conn = get_db()
        conn.execute('DELETE FROM submissions WHERE id=?', (submission_id,))
        conn.commit()
        conn.close()
        return jsonify({'success': True})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=3000)
