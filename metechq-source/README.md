# Metechq — Photography Portfolio & Studio

Metechq is a minimalist, responsive photography portfolio and visual studio website featuring cinematic storytelling, categorized collections, interactive full-frame viewers, an enquiry system, and private studio administration.

## Atelier photography collection

The [Atelier collection](atelier-collection/README.txt) includes ten studio designs, three additional camera previews and a local studio manager. Run it separately from Metechq with Node.js 24.

```sh
cd atelier-collection
npm run build
npm run check
npm run dev
```

Open http://127.0.0.1:4183/ for the collection or http://127.0.0.1:4183/admin/ for the manager. Keep the generated owner key private. The root Vercel deployment remains dedicated to Metechq. Atelier uses its own server and persistent storage.

## 🚀 Deploy to Vercel

This repository is ready for immediate deployment on **Vercel**:

### Option 1: Via Vercel Dashboard (Recommended)
1. Push this folder to a GitHub, GitLab, or Bitbucket repository (e.g., `metechq`).
2. Log in to [Vercel](https://vercel.com) and click **"Add New Project"**.
3. Import your `metechq` repository.
4. Framework Preset: **Other** (Vercel automatically detects the static assets, `vercel.json`, and `/api` serverless routes).
5. Click **Deploy**. Your site will be live on `https://metechq.vercel.app` (or your custom domain) within seconds!

### Option 2: Via Vercel CLI
```bash
npm i -g vercel
vercel
```

The pre-configured `vercel.json` and serverless functions in `/api` handle:
- Static CDN caching for high-resolution images and styles
- Clean URLs and `/media/` rewrites
- Serverless `/api/content`, `/api/enquiries`, and `/api/health` endpoints
- Resilient fallback to `data/content.json` if running in fully static environments

---

## 💻 Local Development

### Prerequisites
- Node.js 20 LTS, 22 LTS, or 24 LTS

1. Use **Node.js 24.13 or newer in the 24.x release line** (the project was tested with 24.19).
2. Double-click **Start Studio.cmd** in this folder. On a new machine, it installs the locked image-processing dependency first; internet access is needed for that installation.
3. Open **http://127.0.0.1:4174** for the website and **http://127.0.0.1:4174/admin.html** for the admin.
4. On the first run, copy the **setup code** from the server window into the admin setup form, then choose your own email and a password of at least 12 characters. There is no default owner password.
5. Keep the server window open while using the website. Press Ctrl+C to stop. Restarting retains your photos, content, enquiries and login account.

The full website and working admin need this server. Opening `index.html` directly or using Python's static HTTP server cannot run the admin or save content.

Command-line alternative, from this folder:

```powershell
npm.cmd ci --omit=dev
npm.cmd start
```

## Manage your photographs

- **Photo library:** upload JPEG, PNG or WebP, up to 20 MB / 60 megapixels per photograph and 20 files per batch. Drag and drop or use Choose files. Each file has an upload result; failed files can be selected again.
- **Edit photo:** set title, category, meaningful image description, focal point, visibility and homepage favourite. Uploaded photos begin as private drafts. Publishing requires a title, description and category.
- **Replace image:** replace the file while keeping its collection membership and position. The website image and thumbnail are regenerated.
- **Order:** arrows in the library control portfolio order and featured homepage order. Up to 12 favourites appear on the homepage.
- **Bulk actions:** select photos to publish, unpublish or move to trash together.
- **Trash:** immediately removes photos from public content. Restore returns a photo to draft. Delete forever permanently removes its uploaded website copies and collection links after confirmation.
- **Collections:** create a shoot, write its story, select photos, reorder them, choose a cover and publish. Unpublished or trashed photos never appear publicly. A collection with no published photographs is hidden.
- **Categories:** create and rename categories. Remove unused ones after reassigning their photos and collections.

Browser pages fetch current saved content on navigation and return to the tab. Reload an already open portfolio if necessary. An image already downloaded to a visitor's device cannot be recalled by unpublishing it.

Uploads are decoded, rotated to their correct orientation and converted into WebP website copies (maximum 3200 pixels) plus thumbnails. Metadata, including GPS data, is not retained in those copies. **Keep your original camera files separately**; this is a website media library, not an original-file archive.

## Website and enquiries

**Website details** changes the studio name, photographer name, contact details, WhatsApp number, social link, location, introduction, hero headline and selected hero/about/story images. It also edits up to six FAQs; leave both question and answer empty to hide a row. The same story photograph is used in the camera LCD, editing monitor and delivery composition. Only published photos can be selected. Missing or unpublished selections fall back to the original visual.

The enquiry form validates input and saves messages in the private **Enquiries** inbox. You can mark messages new/read/archived and permanently delete them. A consent field and editable privacy notice are included. **Email/SMS notifications are not enabled; check the inbox.** No message is sent to an external service.

The site includes category filters, collection pages, full-screen photo viewing, arrow-key/Escape navigation, swipe navigation, mobile layouts, skip links and reduced-motion story scenes. Films, reviews and printed albums are not advertised as active services without real content.

Five distinct generated sample portfolio photographs and three sample collections are seeded once on a new database. Replace or unpublish them from the admin. The cinematic photographer, camera and studio scene assets are also generated demonstration visuals. The scroll sequence uses photographic compositing and CSS perspective, not a rigged 3D model.

## Where your work is saved

`data/studio.sqlite` holds the account, settings, categories, photo records, collections and enquiries. `data/uploads/` holds processed photographs and thumbnails. `DATA_DIR` can select another persistent directory. Do not put this directory on a public web server or include it in a source archive.

Defaults: 5 GB media quota, one owner account, 12-hour sessions, loopback access only. Draft and trash media requests require authentication. Passwords use salted scrypt hashes; sessions use hashed random tokens and HttpOnly cookies. Mutating admin requests validate both origin and session CSRF tokens. The server only serves an explicit list of public files.

## Back up and restore

1. Stop the server (Ctrl+C).
2. Run `npm run backup` from this folder, using the same `DATA_DIR` environment variable if customised.
3. Copy the resulting timestamped `backups/` folder to separate private storage, then restart the server.

The maintenance lock refuses backup while the server is running so photos cannot change during the snapshot. The backup contains a SQLite snapshot and uploads. It also contains account and enquiry records: keep it private.

To restore: stop the server, preserve the existing data directory, copy a backup's `studio.sqlite` and `uploads/` into a new empty directory, and start with `DATA_DIR` pointing to it. Restore the whole matching backup, not just one file. Restoring an older backup also restores its account password and enquiry state. Do not copy lock, WAL or SHM files from a running database.

For a forgotten password, stop the server and run `npm run reset-admin`. Type `RESET OWNER` when prompted. This removes the account and sessions, retains content, and enables first-time setup again on the next start. No recovery email is sent.

## Deployment and verification

Read **DEPLOYMENT.md** for Node/Docker deployment with HTTPS and persistent storage. The project is prepared for deployment but has **not** been publicly hosted. No domain or hosting service has been purchased or configured.

Run `npm test` for server integration tests. See **VERIFICATION.md** for tested flows and limits. Original design notes remain in `REVISION-2.md` and `storyboard.html`; their prototype-era storage statements are superseded by this README.

## Share the client demonstration

The separate **creative-nest-client-demo.zip** is designed for your client. Extract it, then open `index.html`. It includes the public design and a read-only workspace tour. It contains no accounts, passwords or private enquiries. The demo form clearly reports that nothing is sent.

To regenerate that presentation from the included generated sample content, run `npm run demo`; the result is in `client-demo/`. This command does not export your real database or original uploads. The full server-backed admin remains in this main project.

See **CLIENT-PROPOSAL.md** for the ₹15,000 website project scope. That price is not a photography service price and does not appear on the public site. Contact details remain blank until supplied. The illustrated photographer is fictional, not a portrait of Bhanu.
