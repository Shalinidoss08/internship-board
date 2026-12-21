-- One row per internship. Column names match data/internships.json.
CREATE TABLE IF NOT EXISTS internships (
  id                TEXT    PRIMARY KEY NOT NULL,
  title             TEXT    NOT NULL CHECK (length(trim(title)) > 0),
  domain            TEXT    NOT NULL CHECK (length(trim(domain)) > 0),
  mode              TEXT    NOT NULL CHECK (mode IN ('Remote', 'Hybrid', 'On-site')),
  location          TEXT    NOT NULL CHECK (length(trim(location)) > 0),
  -- SQLite has no list type, so skills are stored as a JSON array in text.
  skills            TEXT    NOT NULL CHECK (json_valid(skills) AND json_type(skills) = 'array'),
  openings          INTEGER NOT NULL CHECK (openings >= 0),
  team              TEXT    NOT NULL,
  summary           TEXT    NOT NULL,
  duration_weeks    INTEGER NOT NULL CHECK (duration_weeks > 0),
  apply_by          TEXT    NOT NULL CHECK (apply_by GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  -- SQLite has no boolean type: 1 means true, 0 means false.
  applications_open INTEGER NOT NULL CHECK (applications_open IN (0, 1)),
  organisation      TEXT    NOT NULL
);

-- Remembers the last ID number issued, so a deleted ID is never given out again.
CREATE TABLE IF NOT EXISTS id_sequence (
  name TEXT    PRIMARY KEY,
  last INTEGER NOT NULL
);

-- Stores internship applications.
CREATE TABLE IF NOT EXISTS applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  internship_id TEXT NOT NULL,
  applicant_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  cover_message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (internship_id) REFERENCES internships(id)
);

