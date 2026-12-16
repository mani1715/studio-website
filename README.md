# Atelier — Photography website collection

The homepage presents all 13 designs with filters and a shared shortlist. Metechq is one preview at /camera/metechq/.

Run `npm run build`, `npm test` and `npm run dev` from this directory with Node.js 24. Open http://127.0.0.1:4183/. See [studio manager instructions](atelier-collection/README.txt).

Vercel should use the repository root and the checked-in vercel.json settings. The public static build serves atelier-collection/dist. The studio inbox, editing, bookings and private galleries require the separate Node server. The three camera previews use sample data.

The original standalone Metechq application is preserved in [metechq-source](metechq-source/). It is excluded from the collection deployment.
