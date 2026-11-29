# Rabbitastro GitHub JSON Prediction Repository

Branch: `test-matrix-of-destiny-rhd`

## Purpose and safety boundaries

The prediction repository is stored as JSON files in this GitHub repository. Vercel serverless API routes perform authenticated reads and writes. Google Apps Script remains only as the Admin authentication/session service.

This migration does not modify the existing calculation modules in `assets/js/`. The built-in prediction datasets remain the active baseline; GitHub-managed published predictions are additive through the existing compatibility adapter. Formula changes and genuinely new executable Engines/Features still require reviewed code changes and regression tests.

All work is limited to `test-matrix-of-destiny-rhd`. Do not merge to `main` or `Admin`, and do not promote a production deployment without separate approval.

## JSON collections

| File | Collection |
| --- | --- |
| `data/predictions/engines.json` | Engines and enabled/disabled state |
| `data/predictions/features.json` | Engine Features and enabled/disabled state |
| `data/predictions/categories.json` | Categories |
| `data/predictions/topics.json` | Topics |
| `data/predictions/variables.json` | Runtime variables |
| `data/predictions/predictions.json` | Prediction content |
| `data/predictions/rules.json` | Conditional rules |
| `data/predictions/mappings.json` | Rule-to-prediction mappings |

Each file has `schemaVersion`, `collection`, `updatedAt`, and `records`. Records keep the existing Admin shape: `id`, `engineId`, `parentId`, `name`, `title`, `description`, `content`, `data`, `priority`, `status`, `version`, `sortOrder`, timestamps, and actor. A bounded per-record history is retained in the same JSON file; Git commits also preserve the complete file history.

## Vercel Preview environment

Set these variables for the Preview environment and specifically for Git branch `test-matrix-of-destiny-rhd`:

- `GAS_WEB_APP_URL`: existing Apps Script Web App URL. Keep this for login, session validation, logout, and rotating the two Admin credentials.
- `GITHUB_TOKEN`: a fine-grained GitHub token stored as an encrypted Vercel environment variable. It must have Contents: Read and write for only `rattasart153-ops/rabbitastro`. Never put this token in browser code, HTML, or client storage.
- `GITHUB_REPOSITORY`: optional; defaults to `rattasart153-ops/rabbitastro`.
- `PREDICTION_BRANCH`: optional; defaults to `test-matrix-of-destiny-rhd`. Keep this pinned to the test branch for this work.

After adding or changing environment variables, redeploy the Preview deployment. Do not add these settings to Production.

## API behavior

- `POST /api/admin` proxies Admin login/session actions to Apps Script and handles authenticated prediction-management actions.
- `POST /api/admin` with `action: "predictionSave"` saves prediction edits as `draft` in GitHub, even when the prior version was Published. Saving never publishes content.
- `POST /api/admin` with `action: "predictionPublish"` is a separate Full Admin-only action that promotes the selected Draft to `published`.
- `GET /api/public-predictions` is the Main Website read endpoint. It returns only Published records from the allowlisted content groups across Engines 1–4, strips internal history/metadata, and uses no-store caching so the next page load reads the current GitHub version.
- `GET /api/predictions` validates the Admin session through Apps Script and returns the Admin runtime, including Draft records for Admin preview.
- Both Full Admin and Read-Only Admin can list records. Only Full Admin can save, archive, publish, or roll back.
- Each write includes the current file SHA. A stale SHA returns a conflict response rather than overwriting another administrator's newer change.
- The browser never receives the GitHub token.

## Immutable originals and version snapshots

The store now preserves two additional layers before each collection mutation:

- The first write to a collection creates an immutable copy at `data/predictions/original/<collection-file>`. This is a point-in-time copy of the complete collection immediately before its first managed change. It is never overwritten by later edits.
- Before an existing record is updated, archived, published, or rolled back, its prior version is written once to `data/predictions/history/<collection>/<record-hash>/vNNNN.json`. The record hash keeps arbitrary record IDs from becoming unsafe file paths. These snapshots are immutable.
- The current collection remains at its existing path under `data/predictions/`. The embedded per-record history retains the latest 50 versions; Admin history and rollback also read immutable snapshots from GitHub and expose the latest 100 versions. Older immutable snapshots remain stored in the repository, and Git commits provide an additional repository-level audit trail.

The original and history snapshots are created through the server-side GitHub Contents API using the same branch-pinned token. A snapshot path is created only if it does not already exist. A stale current-file SHA still fails with a conflict instead of overwriting another administrator's change. If snapshot creation fails, the current collection is not updated.

No client-side GitHub token is used. Vercel Preview must have `GITHUB_TOKEN`, `GITHUB_REPOSITORY`, and `PREDICTION_BRANCH` configured as described above. The branch must remain pinned to `test-matrix-of-destiny-rhd` for this experiment.

## Apps Script

The branch's `google-apps-script/Code.gs` now contains authentication/session functions only. It does not use Google Sheets, SpreadsheetApp, or LockService. Copy this file into the existing Apps Script project and deploy a new Web App version while keeping the existing deployment URL. No spreadsheet initialization is required.

The existing Script Properties for the two Admin accounts remain in use. Do not rerun account initialization unless you intentionally want to reset both credentials.

## Data migration note

The previous documentation described a spreadsheet-backed central repository. That storage path has been retired. The spreadsheet was documented as being created only after an explicit initialization action; this branch's current migration starts with empty JSON collections for Categories, Topics, Variables, Predictions, Rules, and Mappings. The four Engine records and eight existing Feature records were seeded from the prior Apps Script initializer.

Engine 1 has now had a first-pass, non-destructive extraction into JSON draft records on branch `test-matrix-of-destiny-rhd` (2026-11-28). The copied content includes its category/topic metadata, core and detailed interpretations, ascendant layers, Rabbit/RHD content, Matrix Destiny Arcana meanings, the level scale, and age-cycle interpretation profiles. All imported records remain `draft`; none has been published or activated. Source JavaScript and calculation formulas remain unchanged. The first pass preserves exact source literals in the record `content` field; normalization, compatibility overlay, Admin write testing, and parity checks are still required. Engine 2 has now had a first-pass, non-destructive extraction into JSON draft records (2026-11-28). Its nine deity profiles combine the exact `GOD_DATA` and `GOD_RITUAL` payloads and retain the original rabbit-number keys. Engine 3 has now had a first-pass extraction (2026-11-29): 125 question records, 10 separate Admin overrides, six category descriptors, the existing easy/deep/arch-deep and result-code lookup tables, and a separate Engine 3 copy of the 45 category/result payloads. All 298 Engine 3 Prediction records and 170 mappings remain `draft`; they are split into `engine3-predictions.json` (public-safe lookup content) and `engine3-admin-predictions.json` (Admin-only deep/override content) so each file remains readable through the GitHub Contents API. The original calculation logic and generated `OREGU_EXTRA_DEEP` logic remain in JavaScript. Engine 4 has not yet been migrated.

## Test checklist

1. Confirm Vercel Preview has `GAS_WEB_APP_URL` and `GITHUB_TOKEN` scoped only to `test-matrix-of-destiny-rhd`.
2. Update the Apps Script Web App deployment with this branch's auth-only `Code.gs`.
3. Sign in with Full Admin; verify Read-Only Admin can sign in but cannot write.
4. Open Engine/Feature management; toggle one item off and back on.
5. Edit an existing Published Prediction and save it. Confirm the new version is Draft and the Main Website still receives the prior Published version.
6. Publish the Draft as a separate action. Confirm `GET /api/public-predictions` now returns the new Published version and excludes Draft/Archived records across all four Engines.
7. Verify Read-Only Admin can browse records but cannot see or invoke edit, save, archive, publish, or rollback controls.
8. Inspect history and rollback. Confirm each write creates a Git commit on the test branch.
9. Verify all four built-in Engines still calculate using the unchanged original JavaScript modules.
10. Confirm `main`, `Admin`, and Production remain unchanged.
