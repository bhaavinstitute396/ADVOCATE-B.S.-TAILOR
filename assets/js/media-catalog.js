/**
 * Chambers of Advocate B.S. Tailor — Media & Press Coverage Catalog
 *
 * INTEGRITY NOTICE:
 *   Keep `items` empty (`[]`) or populated strictly with authentic, verified
 *   photographs, newspaper clippings, and video appearances.
 *   Never add fabricated headlines, dates, publications, or stock images.
 *
 * PRODUCTION ADMIN / UPLOAD ARCHITECTURE SPECIFICATION (NOT PUBLICLY EXPOSED):
 *   Because this Vercel site is currently static HTML without a connected database,
 *   file-storage bucket, or authentication provider, uploads are intentionally NOT
 *   exposed on the frontend. Once configured in production, connect `fetchUrl` to
 *   a protected backend API using:
 *     1. Admin Auth: HTTP-only signed session cookie (Auth.js / Clerk / Vercel OIDC
 *        or server-verified TOTP + bcrypt credential hash in env vars).
 *     2. Object Storage: Pre-signed direct upload URLs to Vercel Blob / Cloudflare R2 / S3
 *        with strict server-side MIME & magic-byte checks:
 *        - Images (`photograph`, `newspaper`): image/jpeg, image/png, image/webp (<= 5 MB)
 *        - Videos (`mp4`): video/mp4 H.264/AAC (<= 100 MB), streamed with Range support
 *        - External Video (`youtube`): server-validated youtube.com / youtu.be video ID
 *     3. Database Metadata Schema (`media_items` table in Postgres / Supabase):
 *        id, title, category ('newspaper'|'news-channel'|'video-interviews'|'photographs'|'events'),
 *        media_type ('newspaper'|'photograph'|'mp4'|'youtube'), publication_or_channel,
 *        publication_date, description, asset_url, thumbnail_url, source_url,
 *        featured_on_home (boolean), published (boolean), created_at, updated_at.
 */
(function () {
  'use strict';

  var CATEGORIES = [
    { id: 'all', label: 'All Media' },
    { id: 'newspaper', label: 'Newspaper Coverage' },
    { id: 'news-channel', label: 'News Channel Features' },
    { id: 'video-interviews', label: 'Video Interviews' },
    { id: 'photographs', label: 'Photographs' },
    { id: 'events', label: 'Events & Professional Moments' }
  ];

  function extractYouTubeId(rawUrl) {
    if (typeof rawUrl !== 'string') return null;
    var trimmed = rawUrl.trim();
    if (!trimmed) return null;
    try {
      var parsed = new URL(trimmed);
      var host = parsed.hostname.toLowerCase();
      var candidate = null;
      if (host === 'youtu.be') {
        candidate = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      } else if (
        host === 'www.youtube.com' ||
        host === 'youtube.com' ||
        host === 'm.youtube.com' ||
        host === 'www.youtube-nocookie.com' ||
        host === 'youtube-nocookie.com'
      ) {
        if (parsed.pathname === '/watch') {
          candidate = parsed.searchParams.get('v');
        } else {
          var match = parsed.pathname.match(/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})/);
          if (match) candidate = match[1];
        }
      }
      if (candidate && /^[A-Za-z0-9_-]{11}$/.test(candidate)) {
        return candidate;
      }
    } catch {
      return null;
    }
    return null;
  }

  function isSafeMediaUrl(rawUrl) {
    if (typeof rawUrl !== 'string') return false;
    var trimmed = rawUrl.trim();
    if (!trimmed) return false;
    if (trimmed.startsWith('/assets/')) return true;
    if (trimmed.startsWith('blob:')) return true;
    try {
      var u = new URL(trimmed, 'https://bs-tailor-advocate.vercel.app');
      return u.protocol === 'https:' || u.protocol === 'http:';
    } catch {
      return false;
    }
  }

  window.CHAMBERS_MEDIA_CATALOG = {
    endpoint: null, // Optional: '/api/media' when a persistent backend is connected
    categories: CATEGORIES,
    /**
     * Populated only when authentic, verified media files are supplied by Advocate B.S. Tailor.
     * Expected item keys:
     *   id, title, category, mediaType ('newspaper'|'photograph'|'mp4'|'youtube'),
     *   publicationOrChannel, publicationDate, description, imageUrl, altText,
     *   videoUrl, sourceUrl, featuredOnHome, published
     */
    items: [],
    helpers: {
      extractYouTubeId: extractYouTubeId,
      isSafeMediaUrl: isSafeMediaUrl
    }
  };
})();
