/**
 * Local production-style HTTP server & Chambers Enquiry API
 * Zero external dependencies — Node.js built-in modules only.
 *
 * Production domain configuration:
 *   Set SITE_ORIGIN (e.g. SITE_ORIGIN=https://example.in) before production use.
 *   When unset or pointing to localhost/127.0.0.1, production canonicals/sitemaps
 *   remain marked pending and X-Robots-Tag: noindex, nofollow is enforced.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT || 3000);
const RAW_SITE_ORIGIN = (process.env.SITE_ORIGIN || '').trim().replace(/\/+$/, '');
const IS_PRODUCTION_ORIGIN =
  /^https?:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(RAW_SITE_ORIGIN) &&
  !/\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(RAW_SITE_ORIGIN);
const SITE_ORIGIN = IS_PRODUCTION_ORIGIN ? RAW_SITE_ORIGIN : '';

const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, 'data');
const ENQUIRY_LOG = path.join(DATA_DIR, 'enquiries.jsonl');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon',
};

function getSecurityHeaders() {
  const headers = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
  };
  if (!IS_PRODUCTION_ORIGIN) {
    headers['X-Robots-Tag'] = 'noindex, nofollow';
  }
  return headers;
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...getSecurityHeaders(),
  });
  res.end(body);
}

function validateEnquiry(data) {
  const errors = {};
  const fullName = typeof data.fullName === 'string' ? data.fullName.trim() : '';
  const telephone = typeof data.telephone === 'string' ? data.telephone.trim() : '';
  const email = typeof data.email === 'string' ? data.email.trim() : '';
  const subject = typeof data.subject === 'string' ? data.subject.trim() : 'General Chambers Enquiry';
  const message = typeof data.message === 'string' ? data.message.trim() : '';
  const disclaimerAck = Boolean(data.disclaimerAck);

  if (fullName.length < 2 || fullName.length > 120) {
    errors.fullName = 'Full name must be between 2 and 120 characters.';
  }

  const digits = telephone.replace(/\D/g, '');
  if (!telephone || digits.length < 10 || digits.length > 15 || !/^[+\d\s()-]+$/.test(telephone)) {
    errors.telephone = 'Please provide a valid 10-to-15 digit telephone number.';
  }

  if (email && (email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))) {
    errors.email = 'Please provide a valid email address or leave blank.';
  }

  if (message.length < 15 || message.length > 2000) {
    errors.message = 'Brief summary must be between 15 and 2000 characters.';
  }

  if (!disclaimerAck) {
    errors.disclaimerAck = 'Acknowledgement of informational disclaimer is required.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: { fullName, telephone, email, subject: subject.slice(0, 100), message },
  };
}

function handleEnquiryPost(req, res) {
  const MAX_BYTES = 16 * 1024;
  let totalBytes = 0;
  const chunks = [];

  req.on('data', (chunk) => {
    totalBytes += chunk.length;
    if (totalBytes > MAX_BYTES) {
      sendJson(res, 413, { ok: false, error: 'Payload too large.' });
      req.destroy();
      return;
    }
    chunks.push(chunk);
  });

  req.on('end', () => {
    if (res.writableEnded) return;
    let parsed;
    try {
      parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
      sendJson(res, 400, { ok: false, error: 'Invalid JSON request body.' });
      return;
    }

    const result = validateEnquiry(parsed || {});
    if (!result.valid) {
      sendJson(res, 422, { ok: false, error: 'Validation failed.', errors: result.errors });
      return;
    }

    const referenceId = 'BST-' + crypto.randomBytes(3).toString('hex').toUpperCase();
    const record = {
      referenceId,
      receivedAt: new Date().toISOString(),
      ...result.sanitized,
    };

    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.appendFileSync(ENQUIRY_LOG, JSON.stringify(record) + '\n', 'utf8');
    } catch {
      sendJson(res, 500, { ok: false, error: 'Unable to record enquiry locally.' });
      return;
    }

    sendJson(res, 201, {
      ok: true,
      referenceId,
      receivedAt: record.receivedAt,
      storageScope: 'local-file-only',
      emailDeliveryConfigured: false,
      deliveryNote:
        'Saved to local file storage (data/enquiries.jsonl) on this local server only. No production database or external email service is configured.',
    });
  });
}

function transformWithOrigin(content, ext) {
  if (!IS_PRODUCTION_ORIGIN) return content;
  let out = content.replace(/\{\{SITE_ORIGIN\}\}/g, SITE_ORIGIN);
  if (ext === '.html') {
    out = out.replace(/<!--\s*PENDING_PRODUCTION_DOMAIN:\s*([\s\S]*?)\s*-->/g, '$1');
  } else if (ext === '.txt') {
    out = out.replace(/#\s*PENDING_PRODUCTION_DOMAIN:\s*(Sitemap:\s*.*)/g, '$1');
  }
  return out;
}

function serveStaticFile(reqPath, res) {
  let cleanPath = decodeURIComponent(reqPath.split('?')[0]);
  if (cleanPath === '/index.html') {
    res.writeHead(301, { Location: '/', ...getSecurityHeaders() });
    res.end();
    return;
  }
  if (cleanPath.length > 1 && cleanPath.endsWith('/')) {
    const trimmed = cleanPath.replace(/\/+$/, '') || '/';
    res.writeHead(301, { Location: trimmed, ...getSecurityHeaders() });
    res.end();
    return;
  }
  if (cleanPath.endsWith('.html') && cleanPath !== '/404.html') {
    const cleanTarget = cleanPath.slice(0, -5) || '/';
    res.writeHead(301, { Location: cleanTarget, ...getSecurityHeaders() });
    res.end();
    return;
  }
  if (cleanPath === '/') cleanPath = '/index.html';
  else if (!path.extname(cleanPath) && fs.existsSync(path.join(ROOT_DIR, cleanPath.slice(1) + '.html'))) {
    cleanPath = cleanPath + '.html';
  }

  const resolvedPath = path.resolve(ROOT_DIR, '.' + cleanPath);
  if (!resolvedPath.startsWith(ROOT_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8', ...getSecurityHeaders() });
    res.end('Forbidden');
    return;
  }

  if (cleanPath.startsWith('/data/') || cleanPath === '/server.js') {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8', ...getSecurityHeaders() });
    res.end('Forbidden');
    return;
  }

  fs.stat(resolvedPath, (err, stats) => {
    if (err || !stats.isFile()) {
      const notFoundPath = path.join(ROOT_DIR, '404.html');
      fs.readFile(notFoundPath, 'utf8', (nfErr, nfData) => {
        if (nfErr) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...getSecurityHeaders() });
          res.end('404 Not Found');
          return;
        }
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', ...getSecurityHeaders() });
        res.end(transformWithOrigin(nfData, '.html'));
      });
      return;
    }

    const ext = path.extname(resolvedPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const cacheControl =
      ext === '.html' || ext === '.css' || ext === '.js' || ext === '.json'
        ? 'no-cache, must-revalidate'
        : 'public, max-age=86400';

    if (ext === '.html' || ext === '.xml' || ext === '.txt') {
      fs.readFile(resolvedPath, 'utf8', (readErr, data) => {
        if (readErr) {
          res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8', ...getSecurityHeaders() });
          res.end('Internal Server Error');
          return;
        }
        res.writeHead(200, {
          'Content-Type': contentType,
          'Cache-Control': cacheControl,
          ...getSecurityHeaders(),
        });
        res.end(transformWithOrigin(data, ext));
      });
      return;
    }

    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': cacheControl,
      ...getSecurityHeaders(),
    });
    fs.createReadStream(resolvedPath).pipe(res);
  });
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/api/enquiry') {
    if (req.method === 'POST') {
      handleEnquiryPost(req, res);
      return;
    }
    sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8', ...getSecurityHeaders() });
    res.end('Method Not Allowed');
    return;
  }

  serveStaticFile(req.url || '/', res);
});

server.listen(PORT, HOST, () => {
  const mode = IS_PRODUCTION_ORIGIN ? `SITE_ORIGIN=${SITE_ORIGIN}` : 'SITE_ORIGIN=PENDING (localhost noindex active)';
  console.log(`Advocate B.S. Tailor server running at http://${HOST}:${PORT} [${mode}]`);
});
