// Copies the records from ../data/internships.json into the database.
//   npm run db:init    imports only when the table is empty
//   npm run db:reset   deletes all rows, then imports again
const fs = require('node:fs');
const path = require('node:path');
const { db } = require('./db');

const seedPath = path.join(__dirname, '..', 'data', 'internships.json');
const { internships } = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
const reset = process.argv.includes('--reset');

const insert = db.prepare(`
  INSERT INTO internships (
    id, title, domain, mode, location, skills, openings, team,
    summary, duration_weeks, apply_by, applications_open, organisation
  ) VALUES (
    @id, @title, @domain, @mode, @location, @skills, @openings, @team,
    @summary, @duration_weeks, @apply_by, @applications_open, @organisation
  )
`);

const count = () => db.prepare('SELECT COUNT(*) AS total FROM internships').get().total;

// A transaction saves every record, or none if one of them fails.
const seed = db.transaction(() => {
  if (reset) {
    db.prepare('DELETE FROM internships').run();
    db.prepare('DELETE FROM id_sequence').run();
  }
  if (count() > 0) return 0;
  for (const item of internships) {
    insert.run({
      ...item,
      skills: JSON.stringify(item.skills),
      applications_open: item.applications_open ? 1 : 0,
    });
  }
  return internships.length;
});

const added = seed();
const { first, last } = db.prepare('SELECT MIN(id) AS first, MAX(id) AS last FROM internships').get();

console.log(added ? `Imported ${added} internships.` : 'Database already has data. Nothing imported.');
console.log(`Total in database: ${count()} (${first} to ${last})`);
console.table(db.prepare('SELECT mode, COUNT(*) AS total FROM internships GROUP BY mode ORDER BY mode').all());

db.close();
