import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

export const defaults = {
  name: 'Metechq', location: '', email: '', phone: '', whatsapp: '', instagram: '', owner: 'Metechq',
  introduction: 'Welcome to Metechq. We develop high-performance websites and portfolios for photographers, creative studios, ecommerce brands, and modern businesses. Our focus is simple: clean modern aesthetics, lightning-fast performance, and thoughtful digital experiences tailored to your audience.',
  heroTitle: 'Every frame\nbegins with\na story.',
  heroSubtitle: 'Website and portfolio for photographers and creative studios. Thoughtfully designed. Beautifully remembered.',
  heroPhotoId: '', aboutPhotoId: '', storyPhotoId: '',
  privacy: 'We use the details you submit only to respond to your enquiry and discuss your shoot. Contact the studio to request removal of your information.',
  faqs: [
    {question:'How do we enquire about a shoot?',answer:'Share your shoot type, preferred date and location using the enquiry form. Metechq can then discuss the brief, availability and next steps with you. An enquiry does not confirm a booking.'},
    {question:'Can the shoot be tailored to us?',answer:'Tell us about the moments, people and details that matter to you. Coverage, locations and the style of your session can be discussed before you confirm the brief.'},
    {question:'How do pricing and delivery work?',answer:'Request a quote for your specific shoot. Confirm the coverage, edited photograph selection, delivery format, timeline and payment terms with the studio before booking.'},
    {question:'Are the photographs on this demo the studio’s work?',answer:'Photographs marked Demo are generated examples used to present the website design. They will be replaced with Metechq’s selected portfolio before the public launch.'},
  ],
};

export function openStore(directory) {
  mkdirSync(path.join(directory, 'uploads'), { recursive: true });
  const db = new DatabaseSync(path.join(directory, 'studio.sqlite'));
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS categories (id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, position INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS media (
      id TEXT PRIMARY KEY, title TEXT NOT NULL, alt TEXT NOT NULL DEFAULT '', categoryId TEXT REFERENCES categories(id),
      status TEXT NOT NULL CHECK(status IN ('draft','published','deleted')), featured INTEGER NOT NULL DEFAULT 0,
      position INTEGER NOT NULL, focalX INTEGER NOT NULL DEFAULT 50, focalY INTEGER NOT NULL DEFAULT 50,
      file TEXT NOT NULL, thumbnail TEXT NOT NULL, width INTEGER NOT NULL, height INTEGER NOT NULL, bytes INTEGER NOT NULL,
      demo INTEGER NOT NULL DEFAULT 0, revision INTEGER NOT NULL DEFAULT 1, createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS collections (
      id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', categoryId TEXT REFERENCES categories(id),
      coverId TEXT REFERENCES media(id) ON DELETE SET NULL, status TEXT NOT NULL CHECK(status IN ('draft','published')),
      location TEXT NOT NULL DEFAULT '', position INTEGER NOT NULL, updatedAt TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS collection_media (
      collectionId TEXT REFERENCES collections(id) ON DELETE CASCADE,
      mediaId TEXT REFERENCES media(id) ON DELETE CASCADE, position INTEGER NOT NULL,
      PRIMARY KEY(collectionId,mediaId)
    );
    CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY CHECK(id=1), value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY CHECK(id=1), email TEXT NOT NULL, password TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, csrf TEXT NOT NULL, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS enquiries (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, contact TEXT NOT NULL, type TEXT NOT NULL, date TEXT NOT NULL,
      location TEXT NOT NULL, message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', createdAt TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS audit (id INTEGER PRIMARY KEY, action TEXT NOT NULL, createdAt TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS media_status ON media(status,position);
    CREATE INDEX IF NOT EXISTS enquiry_status ON enquiries(status,createdAt);
    PRAGMA user_version=1;`);
  const all = (sql, ...args) => db.prepare(sql).all(...args);
  const get = (sql, ...args) => db.prepare(sql).get(...args);
  const run = (sql, ...args) => db.prepare(sql).run(...args);
  const transaction = fn => { db.exec('BEGIN IMMEDIATE'); try { const result = fn(); db.exec('COMMIT'); return result; } catch (error) { db.exec('ROLLBACK'); throw error; } };
  if (!get('SELECT id FROM settings')) transaction(() => {
    run('INSERT INTO settings VALUES(1,?)', JSON.stringify(defaults));
    const names = ['Weddings', 'Pre-weddings', 'Portraits', 'Events', 'Products'];
    names.forEach((name, i) => run('INSERT INTO categories VALUES(?,?,?)', `category-${i}`, name, i));
    const seeds = [
      ['wedding.jpg', 'A quiet kind of forever', 0, 'Adult Indian wedding couple in a sunlit garden'],
      ['prewedding.jpg', 'The space between', 1, 'A couple sharing a quiet moment outdoors'],
      ['portrait.jpg', 'In her own light', 2, 'Portrait in soft natural light'],
      ['event.jpg', 'An evening together', 3, 'An atmospheric evening celebration'],
      ['product.jpg', 'Objects of intention', 4, 'Product still life in carefully arranged light'],
    ];
    const now = new Date().toISOString();
    seeds.forEach(([file, title, c, alt], i) => run(`INSERT INTO media
      (id,title,alt,categoryId,status,featured,position,file,thumbnail,width,height,bytes,demo,createdAt,updatedAt)
      VALUES(?,?,?,?, 'published',1,?,?,?, ?,?,0,1,?,?)`, `sample-${i}`, title, alt, `category-${c}`, i,
      `assets/${file}`, `assets/${file}`, i === 2 ? 1024 : 1536, i === 2 ? 1536 : 1024, now, now));
    seeds.slice(0, 3).forEach(([, title, c], i) => {
      run('INSERT INTO collections VALUES(?,?,?,?,?,?,?,?,?)', `collection-${i}`, title, 'An illustrative story using generated demonstration photography.', `category-${c}`, `sample-${i}`, 'published', '', i, now);
      run('INSERT INTO collection_media VALUES(?,?,0)', `collection-${i}`, `sample-${i}`);
    });
  });
  function settings() { return { ...defaults, ...JSON.parse(get('SELECT value FROM settings WHERE id=1').value) }; }
  function mediaDTO(m) {
    return { ...m, file: undefined, thumbnail: undefined, featured: !!m.featured, demo: !!m.demo,
      url: `/media/${m.id}?v=${m.revision}`, thumb: `/media/${m.id}?size=thumb&v=${m.revision}` };
  }
  function content(admin = false) {
    const photos = all(`SELECT media.*,categories.name category FROM media LEFT JOIN categories ON categories.id=media.categoryId
      ${admin ? '' : "WHERE media.status='published'"} ORDER BY position,createdAt`).map(mediaDTO);
    const visible = new Set(photos.filter(m => m.status === 'published').map(m => m.id));
    const collections = all(`SELECT collections.*,categories.name category FROM collections LEFT JOIN categories ON categories.id=collections.categoryId
      ${admin ? '' : "WHERE collections.status='published'"} ORDER BY position`).map(c => {
      const photoIds = all('SELECT mediaId FROM collection_media WHERE collectionId=? ORDER BY position', c.id).map(p => p.mediaId).filter(id => admin || visible.has(id));
      return { ...c, photoIds, coverId: photoIds.includes(c.coverId) ? c.coverId : photoIds[0] || null };
    }).filter(c => admin || c.photoIds.length);
    return { photos, collections, categories: all('SELECT * FROM categories ORDER BY position'), settings: settings() };
  }
  function audit(action) {
    run('INSERT INTO audit(action,createdAt) VALUES(?,?)', action, new Date().toISOString());
    run('DELETE FROM audit WHERE id NOT IN (SELECT id FROM audit ORDER BY id DESC LIMIT 300)');
  }
  return { db, all, get, run, transaction, settings, content, mediaDTO, audit, id: randomUUID };
}
