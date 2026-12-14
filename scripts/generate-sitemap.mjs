import { mkdir, writeFile } from 'node:fs/promises';

const siteUrl = (process.env.VITE_SITE_URL || 'https://example.invalid').replace(/\/+$/, '');
const pages = ['', '/login', '/registro', '/consulta-solicitud', '/recuperar-password', '/consulta-recuperacion', '/aviso-legal', '/privacidad', '/cookies'];
const urls = pages.map((page) => `  <url><loc>${siteUrl}${page}</loc></url>`).join('\n');
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
await mkdir('dist', { recursive: true });
await writeFile('dist/sitemap.xml', xml, 'utf8');
