require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');

const app = express();
app.use(cors());
app.use(express.json());

let pool;
(async () => {
  pool = await mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });
})();

// Health check
app.get('/api/health', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT 1 AS ok');
    res.json({ status: 'ok', db: rows[0].ok === 1 });
  } catch (e) {
    res.status(500).json({ status: 'error', message: e.message });
  }
});

// List + search + sort
app.get('/api/students', async (req, res) => {
  const { q = '', sort = 'created_at', order = 'desc' } = req.query;
  const allowedSort = ['student_number', 'first_name', 'last_name', 'email', 'course', 'year_level', 'created_at'];
  const allowedOrder = ['asc', 'desc'];

  const sortCol = allowedSort.includes(sort) ? sort : 'created_at';
  const sortOrder = allowedOrder.includes(order.toLowerCase()) ? order.toUpperCase() : 'DESC';

  const like = `%${q}%`;
  const sql = `
    SELECT * FROM students
    WHERE student_number LIKE ? OR first_name LIKE ? OR last_name LIKE ? OR email LIKE ? OR course LIKE ?
    ORDER BY ${sortCol} ${sortOrder}
  `;
  try {
    const [rows] = await pool.query(sql, [like, like, like, like, like]);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Get one
app.get('/api/students/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM students WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Student not found' });
    res.json(rows[0]);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Create
app.post('/api/students', async (req, res) => {
  const { student_number, first_name, last_name, email, course, year_level } = req.body;
  if (!student_number || !first_name || !last_name || !email || !course || !year_level) {
    return res.status(400).json({ message: 'All fields are required' });
  }
  try {
    const sql = `
      INSERT INTO students (student_number, first_name, last_name, email, course, year_level)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    const [result] = await pool.query(sql, [student_number, first_name, last_name, email, course, year_level]);
    const [rows] = await pool.query('SELECT * FROM students WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Student number or email already exists' });
    }
    res.status(500).json({ message: e.message });
  }
});

// Update
app.put('/api/students/:id', async (req, res) => {
  const { student_number, first_name, last_name, email, course, year_level } = req.body;
  if (!student_number || !first_name || !last_name || !email || !course || !year_level) {
    return res.status(400).json({ message: 'All fields are required' });
  }
  try {
    const sql = `
      UPDATE students
      SET student_number = ?, first_name = ?, last_name = ?, email = ?, course = ?, year_level = ?
      WHERE id = ?
    `;
    const [result] = await pool.query(sql, [student_number, first_name, last_name, email, course, year_level, req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Student not found' });
    const [rows] = await pool.query('SELECT * FROM students WHERE id = ?', [req.params.id]);
    res.json(rows[0]);
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Student number or email already exists' });
    }
    res.status(500).json({ message: e.message });
  }
});

// Delete
app.delete('/api/students/:id', async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM students WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Student not found' });
    res.json({ message: 'Deleted' });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`API running on http://localhost:${port}`));
