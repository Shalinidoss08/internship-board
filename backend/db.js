// Opens the SQLite database and makes sure the table exists.
const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

const dbPath = process.env.DB_PATH || path.join(__dirname, 'internships.db');
const db = new Database(dbPath);

db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));

// Converts a database row back to the same shape as the JSON file.
function toInternship(row) {
  return {
    ...row,
    skills: JSON.parse(row.skills),
    applications_open: row.applications_open === 1,
  };
}

module.exports = { db, toInternship };
