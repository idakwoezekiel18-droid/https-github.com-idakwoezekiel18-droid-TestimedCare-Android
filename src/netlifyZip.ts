const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

interface ZipEntry {
  name: string;
  data: Uint8Array;
}

function buildZipBlob(entries: ZipEntry[]): Blob {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const data = entry.data;
    const crc = crc32(data);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8 filename
    lv.setUint16(8, 0, true); // store (uncompressed)
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, data);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + data.length;
  }

  let centralSize = 0;
  for (const part of centralParts) {
    centralSize += part.length;
  }

  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const blobParts: BlobPart[] = [
    ...localParts.map((u) => new Uint8Array(u)),
    ...centralParts.map((u) => new Uint8Array(u)),
    new Uint8Array(eocd),
  ];
  return new Blob(blobParts, { type: 'application/zip' });
}

const FALLBACK_MANIFEST = JSON.stringify(
  {
    id: '/',
    name: 'TestiCare Pro',
    short_name: 'TestiCare',
    description:
      'Hospital Management System with patient records, lab verification, prescriptions, debt ledger, and cloud backups.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#f8fafc',
    theme_color: '#0284c7',
    lang: 'en',
    icons: [
      { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  },
  null,
  2
);

const FALLBACK_SW = `const CACHE_NAME = 'testicare-pro-shell-v3';
const APP_SHELL = ['/'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((key) => key.startsWith('testicare-pro-shell-') && key !== CACHE_NAME)
        .map((key) => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || request.mode !== 'navigate') return;

  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response && response.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put('/', response.clone());
      }
      return response;
    } catch (error) {
      const cached = await caches.match('/');
      if (cached) return cached;
      throw error;
    }
  })());
});
`;

const README_TEXT = `TESTICARE PRO — NETLIFY PWA & ANDROID APK DEPLOY PACKAGE

1. Extract all files from this ZIP into a folder on your computer.
2. Open Netlify and select your site (e.g. poetic-platypus-80bb99).
3. Go to Deploys and drag-and-drop the extracted folder containing:
   - index.html
   - manifest.webmanifest
   - sw.js
   - pwa-192x192.png
   - pwa-512x512.png
   - pwa-maskable-512x512.png
   - apple-touch-icon.png
   - icon.svg
4. Wait for Netlify to finish publishing.
5. Install on Android:
   - Open your Netlify URL in Chrome on Android and tap Menu -> Install app, OR
   - Paste your Netlify URL into https://www.pwabuilder.com -> Package for Store -> Android to download your APK.
`;

async function fetchBytes(url: string): Promise<Uint8Array> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: ${res.status}`);
  }
  return new Uint8Array(await res.arrayBuffer());
}


export async function downloadNetlifyPwaZip(htmlPath: string): Promise<void> {
  const encoder = new TextEncoder();

  const [
    indexHtmlBytes,
    icon192,
    icon512,
    iconMaskable,
    appleIcon,
    svgIcon,
  ] = await Promise.all([
    fetchBytes(htmlPath),
    fetchBytes('/pwa-192x192.png'),
    fetchBytes('/pwa-512x512.png'),
    fetchBytes('/pwa-maskable-512x512.png'),
    fetchBytes('/apple-touch-icon.png'),
    fetchBytes('/icon.svg'),
  ]);

  const entries: ZipEntry[] = [
    { name: 'index.html', data: indexHtmlBytes },
    { name: 'manifest.webmanifest', data: encoder.encode(FALLBACK_MANIFEST) },
    { name: 'sw.js', data: encoder.encode(FALLBACK_SW) },
    { name: 'pwa-192x192.png', data: icon192 },
    { name: 'pwa-512x512.png', data: icon512 },
    { name: 'pwa-maskable-512x512.png', data: iconMaskable },
    { name: 'apple-touch-icon.png', data: appleIcon },
    { name: 'icon.svg', data: svgIcon },
    { name: 'README-DEPLOY.txt', data: encoder.encode(README_TEXT) },
  ];

  const blob = buildZipBlob(entries);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'TestiCare-Pro-Netlify-PWA.zip';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
