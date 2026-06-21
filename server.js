import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import initSqlJs from 'sql.js';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = 3000;
const DB_PATH = path.join(__dirname, 'data', 'database.sqlite');

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

let db = null;

async function initDB() {
  const SQL = await initSqlJs();
  
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }
  
  db.run(`
    CREATE TABLE IF NOT EXISTS submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      unit_name TEXT NOT NULL,
      report_year INTEGER NOT NULL,
      report_quarter INTEGER NOT NULL,
      data TEXT NOT NULL,
      status TEXT DEFAULT 'draft',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  saveDB();
}

function saveDB() {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

app.post('/api/submit', (req, res) => {
  try {
    const { unit_name, report_year, report_quarter, data, status } = req.body;
    
    if (!unit_name || !report_year || !report_quarter || !data) {
      return res.status(400).json({ error: '缺少必填字段' });
    }
    
    const stmt = db.prepare('INSERT INTO submissions (unit_name, report_year, report_quarter, data, status) VALUES (?, ?, ?, ?, ?)');
    stmt.run([unit_name, report_year, report_quarter, JSON.stringify(data), status || 'draft']);
    stmt.free();
    saveDB();
    
    const id = db.exec('SELECT last_insert_rowid() as id')[0].values[0][0];
    res.json({ success: true, id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '服务器错误' });
  }
});

app.put('/api/submit/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { unit_name, report_year, report_quarter, data, status } = req.body;
    
    const stmt = db.prepare('UPDATE submissions SET unit_name=?, report_year=?, report_quarter=?, data=?, status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?');
    stmt.run([unit_name, report_year, report_quarter, JSON.stringify(data), status || 'draft', id]);
    stmt.free();
    saveDB();
    
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '服务器错误' });
  }
});

app.get('/api/submissions', (req, res) => {
  try {
    const result = db.exec('SELECT * FROM submissions ORDER BY updated_at DESC');
    const submissions = result[0]?.values.map(row => {
      const obj = {};
      result[0].columns.forEach((col, i) => {
        if (col === 'data') {
          try { obj[col] = JSON.parse(row[i]); } catch { obj[col] = row[i]; }
        } else {
          obj[col] = row[i];
        }
      });
      return obj;
    }) || [];
    res.json(submissions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '服务器错误' });
  }
});

app.get('/api/submission/:id', (req, res) => {
  try {
    const { id } = req.params;
    const result = db.exec(`SELECT * FROM submissions WHERE id=${id}`);
    if (!result[0]?.values.length) {
      return res.status(404).json({ error: '未找到' });
    }
    const row = result[0].values[0];
    const obj = {};
    result[0].columns.forEach((col, i) => {
      if (col === 'data') {
        try { obj[col] = JSON.parse(row[i]); } catch { obj[col] = row[i]; }
      } else {
        obj[col] = row[i];
      }
    });
    res.json(obj);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '服务器错误' });
  }
});

app.delete('/api/submission/:id', (req, res) => {
  try {
    const { id } = req.params;
    db.run(`DELETE FROM submissions WHERE id=${id}`);
    saveDB();
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '服务器错误' });
  }
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// Catch-all: serve index.html for any non-API route
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

initDB().then(() => {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`服务器已启动: http://localhost:${PORT}`);
    console.log(`填报表单: http://localhost:${PORT}`);
    console.log(`管理后台: http://localhost:${PORT}/admin`);
  });
});
