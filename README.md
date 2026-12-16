# Atelier — Photography website collection

The homepage presents all 13 designs with filters and a shared shortlist. Metechq is one preview at /camera/metechq/.

Run `npm run build`, `npm test` and `npm run dev` from this directory with Node.js 24. Open http://127.0.0.1:4183/. See [studio manager instructions](atelier-collection/README.txt).

Vercel should use the repository root and the checked-in vercel.json settings. The public static build uses `npm run build:public` and serves only `atelier-collection/public-catalogue`. Leave Vercel’s root at the repository root. Remove any dashboard output override pointing to dist or the old Metechq app. The studio inbox, editing, bookings and private galleries require the separate Node server. The three camera previews use sample data.

The original standalone Metechq application is preserved in [metechq-source](metechq-source/). It is excluded from the collection deployment.

## Sales and launch settings

Update the email and call number in `atelier-collection/sales.mjs`. Quote buttons open an editable draft and an email link. No delivery service is involved. The telephone number has no confirmed WhatsApp setting.

Set the production environment variable `PUBLIC_SITE_URL` to your public HTTPS origin, without a path. Production Vercel builds can fall back to `VERCEL_PROJECT_PRODUCTION_URL`. Preview builds stay noindex. The local build stays noindex. No domain is hardcoded.

The root build regenerates the catalogue and camera previews from build.mjs, sales.mjs and camera-templates. Edit the shared CSS and browser scripts in atelier-collection/dist. Never place private material in assets or camera. The static export intentionally excludes local owner content and the manager.

For a separate client copy, run the local server and open /admin/ with the generated owner key. Select the studio, replace the sample photographs and descriptions, edit studio details and project copy, then apply and review. Use only approved images and testimonials. The camera concept copy and media live in the individual camera demo-data.js files and shared camera image folder. Set ATELIER_STUDIO_MODE=1 before starting the local Node service to exercise the stored enquiries and proofing tools. Leave this unset for catalogue previews. Client production hosting needs persistent storage, access controls and HTTPS. Never distribute studio-data, uploads or owner credentials.
