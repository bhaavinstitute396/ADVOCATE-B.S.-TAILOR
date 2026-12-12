/**
 * Chambers of Advocate B.S. Tailor — Media & Press Gallery, Filters, Zoom Lightbox & Video Player
 * Reads structured records from /assets/data/media-manifest.json (with static fallback)
 * and constructs DOM safely via createElement + textContent.
 */
(function () {
  'use strict';

  var CATEGORY_LABELS = {
    all: 'All Media',
    newspaper: 'Newspaper Coverage',
    'news-channel': 'News Channel Features',
    'video-interviews': 'Video Interviews',
    photographs: 'Photographs',
    events: 'Events & Professional Moments'
  };

  function safeUrl(url) {
    var helpers = window.CHAMBERS_MEDIA_CATALOG && window.CHAMBERS_MEDIA_CATALOG.helpers;
    if (helpers && helpers.isSafeMediaUrl(url)) return url.trim();
    return '';
  }

  function extractYtId(url) {
    var helpers = window.CHAMBERS_MEDIA_CATALOG && window.CHAMBERS_MEDIA_CATALOG.helpers;
    return helpers ? helpers.extractYouTubeId(url) : null;
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (typeof text === 'string') node.textContent = text;
    return node;
  }

  function createIcon(name, className) {
    var span = el('span', 'material-symbols-outlined ' + (className || ''), name);
    span.setAttribute('aria-hidden', 'true');
    return span;
  }

  function formatDateDisplay(isoOrText) {
    if (!isoOrText || typeof isoOrText !== 'string') return '';
    var d = new Date(isoOrText);
    if (!Number.isNaN(d.getTime()) && /^\d{4}-\d{2}-\d{2}/.test(isoOrText.trim())) {
      return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    }
    return isoOrText.trim();
  }

  function normalizeItem(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var mediaType = raw.mediaType || 'photograph';
    var imageUrl = raw.thumbnailPath || raw.filePath || raw.imageUrl || '';
    var fullImageUrl = raw.filePath || raw.imageUrl || raw.thumbnailPath || '';
    var videoUrl = raw.mediaType === 'mp4' || raw.mediaType === 'youtube' ? raw.filePath || raw.videoUrl || '' : raw.videoUrl || '';
    return {
      id: raw.id || raw.title || '',
      mediaType: mediaType,
      category: raw.category || 'photographs',
      title: raw.title || '',
      description: raw.description || '',
      altText: raw.altText || raw.title || '',
      sourceName: raw.sourceName || raw.publicationOrChannel || '',
      publicationDate: raw.publicationDate || null,
      sourceUrl: raw.sourceUrl || null,
      imageUrl: mediaType === 'newspaper' || mediaType === 'photograph' ? fullImageUrl : imageUrl,
      thumbnailUrl: imageUrl,
      videoUrl: videoUrl,
      width: raw.width || 640,
      height: raw.height || 480,
      featuredOnHome: Boolean(raw.featuredOnHome),
      published: raw.published !== false
    };
  }

  function filterPublished(rawList) {
    if (!Array.isArray(rawList)) return [];
    var seen = new Set();
    var out = [];
    rawList.forEach(function (entry) {
      var item = normalizeItem(entry);
      if (!item || !item.published || !item.title) return;
      if (item.id && seen.has(item.id)) return;
      if (item.id) seen.add(item.id);
      out.push(item);
    });
    return out;
  }

  function getStaticItems() {
    var catalog = window.CHAMBERS_MEDIA_CATALOG;
    return catalog ? filterPublished(catalog.items) : [];
  }

  async function fetchManifestItems() {
    var catalog = window.CHAMBERS_MEDIA_CATALOG;
    if (!catalog || typeof catalog.endpoint !== 'string' || !catalog.endpoint.trim()) {
      return null;
    }
    try {
      var res = await fetch(catalog.endpoint, { cache: 'no-cache', headers: { Accept: 'application/json' } });
      if (!res.ok) return null;
      var payload = await res.json();
      if (payload && Array.isArray(payload.items)) {
        return filterPublished(payload.items);
      }
    } catch {
      return null;
    }
    return null;
  }

  /* -------------------------------------------------------------
   * Lightbox Controller (Newspaper Clippings & Photographs + Next/Prev + Zoom)
   * ----------------------------------------------------------- */
  function createLightboxController() {
    var modal = document.getElementById('media-lightbox-modal');
    if (!modal) return null;

    var imgEl = document.getElementById('media-lightbox-img');
    var catEl = document.getElementById('media-lightbox-category');
    var titleEl = document.getElementById('media-lightbox-title');
    var metaEl = document.getElementById('media-lightbox-meta');
    var descEl = document.getElementById('media-lightbox-desc');
    var sourceLinkEl = document.getElementById('media-lightbox-source');
    var zoomLabelEl = document.getElementById('media-lightbox-zoom-label');
    var zoomInBtn = document.getElementById('media-lightbox-zoom-in');
    var zoomOutBtn = document.getElementById('media-lightbox-zoom-out');
    var zoomResetBtn = document.getElementById('media-lightbox-zoom-reset');
    var prevBtn = document.getElementById('media-lightbox-prev');
    var nextBtn = document.getElementById('media-lightbox-next');
    var counterEl = document.getElementById('media-lightbox-counter');
    var closeBtn = document.getElementById('media-lightbox-close');

    var lastTrigger = null;
    var activeList = [];
    var currentIndex = 0;
    var scale = 1;

    function applyZoom(nextScale) {
      scale = Math.max(1, Math.min(2.5, Number(nextScale.toFixed(2))));
      if (imgEl) {
        imgEl.style.transform = 'scale(' + scale + ')';
        imgEl.style.cursor = scale > 1 ? 'zoom-out' : 'zoom-in';
      }
      if (zoomLabelEl) {
        zoomLabelEl.textContent = Math.round(scale * 100) + '%';
      }
    }

    function showAtIndex(idx) {
      if (!activeList.length) return;
      currentIndex = (idx + activeList.length) % activeList.length;
      var item = activeList[currentIndex];
      var imgSrc = safeUrl(item.imageUrl);
      if (imgEl && imgSrc) {
        imgEl.src = imgSrc;
        imgEl.alt = item.altText || item.title;
      }
      if (catEl) {
        var catText = CATEGORY_LABELS[item.category] || 'Media Coverage';
        catEl.textContent = item.sourceName ? catText + ' · ' + item.sourceName : catText;
      }
      if (titleEl) titleEl.textContent = item.title || '';

      var metaParts = [];
      if (item.sourceName) metaParts.push('Source: ' + item.sourceName);
      var formattedDate = formatDateDisplay(item.publicationDate);
      if (formattedDate) metaParts.push('Date: ' + formattedDate);
      if (metaEl) {
        metaEl.textContent = metaParts.join(' · ');
        metaEl.hidden = metaParts.length === 0;
      }
      if (descEl) {
        descEl.textContent = item.description || '';
        descEl.hidden = !item.description;
      }
      if (sourceLinkEl) {
        var extUrl = safeUrl(item.sourceUrl);
        if (extUrl && /^https?:\/\//i.test(extUrl)) {
          sourceLinkEl.href = extUrl;
          sourceLinkEl.hidden = false;
        } else {
          sourceLinkEl.removeAttribute('href');
          sourceLinkEl.hidden = true;
        }
      }

      var hasMulti = activeList.length > 1;
      if (prevBtn) prevBtn.hidden = !hasMulti;
      if (nextBtn) nextBtn.hidden = !hasMulti;
      if (counterEl) {
        counterEl.textContent = hasMulti ? (currentIndex + 1) + ' / ' + activeList.length : '';
        counterEl.hidden = !hasMulti;
      }
      applyZoom(1);
    }

    function open(item, trigger, itemList) {
      var list = Array.isArray(itemList) && itemList.length ? itemList : [item];
      var imgSrc = safeUrl(item.imageUrl);
      if (!imgSrc) return;
      lastTrigger = trigger || document.activeElement;
      activeList = list.filter(function (x) {
        return Boolean(safeUrl(x && x.imageUrl));
      });
      var foundIndex = activeList.findIndex(function (x) {
        return x.id === item.id;
      });
      currentIndex = foundIndex >= 0 ? foundIndex : 0;
      showAtIndex(currentIndex);
      modal.hidden = false;
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    }

    function close() {
      if (modal.hidden) return;
      modal.hidden = true;
      document.body.style.overflow = '';
      if (imgEl) imgEl.removeAttribute('src');
      applyZoom(1);
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
    }

    if (prevBtn) prevBtn.addEventListener('click', function () { showAtIndex(currentIndex - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { showAtIndex(currentIndex + 1); });
    if (zoomInBtn) zoomInBtn.addEventListener('click', function () { applyZoom(scale + 0.5); });
    if (zoomOutBtn) zoomOutBtn.addEventListener('click', function () { applyZoom(scale - 0.5); });
    if (zoomResetBtn) zoomResetBtn.addEventListener('click', function () { applyZoom(1); });
    if (imgEl) {
      imgEl.addEventListener('click', function () {
        applyZoom(scale > 1 ? 1 : 1.75);
      });
    }
    if (closeBtn) closeBtn.addEventListener('click', close);
    modal.addEventListener('click', function (e) {
      if (e.target === modal) close();
    });
    document.addEventListener('keydown', function (e) {
      if (modal.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft' && activeList.length > 1) showAtIndex(currentIndex - 1);
      else if (e.key === 'ArrowRight' && activeList.length > 1) showAtIndex(currentIndex + 1);
      else if (e.key === '+' || e.key === '=') applyZoom(scale + 0.5);
      else if (e.key === '-') applyZoom(scale - 0.5);
      else if (e.key === '0') applyZoom(1);
    });

    return { open: open, close: close };
  }

  /* -------------------------------------------------------------
   * Accessible Video Modal Controller (MP4, Verified YouTube & Next/Prev)
   * ----------------------------------------------------------- */
  function createVideoController() {
    var modal = document.getElementById('media-video-modal');
    if (!modal) return null;

    var stage = document.getElementById('media-video-stage');
    var catEl = document.getElementById('media-video-category');
    var titleEl = document.getElementById('media-video-title');
    var metaEl = document.getElementById('media-video-meta');
    var descEl = document.getElementById('media-video-desc');
    var sourceLinkEl = document.getElementById('media-video-source');
    var prevBtn = document.getElementById('media-video-prev');
    var nextBtn = document.getElementById('media-video-next');
    var counterEl = document.getElementById('media-video-counter');
    var closeBtn = document.getElementById('media-video-close');

    var lastTrigger = null;
    var activeList = [];
    var currentIndex = 0;

    function clearStage() {
      if (!stage) return;
      var activeVideo = stage.querySelector('video');
      if (activeVideo && typeof activeVideo.pause === 'function') {
        activeVideo.pause();
      }
      stage.replaceChildren();
    }

    function showAtIndex(idx) {
      if (!stage || !activeList.length) return;
      currentIndex = (idx + activeList.length) % activeList.length;
      var item = activeList[currentIndex];
      clearStage();

      var ytId = item.mediaType === 'youtube' ? extractYtId(item.videoUrl) : null;
      var mp4Src = item.mediaType === 'mp4' ? safeUrl(item.videoUrl) : '';

      if (ytId) {
        var iframe = document.createElement('iframe');
        iframe.src = 'https://www.youtube-nocookie.com/embed/' + ytId + '?rel=0&modestbranding=1&autoplay=0';
        iframe.title = item.title || 'Advocate B.S. Tailor Video Feature';
        iframe.className = 'w-full aspect-video bg-black border-0';
        iframe.setAttribute(
          'allow',
          'accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
        );
        iframe.allowFullscreen = true;
        stage.appendChild(iframe);
      } else if (mp4Src) {
        var video = document.createElement('video');
        video.src = mp4Src;
        video.controls = true;
        video.preload = 'metadata';
        video.playsInline = true;
        video.autoplay = false;
        video.muted = false;
        if (safeUrl(item.thumbnailUrl)) {
          video.poster = safeUrl(item.thumbnailUrl);
        }
        video.setAttribute('aria-label', item.title || 'Video player');
        video.className = 'w-full max-h-[68vh] bg-black';
        stage.appendChild(video);
      } else {
        stage.appendChild(
          el('p', 'p-8 text-center font-body text-body-md text-ivory/80', 'Video source is currently unavailable.')
        );
      }

      if (catEl) {
        var catText = CATEGORY_LABELS[item.category] || 'Video Feature';
        catEl.textContent = item.sourceName ? catText + ' · ' + item.sourceName : catText;
      }
      if (titleEl) titleEl.textContent = item.title || '';

      var metaParts = [];
      if (item.sourceName) metaParts.push('Source: ' + item.sourceName);
      var formattedDate = formatDateDisplay(item.publicationDate);
      if (formattedDate) metaParts.push('Date: ' + formattedDate);
      if (metaEl) {
        metaEl.textContent = metaParts.join(' · ');
        metaEl.hidden = metaParts.length === 0;
      }
      if (descEl) {
        descEl.textContent = item.description || '';
        descEl.hidden = !item.description;
      }
      if (sourceLinkEl) {
        var extUrl = safeUrl(item.sourceUrl || (ytId ? item.videoUrl : ''));
        if (extUrl && /^https?:\/\//i.test(extUrl)) {
          sourceLinkEl.href = extUrl;
          sourceLinkEl.hidden = false;
        } else {
          sourceLinkEl.removeAttribute('href');
          sourceLinkEl.hidden = true;
        }
      }

      var hasMulti = activeList.length > 1;
      if (prevBtn) prevBtn.hidden = !hasMulti;
      if (nextBtn) nextBtn.hidden = !hasMulti;
      if (counterEl) {
        counterEl.textContent = hasMulti ? (currentIndex + 1) + ' / ' + activeList.length : '';
        counterEl.hidden = !hasMulti;
      }
    }

    function open(item, trigger, itemList) {
      lastTrigger = trigger || document.activeElement;
      activeList = Array.isArray(itemList) && itemList.length ? itemList : [item];
      var foundIndex = activeList.findIndex(function (x) {
        return x.id === item.id;
      });
      currentIndex = foundIndex >= 0 ? foundIndex : 0;
      showAtIndex(currentIndex);
      modal.hidden = false;
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    }

    function close() {
      if (modal.hidden) return;
      modal.hidden = true;
      document.body.style.overflow = '';
      clearStage();
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
    }

    if (prevBtn) prevBtn.addEventListener('click', function () { showAtIndex(currentIndex - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { showAtIndex(currentIndex + 1); });
    if (closeBtn) closeBtn.addEventListener('click', close);
    modal.addEventListener('click', function (e) {
      if (e.target === modal) close();
    });
    document.addEventListener('keydown', function (e) {
      if (modal.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft' && activeList.length > 1) showAtIndex(currentIndex - 1);
      else if (e.key === 'ArrowRight' && activeList.length > 1) showAtIndex(currentIndex + 1);
    });

    return { open: open, close: close };
  }

  /* -------------------------------------------------------------
   * Card Builders
   * ----------------------------------------------------------- */
  function buildNewspaperCard(item, lightbox, peerImages) {
    var card = el(
      'article',
      'chamber-card bg-surface border border-outline-variant rounded-sm overflow-hidden flex flex-col justify-between h-full'
    );
    card.setAttribute('data-category', item.category);

    var top = el('div', 'flex flex-col');
    var imgSrc = safeUrl(item.imageUrl);
    if (imgSrc) {
      var thumbBtn = el(
        'button',
        'group relative block w-full overflow-hidden border-b border-outline-variant bg-deep-navy/5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary'
      );
      thumbBtn.type = 'button';
      thumbBtn.setAttribute('aria-label', 'View full newspaper clipping: ' + item.title);

      var img = document.createElement('img');
      img.src = imgSrc;
      img.alt = item.altText || item.title;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.width = item.width || 640;
      img.height = item.height || 420;
      img.className = 'card-media-img w-full aspect-[16/10] object-cover';
      thumbBtn.appendChild(img);

      var badge = el(
        'span',
        'absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-deep-navy/90 text-ivory font-mono text-[11px] border border-antique-gold/50',
        ''
      );
      badge.appendChild(createIcon('zoom_in', 'text-[14px] text-antique-gold'));
      badge.appendChild(document.createTextNode('View Clipping'));
      thumbBtn.appendChild(badge);

      thumbBtn.addEventListener('click', function () {
        if (lightbox) lightbox.open(item, thumbBtn, peerImages);
      });
      top.appendChild(thumbBtn);
    }

    var body = el('div', 'p-6 flex flex-col gap-2.5');
    var metaRow = el('div', 'flex flex-wrap items-center justify-between gap-2');
    metaRow.appendChild(
      el('span', 'font-mono text-label-sm text-antique-gold-text uppercase', item.sourceName || 'Newspaper Feature')
    );
    if (item.publicationDate) {
      metaRow.appendChild(
        el('span', 'font-mono text-label-sm text-on-surface-variant', formatDateDisplay(item.publicationDate))
      );
    }
    body.appendChild(metaRow);
    body.appendChild(el('h3', 'font-headline text-headline-sm text-on-surface', item.title));
    if (item.description) {
      body.appendChild(el('p', 'font-body text-body-md leading-[1.6] text-on-surface-variant', item.description));
    }
    top.appendChild(body);
    card.appendChild(top);

    var footer = el(
      'footer',
      'px-6 py-4 border-t border-outline-variant bg-surface-container flex flex-wrap items-center justify-between gap-3'
    );
    if (imgSrc) {
      var viewBtn = el(
        'button',
        'btn-link-chambers font-label text-label-lg text-primary hover:text-antique-gold-text inline-flex items-center gap-1.5',
        'View Full Image'
      );
      viewBtn.type = 'button';
      viewBtn.appendChild(createIcon('open_in_full', 'text-[15px]'));
      viewBtn.addEventListener('click', function () {
        if (lightbox) lightbox.open(item, viewBtn, peerImages);
      });
      footer.appendChild(viewBtn);
    }
    var extUrl = safeUrl(item.sourceUrl);
    if (extUrl && /^https?:\/\//i.test(extUrl)) {
      var srcA = el(
        'a',
        'btn-link-chambers font-label text-label-md text-on-surface-variant hover:text-primary inline-flex items-center gap-1',
        'View Full Article'
      );
      srcA.href = extUrl;
      srcA.target = '_blank';
      srcA.rel = 'noopener noreferrer';
      srcA.appendChild(createIcon('open_in_new', 'text-[14px]'));
      footer.appendChild(srcA);
    }
    card.appendChild(footer);
    return card;
  }

  function buildVideoCard(item, videoCtrl, peerVideos) {
    var card = el(
      'article',
      'chamber-card bg-surface border border-outline-variant rounded-sm overflow-hidden flex flex-col justify-between h-full'
    );
    card.setAttribute('data-category', item.category);

    var top = el('div', 'flex flex-col');
    var playTrigger = el(
      'button',
      'group relative block w-full aspect-video overflow-hidden border-b border-outline-variant bg-deep-navy text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary'
    );
    playTrigger.type = 'button';
    playTrigger.setAttribute('aria-label', 'Play video: ' + item.title);

    var ytId = item.mediaType === 'youtube' ? extractYtId(item.videoUrl) : null;
    var posterSrc = safeUrl(item.thumbnailUrl) || (ytId ? 'https://i.ytimg.com/vi/' + ytId + '/hqdefault.jpg' : '');
    if (posterSrc) {
      var img = document.createElement('img');
      img.src = posterSrc;
      img.alt = item.altText || item.title;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.width = item.width || 640;
      img.height = item.height || 360;
      img.className = 'card-media-img w-full h-full object-cover opacity-90 group-hover:opacity-100';
      playTrigger.appendChild(img);
    }

    var scrim = el('span', 'absolute inset-0 bg-deep-navy/40 flex items-center justify-center');
    var playCircle = el(
      'span',
      'w-14 h-14 rounded-full bg-antique-gold text-deep-navy border-2 border-ivory/80 flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:scale-105'
    );
    playCircle.appendChild(createIcon('play_arrow', 'text-[28px]'));
    scrim.appendChild(playCircle);
    playTrigger.appendChild(scrim);

    playTrigger.appendChild(
      el(
        'span',
        'absolute top-3 left-3 px-2.5 py-1 rounded-sm bg-deep-navy/90 border border-antique-gold/50 font-mono text-[11px] uppercase text-antique-gold',
        item.mediaType === 'mp4' ? 'MP4 Video' : 'YouTube Appearance'
      )
    );

    playTrigger.addEventListener('click', function () {
      if (videoCtrl) videoCtrl.open(item, playTrigger, peerVideos);
    });
    top.appendChild(playTrigger);

    var body = el('div', 'p-6 flex flex-col gap-2');
    var metaRow = el('div', 'flex flex-wrap items-center justify-between gap-2');
    metaRow.appendChild(
      el(
        'span',
        'font-mono text-label-sm text-antique-gold-text uppercase',
        item.sourceName || CATEGORY_LABELS[item.category] || 'Video Appearance'
      )
    );
    if (item.publicationDate) {
      metaRow.appendChild(
        el('span', 'font-mono text-label-sm text-on-surface-variant', formatDateDisplay(item.publicationDate))
      );
    }
    body.appendChild(metaRow);
    body.appendChild(el('h3', 'font-headline text-headline-sm text-on-surface', item.title));
    if (item.description) {
      body.appendChild(el('p', 'font-body text-body-md leading-[1.6] text-on-surface-variant', item.description));
    }
    top.appendChild(body);
    card.appendChild(top);

    var footer = el(
      'footer',
      'px-6 py-4 border-t border-outline-variant bg-surface-container flex items-center justify-between gap-3'
    );
    var watchBtn = el(
      'button',
      'btn-link-chambers font-label text-label-lg text-primary hover:text-antique-gold-text inline-flex items-center gap-1.5',
      'Watch Video'
    );
    watchBtn.type = 'button';
    watchBtn.appendChild(createIcon('play_circle', 'text-[16px]'));
    watchBtn.addEventListener('click', function () {
      if (videoCtrl) videoCtrl.open(item, watchBtn, peerVideos);
    });
    footer.appendChild(watchBtn);
    card.appendChild(footer);
    return card;
  }

  function buildPhotoCard(item, lightbox, peerImages) {
    var card = el(
      'figure',
      'chamber-card bg-surface border border-outline-variant rounded-sm overflow-hidden flex flex-col justify-between h-full'
    );
    card.setAttribute('data-category', item.category);

    var top = el('div', 'flex flex-col');
    var imgSrc = safeUrl(item.imageUrl);
    if (imgSrc) {
      var btn = el(
        'button',
        'group relative block w-full overflow-hidden border-b border-outline-variant bg-deep-navy/5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary'
      );
      btn.type = 'button';
      btn.setAttribute('aria-label', 'View photo: ' + item.title);

      var img = document.createElement('img');
      img.src = imgSrc;
      img.alt = item.altText || item.title;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.width = item.width || 640;
      img.height = item.height || 480;
      img.className = 'card-media-img card-media-photo w-full aspect-[4/3] object-cover';
      btn.appendChild(img);

      btn.addEventListener('click', function () {
        if (lightbox) lightbox.open(item, btn, peerImages);
      });
      top.appendChild(btn);
    }

    var caption = el('figcaption', 'p-6 flex flex-col gap-2');
    var metaRow = el('div', 'flex flex-wrap items-center justify-between gap-2');
    metaRow.appendChild(
      el(
        'span',
        'font-mono text-label-sm text-antique-gold-text uppercase',
        CATEGORY_LABELS[item.category] || 'Photograph'
      )
    );
    if (item.publicationDate) {
      metaRow.appendChild(
        el('span', 'font-mono text-label-sm text-on-surface-variant', formatDateDisplay(item.publicationDate))
      );
    }
    caption.appendChild(metaRow);
    caption.appendChild(el('h3', 'font-headline text-headline-sm text-on-surface', item.title));
    if (item.description) {
      caption.appendChild(el('p', 'font-body text-body-md leading-[1.6] text-on-surface-variant', item.description));
    }
    top.appendChild(caption);
    card.appendChild(top);

    var footer = el(
      'footer',
      'px-6 py-4 border-t border-outline-variant bg-surface-container flex items-center justify-between gap-3'
    );
    if (item.sourceName) {
      footer.appendChild(el('span', 'font-mono text-label-sm text-on-surface-variant', item.sourceName));
    }
    if (imgSrc) {
      var viewBtn = el(
        'button',
        'btn-link-chambers font-label text-label-lg text-primary hover:text-antique-gold-text inline-flex items-center gap-1.5 whitespace-nowrap',
        'View Photo'
      );
      viewBtn.type = 'button';
      viewBtn.appendChild(createIcon('open_in_full', 'text-[15px]'));
      viewBtn.addEventListener('click', function () {
        if (lightbox) lightbox.open(item, viewBtn, peerImages);
      });
      footer.appendChild(viewBtn);
    }
    card.appendChild(footer);
    return card;
  }

  function buildCardForItem(item, lightbox, videoCtrl, peerImages, peerVideos) {
    if (item.mediaType === 'mp4' || item.mediaType === 'youtube') {
      return buildVideoCard(item, videoCtrl, peerVideos);
    }
    if (item.mediaType === 'newspaper' || item.category === 'newspaper') {
      return buildNewspaperCard(item, lightbox, peerImages);
    }
    return buildPhotoCard(item, lightbox, peerImages);
  }

  /* -------------------------------------------------------------
   * Dedicated /media Page Initialization
   * ----------------------------------------------------------- */
  function initMediaPage(initialItems, lightbox, videoCtrl) {
    var root = document.getElementById('media-gallery-root');
    if (!root) return null;

    var emptyNotice = document.getElementById('media-empty-notice');
    var emptyHeading = emptyNotice ? emptyNotice.querySelector('h2') : null;
    var emptyBody = emptyNotice ? emptyNotice.querySelector('p') : null;
    var sectionsWrap = document.getElementById('media-sections-wrap');
    var newspaperSection = document.getElementById('newspaper-coverage');
    var newspaperGrid = document.getElementById('newspaper-grid');
    var videoSection = document.getElementById('video-coverage');
    var videoGrid = document.getElementById('video-grid');
    var photoSection = document.getElementById('photography-gallery');
    var photoGrid = document.getElementById('photography-grid');
    var statusRegion = document.getElementById('media-filter-status');
    var filterTabs = document.querySelectorAll('.media-filter-tab');
    var currentFilter = 'all';
    var items = initialItems.slice();

    function render(category) {
      currentFilter = category || 'all';
      var filtered = items.filter(function (item) {
        return currentFilter === 'all' || item.category === currentFilter;
      });

      filterTabs.forEach(function (btn) {
        var catId = btn.getAttribute('data-media-filter');
        var active = catId === currentFilter;
        var count = items.filter(function (x) {
          return catId === 'all' || x.category === catId;
        }).length;
        btn.textContent = (CATEGORY_LABELS[catId] || catId) + ' (' + count + ')';
        btn.setAttribute('aria-pressed', String(active));
        btn.classList.toggle('bg-primary', active);
        btn.classList.toggle('text-on-primary', active);
        btn.classList.toggle('border-primary', active);
        btn.classList.toggle('bg-surface', !active);
        btn.classList.toggle('text-on-surface', !active);
        btn.classList.toggle('border-outline-variant', !active);
      });

      if (statusRegion) {
        statusRegion.textContent =
          filtered.length === 0
            ? 'Showing ' + (CATEGORY_LABELS[currentFilter] || 'Media') + ': No verified media items have been added to this category yet.'
            : 'Showing ' + filtered.length + ' verified media item(s) under ' + (CATEGORY_LABELS[currentFilter] || 'All Media') + '.';
      }

      if (filtered.length === 0) {
        if (newspaperGrid) newspaperGrid.replaceChildren();
        if (videoGrid) videoGrid.replaceChildren();
        if (photoGrid) photoGrid.replaceChildren();
        if (emptyNotice) {
          if (emptyHeading) {
            emptyHeading.textContent =
              currentFilter === 'all'
                ? 'Media coverage will be added here.'
                : 'No verified items added under ' + (CATEGORY_LABELS[currentFilter] || 'this category') + ' yet.';
          }
          if (emptyBody) {
            emptyBody.textContent =
              currentFilter === 'all'
                ? 'This archive publishes only verified newspaper cuttings, news channel appearances, recorded interviews, and authentic photographs supplied directly by Advocate B.S. Tailor.'
                : 'Only verified media items are published here. Authentic ' +
                  (CATEGORY_LABELS[currentFilter] || 'media').toLowerCase() +
                  ' will appear in this section once supplied and confirmed.';
          }
          emptyNotice.hidden = false;
        }
        if (sectionsWrap) sectionsWrap.hidden = true;
        return;
      }

      if (emptyNotice) emptyNotice.hidden = true;
      if (sectionsWrap) sectionsWrap.hidden = false;

      if (newspaperGrid) newspaperGrid.replaceChildren();
      if (videoGrid) videoGrid.replaceChildren();
      if (photoGrid) photoGrid.replaceChildren();

      var imageItems = filtered.filter(function (x) {
        return x.mediaType !== 'mp4' && x.mediaType !== 'youtube';
      });
      var videoItems = filtered.filter(function (x) {
        return x.mediaType === 'mp4' || x.mediaType === 'youtube';
      });

      var newspaperCount = 0;
      var videoCount = 0;
      var photoCount = 0;

      filtered.forEach(function (item) {
        if (item.mediaType === 'mp4' || item.mediaType === 'youtube') {
          if (videoGrid) {
            videoGrid.appendChild(buildVideoCard(item, videoCtrl, videoItems));
            videoCount++;
          }
        } else if (item.mediaType === 'newspaper' || item.category === 'newspaper') {
          if (newspaperGrid) {
            newspaperGrid.appendChild(buildNewspaperCard(item, lightbox, imageItems));
            newspaperCount++;
          }
        } else if (photoGrid) {
          photoGrid.appendChild(buildPhotoCard(item, lightbox, imageItems));
          photoCount++;
        }
      });

      if (newspaperSection) newspaperSection.hidden = newspaperCount === 0;
      if (videoSection) videoSection.hidden = videoCount === 0;
      if (photoSection) photoSection.hidden = photoCount === 0;
    }

    filterTabs.forEach(function (btn) {
      btn.addEventListener('click', function () {
        render(btn.getAttribute('data-media-filter') || 'all');
      });
    });

    try {
      var params = new URLSearchParams(window.location.search);
      var requested = params.get('category');
      if (requested && CATEGORY_LABELS[requested]) {
        currentFilter = requested;
      }
    } catch {}

    render(currentFilter);

    window.CHAMBERS_MEDIA_REFRESH = function (overrideItems) {
      if (Array.isArray(overrideItems)) {
        items = filterPublished(overrideItems);
      }
      render(currentFilter);
    };

    return function updateItems(nextItems) {
      items = nextItems.slice();
      render(currentFilter);
    };
  }

  /* -------------------------------------------------------------
   * Homepage "IN THE MEDIA" Preview Section
   * ----------------------------------------------------------- */
  function initHomeMediaPreview(initialItems, lightbox, videoCtrl) {
    var container = document.getElementById('home-media-grid');
    if (!container) return null;

    function renderHome(sourceItems) {
      container.replaceChildren();
      var published = filterPublished(sourceItems);
      if (!published.length) {
        var emptyBox = el('div', 'md:col-span-3 py-6 text-center flex flex-col items-center gap-3');
        emptyBox.appendChild(createIcon('newspaper', 'text-[24px] text-antique-gold-text'));
        emptyBox.appendChild(el('h3', 'font-headline text-headline-sm text-on-surface', 'Media coverage will be added here.'));
        emptyBox.appendChild(
          el(
            'p',
            'font-body text-body-md text-on-surface-variant max-w-xl',
            'Verified newspaper cuttings, news channel appearances, recorded interviews, and authentic photographs featuring Advocate B.S. Tailor will be published in the Media & Press archive.'
          )
        );
        container.appendChild(emptyBox);
        return;
      }

      var featured = published.filter(function (i) {
        return i.featuredOnHome;
      });
      var preview = (featured.length ? featured : published).slice(0, 3);
      var previewImages = preview.filter(function (x) {
        return x.mediaType !== 'mp4' && x.mediaType !== 'youtube';
      });
      var previewVideos = preview.filter(function (x) {
        return x.mediaType === 'mp4' || x.mediaType === 'youtube';
      });

      preview.forEach(function (item) {
        container.appendChild(buildCardForItem(item, lightbox, videoCtrl, previewImages, previewVideos));
      });
    }

    renderHome(initialItems);
    window.CHAMBERS_HOME_MEDIA_REFRESH = function (overrideItems) {
      renderHome(Array.isArray(overrideItems) ? overrideItems : []);
    };

    return renderHome;
  }

  document.addEventListener('DOMContentLoaded', async function () {
    var lightbox = createLightboxController();
    var videoCtrl = createVideoController();
    var initialItems = getStaticItems();
    var updateMediaPage = initMediaPage(initialItems, lightbox, videoCtrl);
    var updateHomePage = initHomeMediaPreview(initialItems, lightbox, videoCtrl);

    // Sync asynchronously from central /assets/data/media-manifest.json so manifest edits reflect live
    var manifestItems = await fetchManifestItems();
    if (manifestItems) {
      if (updateMediaPage) updateMediaPage(manifestItems);
      if (updateHomePage) updateHomePage(manifestItems);
    }
  });
})();
