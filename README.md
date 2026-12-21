# Internship Board: Tarang Learning Collective

A responsive, accessible internship board built with HTML, CSS and plain JavaScript (EdVyro Full Stack Development, Task 1). The organisation and data are fictional.

## Features
- 24 internship cards loaded from `data/internships.json`, IDs unchanged
- Search by role, skill or domain name (not case-sensitive)
- Domain and work-mode filters that combine with search
- Live result count and a Clear filters button
- Details dialog (closes with Close, Esc or a click outside; focus returns to the card)
- Loading, empty and error states, with Retry
- "Applications closed" shown when a record is closed or its apply-by date has passed
- Skip link, labelled controls, keyboard support, reduced-motion support

## Technologies
HTML5, CSS3, vanilla JavaScript, JSON. No build step and no packages.

## Folder structure
```
internship-board/
├── index.html
├── styles.css
├── app.js                 loading, rendering, dialog, events
├── filter.js              pure filtering functions
├── filter.test.js         unit tests from the starter pack
├── data/internships.json  supplied dataset
├── assets/                logo and header wave
├── screenshots/
├── responsive_a11y_test_log.xlsx
└── README.md
```

## Installation and running
1. Unzip the project (or clone your repository).
2. Open a terminal in the `internship-board` folder.
3. Start a local server with one of these:
   - `python -m http.server 8080` (on macOS/Linux use `python3`), then open http://localhost:8080
   - `npx serve .` (needs Node.js), then open the address it prints

Do not double-click `index.html`: browsers block `fetch()` on `file://`, so you would see the error state.

## Testing
Unit tests (Node.js 22.13 or newer):
```
node --test
```
Result: tests 8, pass 8, fail 0.

Manual checks:
| Try | Expect |
|---|---|
| Search `figma` | 3 internships |
| Work mode Remote | 12 internships |
| Search `sql` + Hybrid | 2 internships |
| Search `zzz` | Empty state with Clear filters |
| Rename the JSON file and reload | Error state; rename it back and press Retry |
| Use Tab, Enter, Space, arrows and Esc only | Everything is reachable |

Browser testing was done in Chromium (layouts at 320, 360, 640, 768 and 1280 px; axe accessibility scan). Firefox, Safari, real phones and screen readers have not been tested.

## Upload to GitHub
1. On github.com, create a new **public** repository called `internship-board`, without a README.
2. In the project folder run (replace `YOUR-USERNAME`):
```
git init
git add .
git commit -m "Add internship board"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/internship-board.git
git push -u origin main
```

## Deployment
**GitHub Pages:** repository Settings → Pages → Source "Deploy from a branch" → branch `main`, folder `/ (root)` → Save. After a few minutes the site is at `https://YOUR-USERNAME.github.io/internship-board/`.

**Netlify (alternative):** sign in, choose Add new site → Deploy manually, and drag in the project folder. No build command is needed.

After deploying, add the live link near the top of this README.

## Screenshots
| 360 px | 768 px | Desktop |
|---|---|---|
| ![Phone](screenshots/360px.png) | ![Tablet](screenshots/768px.png) | ![Desktop](screenshots/1280px.png) |

| Details | Loading | Empty | Error |
|---|---|---|---|
| ![Details](screenshots/details-desktop.png) | ![Loading](screenshots/loading.png) | ![Empty](screenshots/empty.png) | ![Error](screenshots/error.png) |

## Decisions and limits
- Flattened the starter folder to the repository root so GitHub Pages can serve it directly.
- There is no apply button, because the dataset has no application link.
- Next: keep filters in the URL so a search can be shared.

## Backend API (Task 3)
A REST API in `backend/`, built with Node.js, Express and SQLite (better-sqlite3). It is seeded from `data/internships.json`. The frontend still reads the JSON file directly, so changes made through the API do not appear on the web page.

### Setup and run
Needs Node.js 22 or 24.
```
cd backend
npm install
npm run db:init    # creates internships.db and imports 24 records
npm start          # http://localhost:3000/api/internships
```
- `npm test` runs the API tests against a temporary database.
- `npm run db:reset` restores the original 24 records (your changes are lost).
- `PORT`, `HOST` and `DB_PATH` environment variables override the defaults.

### Endpoints
| Method and path | Purpose | Success |
|---|---|---|
| GET `/api/health` | Check the server | 200 |
| GET `/api/internships?page=1&limit=10` | List (limit 1 to 100) | 200 |
| GET `/api/internships/:id` | Details | 200 |
| POST `/api/internships` | Create (the server assigns the ID) | 201 + `Location` |
| PUT `/api/internships/:id` | Replace all fields | 200 |
| DELETE `/api/internships/:id` | Delete | 204, no body |

### Database schema (`backend/schema.sql`)
Table `internships`: `id` (text primary key), `title`, `domain`, `mode` (Remote, Hybrid or On-site), `location`, `skills` (JSON text), `openings`, `team`, `summary`, `duration_weeks`, `apply_by` (YYYY-MM-DD), `applications_open` (0 or 1), `organisation`. Table `id_sequence` stops deleted IDs being reused.

### Sample requests and responses
`backend/requests.http` holds ready-to-send requests (VS Code REST Client extension). The GET requests also work in a browser.

`GET /api/internships?page=1&limit=1` returns 200:
```json
{
  "data": [{
    "id": "INT-101", "title": "Frontend Intern", "domain": "Full Stack Development",
    "mode": "Remote", "location": "India", "skills": ["HTML", "CSS", "JavaScript"],
    "openings": 3, "team": "Learning Platform",
    "summary": "Build and test features for the learning platform that volunteers and students use every week.",
    "duration_weeks": 6, "apply_by": "2027-02-11", "applications_open": true,
    "organisation": "Tarang Learning Collective"
  }],
  "pagination": { "page": 1, "limit": 1, "total": 24, "totalPages": 24 }
}
```
`GET /api/internships/INT-101` returns the same record as `{ "data": { ... } }`.

`POST /api/internships` needs `title`, `domain`, `mode`, `location`, `skills`, `openings`, `team`, `summary`, `duration_weeks` and `apply_by`. `applications_open` and `organisation` are optional. It returns 201 and `{ "data": { "id": "INT-125", ... } }`. PUT needs all twelve fields and returns 200 with the updated record.

`POST /api/internships` with `{ "title": "" }` returns 400:
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Some fields are invalid",
  "details": [ { "field": "title", "message": "must be text of 1 to 120 characters" },
               { "field": "domain", "message": "is required" } ] } }
```
(`details` is shortened here.)
### API Testing Results

API endpoints were tested using Thunder Client in VS Code.

| Operation | Method | Result |
|---|---|---|
| Fetch internships | GET | 200 OK |
| Create internship | POST | 201 Created |
| Update internship | PUT | 200 OK |
| Delete internship | DELETE | 204 No Content |

Automated backend tests:
- Total tests: 5
- Passed: 5
- Failed: 0

All CRUD operations, pagination, input validation and safe server error handling were verified.

### Errors
| Status | Meaning |
|---|---|
| 400 | Invalid fields, JSON, ID or page numbers |
| 404 | Unknown record or route |
| 405 | Method not allowed |
| 413 | Body over 20 KB |
| 415 | Body is not `application/json` |
| 500 | Unexpected server error (details are only logged) |

### Limits
There is no login, so anyone who can reach the API can change data. It listens on this computer only by default. Add authentication before putting it online. GitHub Pages and Netlify static hosting serve the frontend but do not run this API.
Live Demo: https://stunning-beijinho-d3776f.netlify.app