# Deploy the studio

This application runs as **one Node.js 24 process with a persistent local disk**. The public website, admin, API and private media are served from the same origin. A Docker image and optional Compose/Caddy configuration are included. No deployment has been performed.

## Requirements

- Node.js 24.13+ in the 24.x line, or Docker with Compose.
- A persistent disk mounted at `DATA_DIR`; allow room for photos, thumbnails, SQLite and backups.
- One application instance. Do not use multiple replicas or a shared network-filesystem SQLite database.
- HTTPS terminated by a reverse proxy. Preserve the original Host header.
- An owned domain pointing to the server, with ports 80 and 443 accessible for the included Caddy configuration.

The default storage quota is 5 GB and can be changed with `MAX_STORAGE_MB`. Image processing can use substantial memory; size the server for the photographs you upload. Up to two images are processed simultaneously.

## Node deployment

Install from `package-lock.json` using `npm ci --omit=dev`. Run `node server/index.mjs` with these environment variables supplied by your service manager:

```dotenv
NODE_ENV=production
HOST=127.0.0.1
PORT=4174
APP_ORIGIN=https://your-domain.example
DATA_DIR=/var/lib/astra
MAX_STORAGE_MB=5120
```

Create the data and backup directories with write access for the non-root application user. Keep source files read-only where practical. Use a service manager to restart the process after failure or a machine restart. Forward HTTPS traffic to the process while retaining the public Host header. Limit request bodies to at least 20 MB at the proxy; the application rejects larger uploads.

The app deliberately refuses production startup without an HTTPS `APP_ORIGIN`. The exact origin must match the address the browser uses, including the port if nonstandard. The health endpoint is `/api/health`, with the same Host requirement.

For one trusted proxy that appends the actual client address to `X-Forwarded-For`, set `TRUST_PROXY=1` and block direct public access to the application port. Leave this unset otherwise. Without it, request limits apply to the proxy's socket address. Configure additional proxy-level abuse controls for an internet-facing deployment.

## Docker with HTTPS

1. Copy `.env.deploy.example` to `.env` and set `STUDIO_DOMAIN` to your real domain. Keep this file private.
2. Point the domain to the server.
3. Run `docker compose up -d --build`.
4. Read `docker compose logs studio` for the first-time setup code. Open `https://your-domain/admin.html`, enter the code, and choose your own owner account.

`compose.yaml` gives the app a persistent `studio-data` volume and the backup command a `studio-backups` volume. Caddy provides the reverse proxy. Only Caddy exposes public ports. Keep the app at one replica. Do not run `docker compose down --volumes` unless you intend to destroy the stored data.

To update, back up first, replace the source, then run `docker compose up -d --build`. The named data volume remains attached across image rebuilds. For production dependency updates, rerun the test suite and take a backup before deploying.

## First launch

The setup code is generated on startup until the first owner account is created. You can supply a long random `ASTRA_SETUP_TOKEN` through your hosting secret store instead. Restrict access to service logs because they contain this initial code. There is no public sign-up and no preinstalled password.

After setup, replace the sample portfolio, set real studio details, review the enquiry privacy notice, and test an upload and enquiry at the deployed origin. The generated camera/photographer visuals remain concept assets unless replaced in the source.

## Backups and recovery

Schedule private off-server copies through your host's backup facilities. The included application backup command is a manual, stop-the-server snapshot:

```sh
docker compose stop studio
docker compose run --rm --no-deps studio npm run backup
docker compose start studio
```

Backups are stored in the persistent backup volume. Copy them to separate private storage; a backup on the same disk does not protect against disk failure. To export them with Docker, copy `/app/backups` from a running studio container using `docker compose cp studio:/app/backups ./private-backups`.

For restoration, stop the app, preserve its current data volume, and populate a fresh data volume/directory with the selected backup's matching `studio.sqlite` and `uploads/`. Start with that restored data location. Validate sign-in, published media and the enquiry inbox before changing public traffic.

Forgotten owner login: stop the app and run `docker compose run --rm --no-deps studio npm run reset-admin`; type the required confirmation. Start the app again and complete owner setup. Only someone with server access can perform this recovery.

## Boundaries

This package is ready to run on the described architecture, not an already-hosted service. Its filesystem-backed storage requires a persistent server or container volume. Ephemeral function filesystems and static-only hosting cannot retain its database and uploads. Moving to such a platform requires adapting storage and database access first.

Email notifications, multiple staff roles, customer login, private client-delivery galleries, payments, films and printed-album ordering are not implemented. The admin and public portfolio requested here are functional; the delivery scene is a visual part of the scroll story. Docker/HTTPS behaviour must be verified on the chosen host before launch.
