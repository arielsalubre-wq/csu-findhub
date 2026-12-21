# CSU FindHUB

**Web-Based Lost and Found Management System for Caraga State University**

CSU FindHUB centralizes how lost and found property on campus is reported, searched, verified and returned. It replaces scattered bulletin-board notices and social-media posts with one organized, traceable platform for students, faculty, staff, authorized personnel and administrators.

**Course:** Software Engineering 1 · **Section:** CKFV1 · **Group:** 5
**Team:** Precious Xyra E. Eco · Philip Cesar G. Tan Jr. · Ariel S. Salubre
**Instructor:** John Mark Correa

---

## Features

| Area | What CSU FindHUB does |
| --- | --- |
| Reports | Submit lost and found item reports with photos, category, location, date and custodian details |
| Catalog | Browse, keyword-search and filter listings by type, category, status, location and date range |
| Claims | File ownership claims with evidence (description, serial number, identifying marks, photo) |
| Review | Authorized personnel verify claims; approve, reject or request more proof; update item status |
| Administration | Manage user accounts and roles, edit/archive item records, inspect the audit trail |
| Notifications | In-app updates for report, claim and account activity |
| Privacy | Public views mask reporter identities; passwords are hashed and sessions are HTTP-only |

## Technologies used

- **Backend:** Node.js (no third-party runtime dependencies) using `node:http`, `node:sqlite` and `node:crypto`
- **Database:** SQLite (file-based, created automatically on first run)
- **Frontend:** Vanilla HTML, CSS and JavaScript ES modules (no build step)
- **Architecture:** Three-tier layered design - Presentation → REST API facade → Application services → Repositories → Data
- **Testing:** Node.js built-in test runner (`node --test`)

> Requires **Node.js 22.5 or newer** (for `node:sqlite`). Tested on Node.js 24.

## Setup instructions

```bash
# 1. Start the server
npm start
# or: node server.js

# 2. Open the app
# http://localhost:3000
```

On first run the server creates `data/findhub.db` and seeds demo accounts and sample items. No `npm install` is needed - the project has zero runtime dependencies.

```bash
npm test     # run the automated API test suite
npm run dev  # start with auto-reload (node --watch)
```

### Demo accounts

| Role | E-mail | Password |
| --- | --- | --- |
| Student | `student@csu.edu.ph` | `Student123!` |
| Authorized Personnel | `personnel@csu.edu.ph` | `Personnel123!` |
| System Administrator | `admin@csu.edu.ph` | `Admin123!` |

New student accounts can also self-register from the sign-in screen.

### Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port |
| `HOST` | `0.0.0.0` | Bind address |
| `DB_PATH` | `./data/findhub.db` | SQLite database file |
| `UPLOADS_DIR` | `./uploads` | Evidence and item photo storage |

## Project structure

```
csu-findhub/
├── server.js                 # entry point
├── src/
│   ├── app.js                # HTTP server, static + API routing
│   ├── container.js          # composition root (dependency injection)
│   ├── db.js                 # SQLite connection and schema
│   ├── seed.js               # demo data
│   ├── api/router.js         # REST API facade
│   ├── services/             # business rules (one service per concern)
│   ├── repositories/         # data access (users, items, claims, notifications, audit, sessions)
│   ├── domain/views.js       # presentation-safe views and privacy masking
│   └── lib/                  # http helpers, auth hashing, validation, uploads
├── public/                   # presentation layer (web UI)
│   ├── index.html
│   ├── css/styles.css
│   └── js/                   # app shell + views
├── tests/api.test.js         # automated integration tests (12 tests)
├── data/ and uploads/        # runtime files (git-ignored)
```

## Requirements coverage

The system implements the eight functional requirements (FR-001 to FR-008) and the eight non-functional requirements (NFR-001 to NFR-008) of the CSU FindHUB SRS.

| ID | Requirement | Where |
| --- | --- | --- |
| FR-001 | Authentication + role-based access | `src/services/AuthService.js`, `src/api/router.js` |
| FR-002 | Lost item reports | `src/services/LostReportService.js` |
| FR-003 | Found item reports | `src/services/FoundReportService.js` |
| FR-004 | Browse / search / filter | `src/services/SearchService.js` |
| FR-005 | Ownership claims with evidence | `src/services/ClaimService.js` |
| FR-006 | Review / verify claims | `src/services/ReviewService.js` |
| FR-007 | Admin records, accounts, audit | `src/services/AccountService.js`, `RecordService.js`, `AuditService.js` |
| FR-008 | Notifications | `src/services/NotificationService.js` |

## License

MIT - see [LICENSE](LICENSE).
