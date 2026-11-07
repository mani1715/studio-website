# Verification — Creative Nest Official 3.1

Checked locally on 18–19 October 2026 on Windows with Node.js 24.19.0. All verification used isolated demonstration data; no real owner password is included in the package.

## Server integration tests

`npm test` passed: **14 tests, 0 failures** (one parent lifecycle test with 13 subtests).

- Protected first-owner setup; unauthenticated admin requests rejected; passwords hashed; session cookies configured.
- Origin and CSRF validation; server source, database and environment files inaccessible through HTTP.
- Invalid and oversized image uploads rejected; valid files decoded, optimized and stripped of EXIF metadata.
- Draft images private; published edits, favourites and ordering visible through the public API.
- Collections preserve photo order and exclude unpublished images, including cover fallback.
- Image replacement preserves the photo identity and collection membership and removes old uploaded copies.
- Categories, website settings and private enquiries persist correctly.
- Content and authenticated sessions survive a full server restart.
- Bulk changes roll back on invalid input; trash hides media; restore creates a draft; permanent deletion removes both image files.
- Password changes revoke previous sessions; login preserves leading/trailing password spaces; logout invalidates the session.
- SQLite snapshots reopen with consistent data.

JavaScript syntax checks passed for the public site, admin, cinematic scenes, server, store, backup and recovery scripts.

## Browser verification

In the app browser, the following complete flows were exercised against the Node server:

1. Sign in, upload a demonstration photo, edit its title/description/category, feature it and publish it.
2. Confirm it appears in the public portfolio; trash it and confirm it disappears; restore it as a private draft.
3. Create and publish a collection, change photo order, and confirm the public shoot page follows that order.
4. Submit a consented test enquiry, see its success reference, and find the saved message in the private admin inbox.
5. Open a portfolio photo, advance to the next image, and close with Escape; focus returns to the opening photo.
6. Inspect the desktop library at 1280 × 720 and mobile homepage/library/editor at 390 × 844. No horizontal document overflow was observed in the mobile checks.
7. Check reduced motion: six unpinned still scenes render, no assigned image source is broken, and no browser console errors were captured in the final check.

Current screenshots are in `verification/admin-live/`. Earlier scroll-position and homepage captures remain in `verification/revision-2/`; root-level verification images are historical prototype captures. Do not use the older admin screenshots as evidence of the current backend.

## Maintenance verification

The actual backup command created a database snapshot, both uploaded image copies and restore instructions from the isolated QA directory. SQLite integrity check returned `ok`. Every uploaded file referenced by that snapshot existed.

The actual owner-recovery command was run against the isolated QA directory. It removed the test owner while retaining all six photo records and the enquiry. The matching backup was copied into a separate directory and reopened through the application, restoring the owner and content successfully.

## Verification limits

No public host or domain is configured. Docker is not installed in this environment, so the included Docker/Compose/Caddy configuration has not been run. Verify HTTPS, proxy headers, disk permissions and backups on the selected production host before launch.

No frame-rate, load-test, Lighthouse or third-party security-audit result is claimed. The story is photographic compositing with CSS motion, not a rigged 3D scene. Email notifications and client delivery are not integrated; enquiries are stored in the admin inbox.

## Creative Nest update — 19 October 2026

Rebranded source defaults and existing local settings for Creative Nest Official / Bhanu after a private database-and-uploads backup. Added an editable photographer name, WhatsApp validation, up to six editable FAQs, a booking process, mobile enquiry navigation and client presentation export. The added integration test covers FAQ validation, empty lists, WhatsApp normalization and public API persistence.

Browser checks covered the desktop homepage at 1440 × 900, mobile homepage and workspace tour at 390 × 844, FAQ expansion, all four tour sections, the preview enquiry message and a live admin FAQ edit appearing on the public site. Mobile checks found no horizontal document overflow; assigned image sources loaded successfully. No console errors were observed in the final workspace and admin checks. Screenshots are in `verification/creative-nest/`.

The exported client demo was verified using a local static HTTP server, separate from the application server. Direct `file:` navigation could not be automated because the browser tool permits only HTTP(S). The exported design uses ordinary relative scripts/images and embedded demonstration data, with no backend dependency. No new public deployment was made.
