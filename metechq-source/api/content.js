import { readFileSync } from 'node:fs';
import path from 'node:path';

let cached = null;

export default function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!cached) {
    try {
      const filePath = path.join(process.cwd(), 'data', 'content.json');
      cached = JSON.parse(readFileSync(filePath, 'utf8'));
    } catch {
      // Fallback content in case data/content.json path differs
      cached = {
        photos: [],
        collections: [],
        categories: [],
        settings: { name: 'Metechq', owner: 'Metechq' }
      };
    }
  }

  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  if (req.method === 'HEAD') return res.status(200).end();
  return res.status(200).json(cached);
}
