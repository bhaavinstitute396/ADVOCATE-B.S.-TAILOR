/**
 * Chambers of Advocate B.S. Tailor — Media & Press Coverage Catalog
 *
 * Central JSON manifest source: /assets/data/media-manifest.json
 * Static fallback records below mirror verified items in media-manifest.json
 * so gallery rendering remains instantaneous even offline or before fetch resolves.
 *
 * Administrators may edit titles, descriptions, categories, dates, source names,
 * and `published` flags directly inside /assets/data/media-manifest.json
 * (or connect a protected backend CMS endpoint returning the same JSON contract).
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

  var FALLBACK_ITEMS = [
    {
      id: 'media-photo-01',
      filePath: '/assets/media/attari-wagah-border-ceremony.jpg',
      thumbnailPath: '/assets/media/attari-wagah-border-ceremony.jpg',
      mediaType: 'photograph',
      category: 'photographs',
      title: 'Beating Retreat Ceremony at Attari–Wagah Border',
      description:
        'Evening photograph captured from the public spectator stands overlooking the Beating Retreat ceremony at the Attari–Wagah border crossing, showing ceremonial border guards approaching the iron gate before crowded amphitheatre seating against the sunset horizon.',
      altText:
        'Evening view from spectator stands overlooking the Beating Retreat ceremony at the Attari–Wagah border crossing',
      sourceName: 'Public Visit Photograph',
      publicationDate: null,
      sourceUrl: null,
      width: 1024,
      height: 768,
      featuredOnHome: false,
      published: true
    },
    {
      id: 'media-event-02',
      filePath: '/assets/media/advocate-bs-tailor-bsf-personnel.jpg',
      thumbnailPath: '/assets/media/advocate-bs-tailor-bsf-personnel.jpg',
      mediaType: 'photograph',
      category: 'events',
      title: 'Advocate B.S. Tailor with Border Security Force Personnel',
      description:
        'Advocate B.S. Tailor (Bhawani Shanker Tailor) photographed beside a uniformed Border Security Force (BSF) personnel member in camouflage attire near crowded concrete stadium galleries during a public border ceremony gathering.',
      altText:
        'Advocate B.S. Tailor photographed beside a uniformed Border Security Force personnel member near crowded stadium galleries',
      sourceName: 'Attari–Wagah Spectator Gallery Visit',
      publicationDate: null,
      sourceUrl: null,
      width: 1024,
      height: 768,
      featuredOnHome: true,
      published: true
    },
    {
      id: 'media-event-03',
      filePath: '/assets/media/advocate-bs-tailor-officer-handshake.jpg',
      thumbnailPath: '/assets/media/advocate-bs-tailor-officer-handshake.jpg',
      mediaType: 'photograph',
      category: 'events',
      title: 'Public Gathering Felicitation & Handshake with Uniformed Officer',
      description:
        'Advocate B.S. Tailor, wearing a white collared shirt with lapel microphone and cap, exchanging a cordial handshake with a garlanded uniformed officer beneath an outdoor tent canopy beside a presentation table holding golden trophies and seated guests.',
      altText:
        'Advocate B.S. Tailor shaking hands with a garlanded uniformed officer beneath a canopy tent beside presentation trophies',
      sourceName: 'Community Gathering Photograph',
      publicationDate: null,
      sourceUrl: null,
      width: 1024,
      height: 768,
      featuredOnHome: true,
      published: true
    },
    {
      id: 'media-photo-04',
      filePath: '/assets/media/advocate-bs-tailor-safa-greeting.jpg',
      thumbnailPath: '/assets/media/advocate-bs-tailor-safa-greeting.jpg',
      mediaType: 'photograph',
      category: 'photographs',
      title: 'Community Greeting Wearing Traditional Rajasthani Safa',
      description:
        'Advocate B.S. Tailor, dressed in a grey kurta with a tricolour pin and traditional patterned Rajasthani safa (turban), greeting a fellow participant wearing a tricolour rosette beneath saffron-and-white tent drapes during an outdoor civic celebration.',
      altText:
        'Advocate B.S. Tailor in grey kurta and patterned Rajasthani safa greeting a participant with a tricolour rosette',
      sourceName: 'Civic Gathering Photograph',
      publicationDate: null,
      sourceUrl: null,
      width: 1024,
      height: 1024,
      featuredOnHome: true,
      published: true
    },
    {
      id: 'media-event-05',
      filePath: '/assets/media/advocate-bs-tailor-garland-felicitation.jpg',
      thumbnailPath: '/assets/media/advocate-bs-tailor-garland-felicitation.jpg',
      mediaType: 'photograph',
      category: 'events',
      title: 'Marigold Garland Felicitation at Outdoor Community Programme',
      description:
        'Advocate B.S. Tailor receiving a traditional orange marigold garland felicitation during an outdoor community function framed by saffron-and-white tent drapes, with elders wearing traditional turbans seated nearby and civic participants observing in the background.',
      altText:
        'Advocate B.S. Tailor receiving an orange marigold garland during an outdoor civic gathering',
      sourceName: 'Civic Gathering Photograph',
      publicationDate: null,
      sourceUrl: null,
      width: 1024,
      height: 768,
      featuredOnHome: false,
      published: true
    }
  ];

  window.CHAMBERS_MEDIA_CATALOG = {
    endpoint: '/assets/data/media-manifest.json',
    categories: CATEGORIES,
    items: FALLBACK_ITEMS,
    helpers: {
      extractYouTubeId: extractYouTubeId,
      isSafeMediaUrl: isSafeMediaUrl
    }
  };
})();
