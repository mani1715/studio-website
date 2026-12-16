import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const defaults = {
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

const categories = [
  { id: 'category-0', name: 'Weddings', position: 0 },
  { id: 'category-1', name: 'Pre-weddings', position: 1 },
  { id: 'category-2', name: 'Portraits', position: 2 },
  { id: 'category-3', name: 'Events', position: 3 },
  { id: 'category-4', name: 'Products', position: 4 }
];

const seeds = [
  { file: 'wedding.jpg', title: 'A quiet kind of forever', cat: 0, alt: 'Adult Indian wedding couple in a sunlit garden', w: 1536, h: 1024 },
  { file: 'prewedding.jpg', title: 'The space between', cat: 1, alt: 'A couple sharing a quiet moment outdoors', w: 1536, h: 1024 },
  { file: 'portrait.jpg', title: 'In her own light', cat: 2, alt: 'Portrait in soft natural light', w: 1024, h: 1536 },
  { file: 'event.jpg', title: 'An evening together', cat: 3, alt: 'An atmospheric evening celebration', w: 1536, h: 1024 },
  { file: 'product.jpg', title: 'Objects of intention', cat: 4, alt: 'Product still life in carefully arranged light', w: 1536, h: 1024 }
];

const now = new Date().toISOString();

const photos = seeds.map((s, i) => ({
  id: `sample-${i}`,
  title: s.title,
  alt: s.alt,
  categoryId: `category-${s.cat}`,
  category: categories[s.cat].name,
  status: 'published',
  featured: true,
  position: i,
  focalX: 50,
  focalY: 50,
  url: `assets/${s.file}`,
  thumb: `assets/${s.file}`,
  width: s.w,
  height: s.h,
  bytes: 0,
  demo: true,
  revision: 1,
  createdAt: now,
  updatedAt: now
}));

const collections = seeds.slice(0, 3).map((s, i) => ({
  id: `collection-${i}`,
  title: s.title,
  description: 'An illustrative story using generated demonstration photography.',
  categoryId: `category-${s.cat}`,
  category: categories[s.cat].name,
  coverId: `sample-${i}`,
  status: 'published',
  location: '',
  position: i,
  updatedAt: now,
  photoIds: [`sample-${i}`]
}));

const content = {
  photos,
  collections,
  categories,
  settings: {
    ...defaults,
    heroPhotoId: 'sample-0'
  }
};

await mkdir(path.join(root, 'data'), { recursive: true });
await writeFile(path.join(root, 'data', 'content.json'), JSON.stringify(content, null, 2));
console.log('Generated data/content.json for Metechq Vercel deployment.');
