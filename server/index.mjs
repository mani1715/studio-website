import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeFile, unlink, stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { randomBytes, createHash, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { isIP } from 'node:net';
import sharp from 'sharp';
import { openStore, defaults } from './store.mjs';
import { acquireLock } from './lock.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const derive = promisify(scrypt);
const hash = text => createHash('sha256').update(text).digest('hex');
const random = () => randomBytes(32).toString('hex');
const equal = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return x.length === y.length && timingSafeEqual(x, y); };
export async function passwordHash(password) { const salt = randomBytes(16).toString('hex'); return `${salt}:${(await derive(password, salt, 64)).toString('hex')}`; }
export async function passwordMatches(password, stored) { const [salt, key] = stored.split(':'); return equal((await derive(password, salt, 64)).toString('hex'), key); }
const fail = (message, status = 400) => { throw Object.assign(new Error(message), { status }); };
const text = (v, max = 200, required = false) => {
  if (typeof v !== 'string' || v.length > max || /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v)) fail(`Enter valid text (up to ${max} characters).`);
  const result = v.trim(); if (required && !result) fail('Please complete every required field.'); return result;
};
const email = v => { const value = text(v, 254, true).toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) fail('Enter a valid email address.'); return value; };
const password = v => { if (typeof v !== 'string' || v.length < 12 || v.length > 128) fail('Use a password between 12 and 128 characters.'); return v; };
const integer = (v, min, max) => { if (!Number.isInteger(v) || v < min || v > max) fail('A number is outside its allowed range.'); return v; };
const choice = (v, choices) => { if (!choices.includes(v)) fail('Choose a valid option.'); return v; };

export async function createApp(options = {}) {
  const directory = path.resolve(options.dataDir || process.env.DATA_DIR || path.join(root, 'data'));
  const production = options.production ?? process.env.NODE_ENV === 'production';
  const configuredOrigin = options.origin || process.env.APP_ORIGIN;
  if (production && (!configuredOrigin || new URL(configuredOrigin).protocol !== 'https:')) throw new Error('Production requires APP_ORIGIN=https://your-domain.');
  const releaseLock=acquireLock(directory);
  let store;try{store=openStore(directory);}catch(error){releaseLock();throw error;}
  const { get, all, run, transaction, audit } = store;
  const setupToken = options.setupToken || process.env.METECHQ_SETUP_TOKEN || process.env.ASTRA_SETUP_TOKEN || random();
  const maxStorage = Number(options.maxStorage || process.env.MAX_STORAGE_MB || 5120) * 1024 * 1024;
  const limits = new Map(); let activeUploads = 0;
  const server = http.createServer(handler);
  server.requestTimeout = 60000; server.headersTimeout = 15000;
  const origin = () => configuredOrigin ? new URL(configuredOrigin).origin : `http://127.0.0.1:${server.address()?.port || 4174}`;
  const tick = setInterval(() => { const now = Date.now(); for (const [key, value] of limits) if (value.end < now) limits.delete(key); run('DELETE FROM sessions WHERE expires < ?', now); }, 60000).unref();
  server.on('close', () => { clearInterval(tick); store.db.close(); releaseLock(); });
  function rate(req, name, count, duration) {
    // Opt in only behind one trusted reverse proxy that appends the actual client address.
    const forwarded = process.env.TRUST_PROXY === '1' ? String(req.headers['x-forwarded-for'] || '').split(',').at(-1).trim() : '';
    const address = isIP(forwarded) ? forwarded : req.socket.remoteAddress;
    const key = `${name}:${address}`, now = Date.now();
    let value = limits.get(key); if (!value || value.end < now) value = { count: 0, end: now + duration };
    value.count++; limits.set(key, value); if (value.count > count) fail('Too many attempts. Please wait and try again.', 429);
  }
  function json(res, data, code = 200) { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(data)); }
  async function body(req, max = 65536) {
    if (Number(req.headers['content-length']) > max) { req.resume(); fail('This upload is too large.', 413); }
    let size = 0; const chunks = [];
    for await (const chunk of req) { size += chunk.length; if (size > max) fail('This upload is too large.', 413); chunks.push(chunk); }
    return Buffer.concat(chunks);
  }
  async function jsonBody(req) {
    if (!req.headers['content-type']?.startsWith('application/json')) fail('Expected JSON.', 415);
    let data; try { data = JSON.parse((await body(req)).toString()); } catch (err) { if (err.status) throw err; fail('Invalid request body.'); }
    if (!data || Array.isArray(data) || typeof data !== 'object') fail('Invalid request body.'); return data;
  }
  function session(req, required = true) {
    const cookies = req.headers.cookie?.split(';').map(s => s.trim()) || [];
    const token = (cookies.find(s => s.startsWith('metechq_session=')) || cookies.find(s => s.startsWith('astra_session=')))?.split('=')[1];
    const found = token && get('SELECT * FROM sessions WHERE token=? AND expires>?', hash(token), Date.now());
    if (!found && required) fail('Please sign in to continue.', 401); return found || null;
  }
  function cookie(res, token = '', seconds = 43200) { res.setHeader('Set-Cookie', `metechq_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${seconds}${origin().startsWith('https:') ? '; Secure' : ''}`); }
  function signIn(res) {
    const token = random(), csrf = random();
    run('INSERT INTO sessions VALUES(?,?,?)', hash(token), csrf, Date.now() + 43200000); cookie(res, token);
    return { authenticated: true, email: get('SELECT email FROM users WHERE id=1').email, csrf };
  }
  function category(id) { if (typeof id!=='string' || !get('SELECT id FROM categories WHERE id=?', id)) fail('Choose an existing category.'); return id; }
  function media(id) { if(typeof id!=='string')fail('Invalid photo identifier.');const found = get('SELECT * FROM media WHERE id=?', id); if (!found) fail('Photo not found.', 404); return found; }
  function validPublish(m) { if (!m.title.trim() || !m.alt.trim() || !m.categoryId) fail('Add a title, image description and category before publishing.'); }
  function collectionData(data) {
    const photoIds = data.photoIds;
    if (!Array.isArray(photoIds) || photoIds.length > 500 || new Set(photoIds).size !== photoIds.length) fail('Choose up to 500 unique photos.');
    photoIds.forEach(id => { if (typeof id !== 'string' || media(id).status === 'deleted') fail('Remove trashed photos from the collection.'); });
    const status = choice(data.status, ['draft', 'published']);
    if (status === 'published' && !photoIds.some(id => media(id).status === 'published')) fail('Publish at least one photo before publishing the collection.');
    const coverId = data.coverId || photoIds[0] || null;
    if (coverId && !photoIds.includes(coverId)) fail('The cover must be a photo in this collection.');
    return { title: text(data.title, 150, true), description: text(data.description || '', 3000), categoryId: category(data.categoryId),
      status, coverId, location: text(data.location || '', 200), photoIds };
  }
  async function processImage(req) {
    if (activeUploads >= 2) fail('Two photos are being processed. Please try again shortly.', 429);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(req.headers['content-type']?.split(';')[0])) fail('Choose a JPEG, PNG or WebP image.', 415);
    activeUploads++;
    try {
      const input = await body(req, 20 * 1024 * 1024);
      const decoder = sharp(input, { limitInputPixels: 60000000, failOn: 'warning' });
      const info = await decoder.metadata();
      if (!['jpeg', 'png', 'webp'].includes(info.format) || (info.pages || 1) !== 1) fail('Choose a single-frame JPEG, PNG or WebP image.', 415);
      const large = await decoder.rotate().resize({ width: 3200, height: 3200, fit: 'inside', withoutEnlargement: true }).webp({ quality: 88 }).toBuffer({ resolveWithObject: true });
      const thumbnail = await sharp(large.data).resize({ width: 720, height: 720, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
      const bytes = large.data.length + thumbnail.length;
      if (get('SELECT COALESCE(SUM(bytes),0) total FROM media').total + bytes > maxStorage) fail('Storage limit reached. Empty the trash or increase MAX_STORAGE_MB.', 409);
      const key = random(), file = `uploads/${key}.webp`, thumb = `uploads/${key}-thumb.webp`;
      try { await writeFile(path.join(directory, file), large.data, { flag: 'wx' }); await writeFile(path.join(directory, thumb), thumbnail, { flag: 'wx' }); }
      catch (err) { await Promise.all([file, thumb].map(f => unlink(path.join(directory, f)).catch(() => {}))); throw err; }
      return { file, thumbnail: thumb, width: large.info.width, height: large.info.height, bytes };
    } catch (err) { if (err.status) throw err; if (err.code === 'ENOSPC') fail('The server disk is full.', 507); fail('This file could not be read as a valid image. Try exporting it as JPEG or PNG.', 422); }
    finally { activeUploads--; }
  }
  async function removeFiles(m) { for (const file of [m.file, m.thumbnail]) if (/^uploads\/[a-f0-9]{64}(?:-thumb)?\.webp$/.test(file)) await unlink(path.join(directory, file)).catch(err => { if (err.code !== 'ENOENT') throw err; }); }
  async function handler(req, res) {
    res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'same-origin'); res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' blob: data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    if (production) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
    try {
      const currentPort = server.address()?.port || 4174;
      const host = req.headers.host || '';
      const allowedHosts = new Set([new URL(origin()).host, `127.0.0.1:${currentPort}`, `localhost:${currentPort}`, `127.0.0.1`, `localhost`]);
      if (!allowedHosts.has(host) && !host.endsWith('.ngrok-free.dev') && !host.endsWith('.vercel.app')) fail('Unrecognized host.', 421);
      const url = new URL(req.url, origin()), pathname = url.pathname, method = req.method;
      if (!['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) fail('Method not allowed.', 405);
      const reqOrigin = req.headers.origin || '';
      const allowedOrigins = new Set([origin(), `http://127.0.0.1:${currentPort}`, `http://localhost:${currentPort}`]);
      if (!['GET', 'HEAD'].includes(method) && !allowedOrigins.has(reqOrigin) && !reqOrigin.endsWith('.ngrok-free.dev') && !reqOrigin.endsWith('.vercel.app')) fail('Request origin does not match this website.', 403);
      if (pathname === '/api/health' && method === 'GET') return json(res, { ok: true });
      if (pathname === '/api/content' && method === 'GET') return json(res, store.content());
      if (pathname === '/api/session' && method === 'GET') {
        const current = session(req, false);
        return json(res, { setupRequired: !get('SELECT id FROM users'), authenticated: !!current,
          ...(current ? { csrf: current.csrf, email: get('SELECT email FROM users').email } : {}) });
      }
      if (pathname === '/api/setup' && method === 'POST') {
        rate(req, 'setup', 10, 900000);
        if (get('SELECT id FROM users')) fail('The owner account has already been created.', 409);
        const data = await jsonBody(req); if (!equal(data.token, setupToken)) fail('The setup code is incorrect. Use the code printed by the server.', 403);
        const ownerEmail = email(data.email), ownerPassword = await passwordHash(password(data.password));
        run('INSERT INTO users VALUES(1,?,?)', ownerEmail, ownerPassword); audit('Owner account created'); return json(res, signIn(res), 201);
      }
      if (pathname === '/api/login' && method === 'POST') {
        rate(req, 'login', 12, 900000); const data = await jsonBody(req);
        const owner = get('SELECT * FROM users WHERE id=1');
        const suppliedEmail = email(data.email), suppliedPassword = password(data.password);
        const valid = owner && await passwordMatches(suppliedPassword, owner.password);
        if (!valid || suppliedEmail !== owner.email) fail('Email or password is incorrect.', 401);
        return json(res, signIn(res));
      }
      if (pathname === '/api/enquiries' && method === 'POST') {
        rate(req, 'enquiries', 8, 3600000); const data = await jsonBody(req);
        if (data.website) return json(res, { ok: true }, 202);
        if (data.consent !== true) fail('Please agree to the enquiry privacy notice.');
        const contact = text(data.contact, 254, true);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) && !/^[+\d ()-]{7,25}$/.test(contact)) fail('Enter a valid email address or phone number.');
        const date = text(data.date || '', 10);
        if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date)) fail('Choose a valid date.');
        const type = text(data.type, 100, true); if (!get('SELECT id FROM categories WHERE name=?', type)) fail('Choose an available shoot type.');
        const id = store.id();
        run('INSERT INTO enquiries VALUES(?,?,?,?,?,?,?,?,?)', id, text(data.name, 100, true), contact, type, date, text(data.location, 200, true), text(data.message || '', 5000), 'new', new Date().toISOString());
        return json(res, { ok: true, reference: id.slice(0, 8) }, 201);
      }
      if (pathname.startsWith('/api/admin/') || pathname === '/api/logout') {
        const current = session(req);
        if (!['GET', 'HEAD'].includes(method) && !equal(req.headers['x-csrf-token'], current.csrf)) fail('Your session needs refreshing. Reload and try again.', 403);
        if (pathname === '/api/logout' && method === 'POST') { run('DELETE FROM sessions WHERE token=?', current.token); cookie(res, '', 0); return json(res, { ok: true }); }
        if (pathname === '/api/admin/content' && method === 'GET') return json(res, { ...store.content(true),
          counts: { enquiries: get("SELECT COUNT(*) n FROM enquiries WHERE status='new'").n, storage: get('SELECT COALESCE(SUM(bytes),0) n FROM media').n, storageLimit: maxStorage },
          activity: all('SELECT action,createdAt FROM audit ORDER BY id DESC LIMIT 12') });
        if (pathname === '/api/admin/account' && method === 'PUT') {
          const data = await jsonBody(req), owner = get('SELECT * FROM users WHERE id=1');
          rate(req, 'password', 8, 900000);
          if (!await passwordMatches(password(data.currentPassword), owner.password)) fail('Current password is incorrect.', 403);
          const next = await passwordHash(password(data.password));
          transaction(() => { run('UPDATE users SET email=?,password=? WHERE id=1', email(data.email), next); run('DELETE FROM sessions'); audit('Owner account updated; previous sessions signed out'); });
          return json(res, signIn(res));
        }
        if (pathname === '/api/admin/settings' && method === 'PUT') {
          const data = await jsonBody(req), next = {};
          for (const key of Object.keys(defaults).filter(key => key !== 'faqs')) next[key] = text(data[key] ?? '', ['introduction','privacy'].includes(key) ? 3000 : 400, ['name','heroTitle','privacy'].includes(key));
          const faqs=data.faqs ?? store.settings().faqs;
          if(!Array.isArray(faqs)||faqs.length>6)fail('Add up to six frequently asked questions.');
          next.faqs=faqs.map(item=>{if(!item||typeof item!=='object')fail('Enter a valid question and answer.');return {question:text(item.question,180,true),answer:text(item.answer,1200,true)};});
          if (next.email) next.email = email(next.email);
          if(next.whatsapp){next.whatsapp=next.whatsapp.replace(/[+ ()-]/g,'');if(!/^[1-9]\d{7,14}$/.test(next.whatsapp))fail('Enter the WhatsApp number with country code, for example +91 followed by the phone number.');}
          if (next.instagram) { let u; try { u = new URL(next.instagram); } catch { fail('Enter a complete HTTPS social profile URL.'); } if (u.protocol !== 'https:' || u.username || u.password) fail('Use an HTTPS profile link.'); }
          for (const key of ['heroPhotoId', 'aboutPhotoId', 'storyPhotoId']) if (next[key] && media(next[key]).status !== 'published') fail('Choose a published photo for the website images.');
          run('UPDATE settings SET value=? WHERE id=1', JSON.stringify(next)); audit('Website details updated'); return json(res, { ok: true });
        }
        if (pathname === '/api/admin/media' && method === 'POST') {
          const image = await processImage(req), id = store.id(), now = new Date().toISOString();
          try { run(`INSERT INTO media(id,title,alt,status,position,file,thumbnail,width,height,bytes,createdAt,updatedAt)
            VALUES(?,?,'','draft',?,?,?,?,?,?,?,?)`, id, 'Untitled photograph', get('SELECT COALESCE(MAX(position),0)+1 n FROM media').n, image.file, image.thumbnail, image.width, image.height, image.bytes, now, now); }
          catch (err) { await removeFiles(image); throw err; }
          audit('Photo uploaded as draft'); return json(res, store.mediaDTO(media(id)), 201);
        }
        if (pathname === '/api/admin/media/bulk' && method === 'POST') {
          const data = await jsonBody(req), status = choice(data.status, ['draft','published','deleted']);
          if (!Array.isArray(data.ids) || !data.ids.length || data.ids.length > 100) fail('Select between 1 and 100 photos.');
          transaction(() => {
            const rows = data.ids.map(id => media(id));
            rows.forEach(m => { if (m.status === 'deleted') fail('Restore photos from the trash first.'); if (status === 'published') validPublish(m); });
            rows.forEach(m => run('UPDATE media SET status=?,revision=revision+1,updatedAt=? WHERE id=?', status, new Date().toISOString(), m.id));
            audit(`${rows.length} photo(s) changed to ${status}`);
          }); return json(res, { ok: true });
        }
        const matchMedia = pathname.match(/^\/api\/admin\/media\/([a-zA-Z0-9-]+)(?:\/(file|move|restore))?$/);
        if (matchMedia) {
          const m = media(matchMedia[1]), action = matchMedia[2];
          if (method === 'PUT' && !action) {
            if (m.status === 'deleted') fail('Restore this photo before editing.', 409);
            const data = await jsonBody(req), title = text(data.title,150,true), alt = text(data.alt,500), categoryId = data.categoryId ? category(data.categoryId) : null;
            const status = choice(data.status,['draft','published']); if (status === 'published') validPublish({ title,alt,categoryId });
            run('UPDATE media SET title=?,alt=?,categoryId=?,status=?,featured=?,focalX=?,focalY=?,revision=revision+1,updatedAt=? WHERE id=?', title, alt, categoryId, status, data.featured === true ? 1 : 0, integer(data.focalX,0,100), integer(data.focalY,0,100), new Date().toISOString(), m.id);
            audit('Photo details saved'); return json(res, store.mediaDTO(media(m.id)));
          }
          if (method === 'POST' && action === 'file') {
            if (m.status === 'deleted') fail('Restore this photo before replacing it.', 409);
            const image = await processImage(req);
            try {
              const latest=media(m.id);
              if(latest.revision!==m.revision || latest.status==='deleted')fail('This photograph changed during upload. Reload and try again.',409);
              run('UPDATE media SET file=?,thumbnail=?,width=?,height=?,bytes=?,demo=0,revision=revision+1,updatedAt=? WHERE id=?', image.file,image.thumbnail,image.width,image.height,image.bytes,new Date().toISOString(),m.id);
            }
            catch (err) { await removeFiles(image); throw err; }
            await removeFiles(m); audit('Photo file replaced'); return json(res, store.mediaDTO(media(m.id)));
          }
          if (method === 'POST' && action === 'move') {
            const data = await jsonBody(req), direction = choice(data.direction,[-1,1]);
            const rows = all("SELECT id,position FROM media WHERE status!='deleted' ORDER BY position,createdAt"), i = rows.findIndex(p => p.id === m.id), other = rows[i+direction];
            if (other && i >= 0) transaction(() => { run('UPDATE media SET position=? WHERE id=?', other.position,m.id); run('UPDATE media SET position=? WHERE id=?', m.position,other.id); });
            return json(res, { ok: true });
          }
          if (method === 'POST' && action === 'restore') { run("UPDATE media SET status='draft',revision=revision+1 WHERE id=? AND status='deleted'",m.id); audit('Photo restored as draft'); return json(res,{ok:true}); }
          if (method === 'DELETE' && !action) {
            if (url.searchParams.get('permanent') === 'true') {
              if (m.status !== 'deleted') fail('Move this photo to trash before permanently deleting it.',409);
              await removeFiles(m); run('DELETE FROM media WHERE id=?',m.id); audit('Trashed photo permanently deleted');
            } else { run("UPDATE media SET status='deleted',revision=revision+1 WHERE id=?",m.id); audit('Photo moved to trash'); }
            return json(res,{ok:true});
          }
        }
        if (pathname === '/api/admin/categories' && method === 'POST') {
          const data = await jsonBody(req), id = store.id();
          const name = text(data.name,80,true); if (get('SELECT id FROM categories WHERE name=?',name)) fail('That category already exists.',409);
          run('INSERT INTO categories VALUES(?,?,?)',id,name,get('SELECT COALESCE(MAX(position),0)+1 n FROM categories').n); audit('Category created'); return json(res,{id},201);
        }
        const matchCategory = pathname.match(/^\/api\/admin\/categories\/([a-zA-Z0-9-]+)$/);
        if (matchCategory) {
          const id = category(matchCategory[1]);
          if (method === 'PUT') { const data = await jsonBody(req), name = text(data.name,80,true); if (get('SELECT id FROM categories WHERE name=? AND id!=?',name,id)) fail('That category already exists.',409); run('UPDATE categories SET name=? WHERE id=?',name,id); audit('Category renamed'); return json(res,{ok:true}); }
          if (method === 'DELETE') { if (get('SELECT id FROM media WHERE categoryId=?',id) || get('SELECT id FROM collections WHERE categoryId=?',id)) fail('Reassign photos and collections before deleting this category.',409); run('DELETE FROM categories WHERE id=?',id); audit('Unused category deleted'); return json(res,{ok:true}); }
        }
        if (pathname === '/api/admin/collections' && method === 'POST') {
          const c = collectionData(await jsonBody(req)), id = store.id();
          transaction(() => { run('INSERT INTO collections VALUES(?,?,?,?,?,?,?,?,?)',id,c.title,c.description,c.categoryId,c.coverId,c.status,c.location,get('SELECT COALESCE(MAX(position),0)+1 n FROM collections').n,new Date().toISOString()); c.photoIds.forEach((p,i)=>run('INSERT INTO collection_media VALUES(?,?,?)',id,p,i)); audit('Collection created'); });
          return json(res,{id},201);
        }
        const matchCollection = pathname.match(/^\/api\/admin\/collections\/([a-zA-Z0-9-]+)$/);
        if (matchCollection) {
          const id = matchCollection[1]; if (!get('SELECT id FROM collections WHERE id=?',id)) fail('Collection not found.',404);
          if (method === 'PUT') { const c = collectionData(await jsonBody(req)); transaction(()=> { run('UPDATE collections SET title=?,description=?,categoryId=?,coverId=?,status=?,location=?,updatedAt=? WHERE id=?',c.title,c.description,c.categoryId,c.coverId,c.status,c.location,new Date().toISOString(),id); run('DELETE FROM collection_media WHERE collectionId=?',id); c.photoIds.forEach((p,i)=>run('INSERT INTO collection_media VALUES(?,?,?)',id,p,i)); audit('Collection saved'); }); return json(res,{ok:true}); }
          if (method === 'DELETE') { run('DELETE FROM collections WHERE id=?',id); audit('Collection deleted; photographs kept'); return json(res,{ok:true}); }
        }
        if (pathname === '/api/admin/enquiries' && method === 'GET') {
          const offset = integer(Number(url.searchParams.get('offset') || 0),0,1000000), filter = url.searchParams.get('status') || 'all';
          choice(filter,['all','new','read','archived']); const where = filter === 'all' ? '' : 'WHERE status=?', args = filter === 'all' ? [] : [filter];
          return json(res,{items:all(`SELECT * FROM enquiries ${where} ORDER BY createdAt DESC LIMIT 30 OFFSET ?`,...args,offset),total:get(`SELECT COUNT(*) n FROM enquiries ${where}`,...args).n});
        }
        const matchEnquiry = pathname.match(/^\/api\/admin\/enquiries\/([a-zA-Z0-9-]+)$/);
        if (matchEnquiry) {
          const id = matchEnquiry[1]; if (!get('SELECT id FROM enquiries WHERE id=?',id)) fail('Enquiry not found.',404);
          if (method === 'PUT') { const data = await jsonBody(req); run('UPDATE enquiries SET status=? WHERE id=?',choice(data.status,['new','read','archived']),id); return json(res,{ok:true}); }
          if (method === 'DELETE') { run('DELETE FROM enquiries WHERE id=?',id); audit('Enquiry deleted'); return json(res,{ok:true}); }
        }
        fail('Admin endpoint not found.',404);
      }
      const mediaPath = pathname.match(/^\/media\/([a-zA-Z0-9-]+)$/);
      if (mediaPath && ['GET','HEAD'].includes(method)) {
        const m = media(mediaPath[1]); if (m.status !== 'published' && !session(req,false)) fail('Photo not found.',404);
        const relative = url.searchParams.get('size') === 'thumb' ? m.thumbnail : m.file;
        const filename = path.join(relative.startsWith('assets/') ? root : directory,relative);
        return await sendFile(req,res,filename,'no-store');
      }
      if (pathname.startsWith('/api/')) fail('Endpoint not found.',404);
      if (!['GET','HEAD'].includes(method)) fail('Method not allowed.',405);
      const files = new Set(['index.html','admin.html','style.css','refinement.css','app.js','cinematic.js','admin.css','admin.js','studio.css','editorial.css','favicon.svg','data/content.json']);
      const relative = pathname === '/' ? 'index.html' : pathname.slice(1);
      if (!files.has(relative) && !/^assets\/[a-zA-Z0-9_-]+\.(jpg|webp|png)$/.test(relative)) fail('Page not found.',404);
      return await sendFile(req,res,path.join(root,relative),relative.startsWith('assets/') ? 'public, max-age=86400' : 'no-cache');
    } catch (err) {
      if (res.headersSent) { res.destroy(); return; }
      if (!err.status) console.error('Request failed:', err.code || err.name, err.message);
      json(res,{error:err.status ? err.message : 'The server could not complete this request. Please try again.'},err.status || 500);
    }
  }
  async function sendFile(req,res,file,cache) {
    let info; try { info = await stat(file); } catch { fail('File not found.',404); }
    const types = { '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json; charset=utf-8' };
    res.writeHead(200,{'Content-Type':types[path.extname(file)] || 'application/octet-stream','Content-Length':info.size,'Cache-Control':cache});
    if (req.method === 'HEAD') return res.end(); await pipeline(createReadStream(file),res);
  }
  return { server, store, setupToken, origin, directory };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const app = await createApp();
  const port = Number(process.env.PORT || 4174), host = process.env.HOST || '127.0.0.1';
  app.server.listen(port,host,()=> {
    console.log(`${app.store.settings().name} website: ${app.origin()}\nStudio admin: ${app.origin()}/admin.html\nData directory: ${app.directory}`);
    if (!app.store.get('SELECT id FROM users')) console.log(`First-time setup code: ${app.setupToken}\nEnter this code on the admin page to create your owner account. Keep it private.`);
  });
  for (const signal of ['SIGINT','SIGTERM']) process.on(signal,()=>app.server.close(()=>process.exit(0)));
}
