// Checks incoming data before it reaches the database.
const MODES = ['Remote', 'Hybrid', 'On-site'];
const ID_PATTERN = /^INT-\d+$/;

const isText = (max) => (v) => typeof v === 'string' && v.trim().length > 0 && v.trim().length <= max;
const isWhole = (min, max) => (v) => Number.isInteger(v) && v >= min && v <= max;

function isRealDate(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const date = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(v);
}

// field name: [check, message shown when the check fails]
const RULES = {
  title: [isText(120), 'must be text of 1 to 120 characters'],
  domain: [isText(80), 'must be text of 1 to 80 characters'],
  mode: [(v) => MODES.includes(v), `must be one of: ${MODES.join(', ')}`],
  location: [isText(80), 'must be text of 1 to 80 characters'],
  skills: [(v) => Array.isArray(v) && v.length >= 1 && v.length <= 20 && v.every(isText(50)),
    'must be a list of 1 to 20 text values (50 characters each at most)'],
  openings: [isWhole(0, 1000), 'must be a whole number from 0 to 1000'],
  team: [isText(80), 'must be text of 1 to 80 characters'],
  summary: [isText(1000), 'must be text of 1 to 1000 characters'],
  duration_weeks: [isWhole(1, 104), 'must be a whole number from 1 to 104'],
  apply_by: [isRealDate, 'must be a real date written as YYYY-MM-DD'],
  applications_open: [(v) => typeof v === 'boolean', 'must be true or false'],
  organisation: [isText(120), 'must be text of 1 to 120 characters'],
};

// Fields a POST may leave out. A PUT replaces the record, so it needs every field.
const DEFAULTS = { applications_open: true, organisation: 'Tarang Learning Collective' };

const clean = (v) => {
  if (typeof v === 'string') return v.trim();
  return Array.isArray(v) ? v.map(clean) : v;
};

// Returns { errors, value }. existingId is set for PUT and left out for POST.
function validateInternship(body, existingId) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return { errors: [{ field: 'body', message: 'must be a JSON object' }] };
  }
  const errors = [];
  const value = {};
  for (const key of Object.keys(body)) {
    if (key === 'id' && existingId) {
      if (body.id !== existingId) errors.push({ field: 'id', message: 'cannot be changed' });
    } else if (!Object.hasOwn(RULES, key)) {
      errors.push({ field: key, message: key === 'id' ? 'is created by the server' : 'is not a known field' });
    }
  }
  for (const [field, [check, message]] of Object.entries(RULES)) {
    let input = body[field];
    if (input === undefined && !existingId) input = DEFAULTS[field];
    if (input === undefined) errors.push({ field, message: 'is required' });
    else if (!check(input)) errors.push({ field, message });
    else value[field] = clean(input);
  }
  return { errors, value };
}

module.exports = { validateInternship, ID_PATTERN };
