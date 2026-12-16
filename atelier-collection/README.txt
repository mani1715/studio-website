ATELIER — PHOTOGRAPHY WEBSITE COLLECTION

Ten original, fictional studio demos:
Maison / Nocturne / Form / Heirloom / Muse / Terrain / Presence / Savour / Spectrum / Collective

Each studio now includes 15 pages: home, portfolio, three project stories,
studio, experience, enquiry, services overview, three dedicated services,
packages, grouped FAQ, and a shoot planner.
The collection includes category filters, a persistent local shortlist,
and downloadable design selections. Project galleries support keyboard
navigation and a modal photograph viewer.

RUN
  npm run build
  npm run check
  npm run dev
  Open http://127.0.0.1:4183

EDIT
  content.mjs — studio copy, palettes, projects, services, FAQs
  build.mjs — static page generation and distinct homepage structures
  dist/style.css — shared foundations and individual studio styles
  dist/app.js — menus, gallery, filters, shortlist, enquiry previews
  assets.json — image provenance and descriptions

STUDIO MANAGER
  Start the server and open http://127.0.0.1:4183/admin/.
  Use the private key generated in studio-data/owner-key.txt. Keep this key
  private. A single owner can manage all ten demos. Sessions last eight hours.
  Choose the studio, then Studio desk for the inbox, bookings and galleries.
  Under Photographer details add real contacts, pricing, authorised client
  logos, testimonials, directions and WhatsApp including country code.
  Save draft keeps edits on disk. Apply updates the local website.
  Studio desk changes apply immediately. Additional portfolio projects can
  be published and unpublished without rebuilding the original three stories.

BOOKING AND ORDERS
  The ten main sites store requests in the studio inbox. Confirming a date
  blocks the whole day for that studio. Dates use Indian standard time.
  Print, album and gift requests are quoted manually. Add a provider checkout
  link to enable hosted payment. Check payment receipts with the provider.
  Resend notification support uses RESEND_API_KEY and MAIL_FROM in the server
  environment and the booking email in the studio profile. Confirmed requests
  send a client email when configured. No email service is enabled by default.
  English, Telugu and Hindi cover the main enquiry form labels and consent.
  The editorial pages and most other controls use English.

PRIVATE GALLERIES
  Create a gallery, record its passphrase and upload photographs. Give the
  client the gallery code and passphrase separately. Use Private gallery on
  the matching design. Selected frame numbers appear in Studio desk. Revoking
  access closes the gallery but leaves files on disk. Public project uploads
  belong in dist/uploads. Private proofs are stored outside the public folder.
  Back up studio-data and dist/uploads securely. Do not distribute either
  folder or the owner key with a generic demonstration package.

CAMERA ARCHIVE
  The supplied projects share twelve generated photographs. Behind the lens
  presents these on every design. The collection also includes the Metechq
  and Creative Nest client demos, plus an ASTRA preview adapted from its
  archived frontend with the shared sample catalogue. These three previews
  have separate presentation-only forms. Original source folders are intact.
  The original ten designs use credited photography listed under /credits/.

HOSTING AND TESTING
  The local Node server binds to loopback. The previous Sites manifest serves
  static files only. It cannot provide the inbox, live gallery or booking APIs.
  A public launch requires a server deployment with persistent storage, HTTPS,
  a verified business profile, privacy terms and a real payment provider.
  Deploy studios separately for independent owners. Search indexing stays
  off for demos. LocalBusiness data appears when a location is supplied.
  Run node verify-desk.mjs and node cms-check.mjs in a development copy with
  the server stopped. Both use temporary test entries and restore prior data.
  The admin and APIs use local storage on disk. Analytics count page loads,
  including owner visits, rather than unique people.

Website customisation enquiries — 8328284501 · ettelamaneesh@gmail.com
