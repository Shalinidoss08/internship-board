// The five internship endpoints.
const express = require('express');
const { db, toInternship } = require('./db');
const { validateInternship, ID_PATTERN } = require('./validation');
const { ApiError } = require('./errors');
const { validateApplication } = require('./application-validation');
const router = express.Router();

const COLUMNS = ['title', 'domain', 'mode', 'location', 'skills', 'openings', 'team',
  'summary', 'duration_weeks', 'apply_by', 'applications_open', 'organisation'];

// @name placeholders keep user input out of the SQL text (prevents SQL injection).
const sql = {
  count: db.prepare('SELECT COUNT(*) AS total FROM internships'),
  page: db.prepare('SELECT * FROM internships ORDER BY length(id), id LIMIT ? OFFSET ?'),
  find: db.prepare('SELECT * FROM internships WHERE id = ?'),
  insert: db.prepare(`INSERT INTO internships (id, ${COLUMNS.join(', ')})
    VALUES (@id, ${COLUMNS.map((c) => `@${c}`).join(', ')})`),
  update: db.prepare(`UPDATE internships SET ${COLUMNS.map((c) => `${c} = @${c}`).join(', ')}
    WHERE id = @id`),
  remove: db.prepare('DELETE FROM internships WHERE id = ?'),
  highest: db.prepare('SELECT MAX(CAST(substr(id, 5) AS INTEGER)) AS n FROM internships'),
  lastIssued: db.prepare("SELECT last FROM id_sequence WHERE name = 'internship'"),
  saveIssued: db.prepare("INSERT OR REPLACE INTO id_sequence (name, last) VALUES ('internship', ?)"),
};

const toRow = (id, value) => ({
  ...value,
  id,
  skills: JSON.stringify(value.skills),
  applications_open: value.applications_open ? 1 : 0,
});

const create = db.transaction((value) => {
  const n = Math.max(sql.highest.get().n ?? 100, sql.lastIssued.get()?.last ?? 0) + 1;
  const id = `INT-${n}`;
  sql.insert.run(toRow(id, value));
  sql.saveIssued.run(n);
  return id;
});

function readNumber(query, name, fallback, max) {
  const raw = query[name];
  if (raw === undefined) return fallback;
  const n = typeof raw === 'string' && /^\d+$/.test(raw) ? Number(raw) : NaN;
  if (n >= 1 && n <= max) return n;
  throw new ApiError(400, 'INVALID_QUERY', `${name} must be a whole number from 1 to ${max}`);
}

function findOrFail(id) {
  if (!ID_PATTERN.test(id)) throw new ApiError(400, 'INVALID_ID', 'ID must look like INT-101');
  const row = sql.find.get(id);
  if (!row) throw new ApiError(404, 'NOT_FOUND', `No internship with ID ${id}`);
  return toInternship(row);
}

function validBody(req, existingId) {
  if (!req.is('application/json')) {
    throw new ApiError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Send the body with Content-Type: application/json');
  }
  const { errors, value } = validateInternship(req.body, existingId);
  if (errors.length) throw new ApiError(400, 'VALIDATION_ERROR', 'Some fields are invalid', errors);
  return value;
}

const notAllowed = (allow) => (req, res) => {
  res.set('Allow', allow);
  throw new ApiError(405, 'METHOD_NOT_ALLOWED', `${req.method} is not allowed here`);
};

router.route('/')
  .get((req, res) => {
    const page = readNumber(req.query, 'page', 1, 1000000);
    const limit = readNumber(req.query, 'limit', 10, 100);
    const { total } = sql.count.get();
    res.json({
      data: sql.page.all(limit, (page - 1) * limit).map(toInternship),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  })
  .post((req, res) => {
    const id = create(validBody(req));
    res.status(201).location(`/api/internships/${id}`).json({ data: findOrFail(id) });
  })
  .all(notAllowed('GET, HEAD, POST'));

router.route('/:id')
  .get((req, res) => res.json({ data: findOrFail(req.params.id) }))
  .put((req, res) => {
    const { id } = findOrFail(req.params.id);
    sql.update.run(toRow(id, validBody(req, id)));
    res.json({ data: findOrFail(id) });
  })
  .delete((req, res) => {
    const { id } = findOrFail(req.params.id);
    sql.remove.run(id);
    res.status(204).end();
  })
  .all(notAllowed('GET, HEAD, PUT, DELETE'));
  const insertApplication = db.prepare(`
  INSERT INTO applications
  (internship_id, applicant_name, email, phone, cover_message)
  VALUES (?, ?, ?, ?, ?)
`);

router.post('/:id/applications', (req, res) => {
  if (!req.is('application/json')) {
    throw new ApiError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Send application as JSON');
  }

  const internship = findOrFail(req.params.id);

  if (!internship.applications_open) {
    throw new ApiError(400, 'APPLICATIONS_CLOSED', 'Applications are closed');
  }

  const { errors, value } = validateApplication(req.body);

  if (errors.length) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Please correct the application details', errors);
  }

  const result = insertApplication.run(
    internship.id,
    value.applicant_name,
    value.email,
    value.phone,
    value.cover_message
  );

  res.status(201).json({
    message: 'Application submitted successfully',
    application_id: result.lastInsertRowid
  });
});

module.exports = router;
