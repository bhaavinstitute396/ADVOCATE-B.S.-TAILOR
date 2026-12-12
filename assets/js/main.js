/**
 * Chambers of Advocate B.S. Tailor — Shared Interactive & Animation Behaviours
 * Pure vanilla JS, zero external runtime dependencies.
 */
(function () {
  'use strict';

  const prefersReducedMotion = () =>
    Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* 1. Sticky Header Scroll State */
  function initStickyHeader() {
    const header = document.querySelector('header.site-header');
    if (!header) return;

    let ticking = false;
    function syncHeader() {
      header.classList.toggle('is-scrolled', window.scrollY > 12);
      ticking = false;
    }

    syncHeader();
    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          window.requestAnimationFrame(syncHeader);
          ticking = true;
        }
      },
      { passive: true }
    );
  }

  /* 2. Smooth Accessible Mobile Navigation Drawer */
  function initMobileMenu() {
    const menuBtn = document.getElementById('mobile-menu-btn');
    const drawer = document.getElementById('mobile-nav-drawer');
    if (!menuBtn || !drawer) return;

    const headerEl = menuBtn.closest('header');
    const icon = menuBtn.querySelector('.material-symbols-outlined');

    function setOpen(isOpen) {
      drawer.setAttribute('data-open', String(isOpen));
      drawer.inert = !isOpen;
      drawer.setAttribute('aria-hidden', String(!isOpen));
      if (headerEl) {
        headerEl.classList.toggle('menu-open', isOpen);
      }
      menuBtn.setAttribute('aria-expanded', String(isOpen));
      menuBtn.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
      if (icon) {
        icon.textContent = isOpen ? 'close' : 'menu';
      }
    }

    // Initialize closed state safely
    setOpen(false);

    menuBtn.addEventListener('click', () => {
      const currentlyOpen = drawer.getAttribute('data-open') === 'true';
      setOpen(!currentlyOpen);
    });

    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setOpen(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && drawer.getAttribute('data-open') === 'true') {
        setOpen(false);
        menuBtn.focus();
      }
    });

    document.addEventListener('click', (event) => {
      if (drawer.getAttribute('data-open') !== 'true') return;
      const header = menuBtn.closest('header');
      if (header && !header.contains(event.target)) {
        setOpen(false);
      }
    });
  }

  /* 3. Controlled Staggered Scroll Reveal (Progressively Enhanced) */
  function initScrollReveal() {
    const nodes = document.querySelectorAll('[data-reveal]');
    if (!nodes.length) return;

    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      nodes.forEach((el) => el.setAttribute('data-revealed', 'true'));
      return;
    }

    // Apply controlled stagger delays within [data-reveal-group] containers
    document.querySelectorAll('[data-reveal-group]').forEach((group) => {
      const children = group.querySelectorAll('[data-reveal]');
      children.forEach((child, index) => {
        const delay = Math.min(index * 70, 280);
        child.style.setProperty('--reveal-delay', delay + 'ms');
      });
    });

    document.documentElement.classList.add('js-anim');

    const vh = window.innerHeight || document.documentElement.clientHeight;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-revealed', 'true');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.04, rootMargin: '0px 0px 80px 0px' }
    );

    nodes.forEach((el) => {
      const rect = el.getBoundingClientRect();
      // Reveal everything above or within the initial viewport to avoid jumps when scrolling back up
      if (rect.top < vh * 0.98) {
        el.setAttribute('data-revealed', 'true');
      } else {
        observer.observe(el);
      }
    });
  }

  /* 3b. Smooth In-Page Anchor Navigation with History & Header Offset Support */
  function initAnchorNavigation() {
    // Clear an unintentional leftover hash only when sitting cleanly at the very top on initial load
    if (window.location.hash) {
      window.requestAnimationFrame(() => {
        if (window.scrollY <= 40 && window.history && window.history.replaceState) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      });
    }

    document.addEventListener('click', (event) => {
      const anchor = event.target.closest('a[href^="#"]');
      if (!anchor || anchor.classList.contains('skip-link')) return;
      const hash = anchor.getAttribute('href');
      if (!hash || hash === '#') return;
      const target = document.getElementById(hash.slice(1));
      if (!target) return;

      event.preventDefault();
      target.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'start'
      });
      if (window.location.hash !== hash && window.history && window.history.pushState) {
        window.history.pushState(null, '', hash);
      }
    });

    window.addEventListener('popstate', () => {
      const behavior = prefersReducedMotion() ? 'auto' : 'smooth';
      if (!window.location.hash) {
        window.scrollTo({ top: 0, behavior });
        return;
      }
      const target = document.getElementById(window.location.hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior, block: 'start' });
      }
    });
  }

  /* 4. Subtle Count-Up for Verified Standing Number (10 Years) */
  function initVerifiedCounters() {
    const counters = document.querySelectorAll('[data-count-to]');
    if (!counters.length || prefersReducedMotion() || !('IntersectionObserver' in window)) {
      return;
    }

    function animateCounter(el) {
      const target = Number(el.getAttribute('data-count-to'));
      if (!Number.isFinite(target) || target <= 1) return;

      const start = performance.now();
      const duration = 680;
      function frame(now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const value = Math.max(1, Math.round(1 + (target - 1) * eased));
        el.textContent = String(value);
        if (progress < 1) {
          window.requestAnimationFrame(frame);
        } else {
          el.textContent = String(target);
        }
      }
      window.requestAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.5 }
    );

    counters.forEach((el) => observer.observe(el));
  }

  /* 5. Legal Insights Filter Tabs */
  function initInsightFilters() {
    const tabs = document.querySelectorAll('.insight-tab');
    const cards = document.querySelectorAll('.insight-card');
    if (!tabs.length || !cards.length) return;

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const filter = tab.getAttribute('data-filter') || 'all';

        tabs.forEach((t) => {
          const active = t === tab;
          t.setAttribute('aria-selected', String(active));
          t.classList.toggle('bg-primary', active);
          t.classList.toggle('text-on-primary', active);
          t.classList.toggle('border', !active);
          t.classList.toggle('border-outline-variant', !active);
          t.classList.toggle('bg-surface-container', !active);
          t.classList.toggle('text-on-surface', !active);
        });

        cards.forEach((card) => {
          const match = filter === 'all' || card.getAttribute('data-category') === filter;
          card.classList.toggle('hidden', !match);
        });
      });
    });
  }

  /* 6. Legal Insights Reader Modal with Structured Article Layout & Focus Trap */
  const INSIGHT_NOTES = {
    'writ-226': {
      category: 'Constitutional Law · Legal Article',
      title: 'Scope & Maintainability of Writ Petitions Under Article 226',
      meta: 'Informational Note · Constitution of India (Articles 226 & 227)',
      paragraphs: [
        'Article 226 of the Constitution of India empowers High Courts to issue writs including habeas corpus, mandamus, prohibition, quo warranto, and certiorari for the enforcement of Fundamental Rights as well as for any other legal purpose.',
        'While High Courts ordinarily refrain from exercising writ jurisdiction when an equally efficacious statutory alternative remedy exists, settled constitutional jurisprudence recognises key exceptions: breach of Fundamental Rights, violation of principles of natural justice, orders passed wholly without jurisdiction, or challenge to the vires of a statute.',
        'Maintainability requires clear pleadings supported by contemporaneous records, absence of disputed questions of fact requiring oral trial evidence, and timely approach to the Court without unexplained laches.'
      ],
      keyPoints: [
        'Extraordinary constitutional remedy exercisable by High Courts within territorial jurisdiction.',
        'Alternative statutory remedy rule is discretionary, not an absolute jurisdictional bar.',
        'Requires clear factual record without disputed questions needing trial evidence.'
      ]
    },
    'civil-limitation': {
      category: 'Civil Law · Legal Update',
      title: 'Limitation & Condonation Principles in Civil Appeals',
      meta: 'Informational Note · Limitation Act, 1963 (Sections 5 & 12)',
      paragraphs: [
        'Statutory limitation periods under the Limitation Act, 1963 serve the public policy of bringing finality to civil litigation. Filing a first appeal, second appeal, or revision beyond the prescribed period requires an accompanying application under Section 5 demonstrating "sufficient cause".',
        'Courts examine whether the delay was occasioned by bona fide reasons beyond the litigant’s control rather than negligence or inaction. Each day’s delay need not be accounted for with mathematical rigidity, yet a candid and substantiated explanation backed by dates and supporting records remains essential.',
        'Litigants contemplating civil appellate remedies should preserve certified copies of decrees and orders promptly so limitation computation under Section 12 is accurately established.'
      ],
      keyPoints: [
        'Section 5 condonation requires bona fide "sufficient cause" supported by chronology.',
        'Time spent obtaining certified copies is computed under Section 12 principles.',
        'Prompt preservation of decrees and order sheets prevents threshold procedural barriers.'
      ]
    },
    'criminal-bail': {
      category: 'Criminal Law · General Legal Awareness',
      title: 'Bail Jurisprudence & Safeguards Under Bharatiya Nagarik Suraksha Sanhita',
      meta: 'Informational Note · Criminal Procedure & Article 21 Safeguards',
      paragraphs: [
        'Personal liberty protected under Article 21 of the Constitution forms the foundation of Indian bail jurisprudence. Statutory provisions governing regular bail, anticipatory bail, and default bail balance the presumption of innocence against the fair administration of criminal justice.',
        'While considering bail applications, courts evaluate factors such as the nature and gravity of the accusation, supporting material collected during investigation, likelihood of tampering with evidence or influencing witnesses, flight risk, and the period of custody already undergone.',
        'Strict adherence to statutory notice requirements, reasoned judicial orders, and compliance with bail conditions remain central to criminal defence representation.'
      ],
      keyPoints: [
        'Distinguishes pre-arrest (anticipatory), regular, and statutory default bail stages.',
        'Courts weigh gravity of accusation, investigation material, and flight/tampering risk.',
        'Compliance with statutory notice and court-imposed bail conditions is mandatory.'
      ]
    },
    'article-227': {
      category: 'Constitutional Law · General Legal Awareness',
      title: 'Distinguishing Supervisory Jurisdiction Under Article 227 from Appellate Review',
      meta: 'Informational Note · Constitution of India (Article 227)',
      paragraphs: [
        'Article 227 vests High Courts with the power of superintendence over all courts and tribunals throughout the territory in relation to which they exercise jurisdiction. Unlike a regular appeal, supervisory jurisdiction is confined to ensuring that subordinate forums remain within the bounds of their authority.',
        'Mere errors of fact or law that do not result in manifest injustice or patent perversity do not warrant interference under Article 227. The High Court does not act as a court of appeal to re-appreciate evidence where two views are reasonably possible.',
        'Clear demarcation between statutory appellate remedies and supervisory petitions helps avoid procedural dismissal at the threshold.'
      ],
      keyPoints: [
        'Supervisory jurisdiction corrects jurisdictional excess or patent perversity.',
        'Does not substitute High Court appreciation of evidence for a subordinate tribunal.',
        'Distinct from statutory appeal or Article 226 original writ proceedings.'
      ]
    },
    'property-instruments': {
      category: 'Civil Law · Judgments & Legal Developments',
      title: 'Evidentiary Value of Registered Instruments in Title Suits',
      meta: 'Informational Note · Registration Act, 1908 & Transfer of Property Act, 1882',
      paragraphs: [
        'Under the Registration Act, 1908 and the Transfer of Property Act, 1882, transactions affecting immovable property above the statutory threshold require duly executed and registered instruments. Registration carries a rebuttable presumption regarding due execution.',
        'However, in civil suits seeking declaration of title or cancellation of instruments, courts examine the chain of title, readiness and willingness in specific performance claims, possession records, and whether statutory attestation requirements have been proved in accordance with evidentiary rules.',
        'Maintaining a complete chronological record of title deeds, mutation entries, and revenue extracts is vital before initiating or defending civil property proceedings.'
      ],
      keyPoints: [
        'Registered instruments carry a rebuttable presumption of valid execution.',
        'Title proceedings evaluate full chain of title, possession, and statutory attestation.',
        'Contemporaneous revenue and registration records are key evidentiary anchors.'
      ]
    }
  };

  function initInsightModal() {
    const triggers = document.querySelectorAll('[data-open-insight]');
    const modal = document.getElementById('insight-modal');
    if (!triggers.length || !modal) return;

    const categoryEl = document.getElementById('insight-modal-category');
    const titleEl = document.getElementById('insight-modal-title');
    const metaEl = document.getElementById('insight-modal-meta');
    const bodyEl = document.getElementById('insight-modal-body');
    const closeBtn = document.getElementById('insight-modal-close');
    const closeFooterBtn = document.getElementById('insight-modal-close-footer');
    let lastTrigger = null;

    function openModal(id, triggerEl) {
      const note = INSIGHT_NOTES[id];
      if (!note) return;
      lastTrigger = triggerEl || null;

      categoryEl.textContent = note.category;
      titleEl.textContent = note.title;
      metaEl.textContent = note.meta;

      bodyEl.innerHTML = '';
      const article = document.createElement('article');
      article.className = 'flex flex-col gap-4';

      note.paragraphs.forEach((text) => {
        const p = document.createElement('p');
        p.className = 'font-body text-body-md text-on-surface-variant text-pretty';
        p.textContent = text;
        article.appendChild(p);
      });

      if (Array.isArray(note.keyPoints) && note.keyPoints.length) {
        const box = document.createElement('section');
        box.className = 'bg-surface border border-outline-variant rounded-sm p-4 flex flex-col gap-2 mt-1';
        const heading = document.createElement('h4');
        heading.className = 'font-mono text-label-sm text-antique-gold-text uppercase';
        heading.textContent = 'Key Procedural Points';
        box.appendChild(heading);

        const ul = document.createElement('ul');
        ul.className = 'font-body text-body-sm text-on-surface-variant flex flex-col gap-1.5';
        note.keyPoints.forEach((pt) => {
          const li = document.createElement('li');
          li.className = 'flex items-start gap-2';
          const bullet = document.createElement('span');
          bullet.className = 'text-antique-gold-text';
          bullet.textContent = '•';
          const txt = document.createElement('span');
          txt.textContent = pt;
          li.appendChild(bullet);
          li.appendChild(txt);
          ul.appendChild(li);
        });
        box.appendChild(ul);
        article.appendChild(box);
      }

      bodyEl.appendChild(article);

      modal.hidden = false;
      document.body.classList.add('overflow-hidden');
      if (closeBtn) closeBtn.focus();
    }

    function closeModal() {
      modal.hidden = true;
      document.body.classList.remove('overflow-hidden');
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
    }

    triggers.forEach((btn) => {
      btn.addEventListener('click', (event) => {
        event.preventDefault();
        const id = btn.getAttribute('data-open-insight');
        openModal(id, btn);
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (closeFooterBtn) closeFooterBtn.addEventListener('click', closeModal);

    modal.addEventListener('click', (event) => {
      if (event.target === modal) {
        closeModal();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (modal.hidden) return;
      if (event.key === 'Escape') {
        closeModal();
        return;
      }
      if (event.key === 'Tab') {
        const focusable = modal.querySelectorAll('button, [href], [tabindex]:not([tabindex="-1"])');
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });
  }

  /* 7. Validated Chambers Enquiry Form with Local Server Backend Integration */
  function initEnquiryForms() {
    const forms = document.querySelectorAll('[data-enquiry-form]');
    if (!forms.length) return;

    forms.forEach((form) => {
      const nameInput = form.querySelector('[name="fullName"]');
      const phoneInput = form.querySelector('[name="telephone"]');
      const emailInput = form.querySelector('[name="email"]');
      const subjectInput = form.querySelector('[name="subject"]');
      const messageInput = form.querySelector('[name="message"]');
      const consentInput = form.querySelector('[name="disclaimerAck"]');
      const submitBtn = form.querySelector('button[type="submit"]');
      const statusBox = form.querySelector('[data-form-status]');
      const statusHeading = form.querySelector('[data-form-status-heading]');
      const statusDescription = form.querySelector('[data-form-status-desc]');
      const summaryText = form.querySelector('[data-form-summary-text]');
      const copyBtn = form.querySelector('[data-copy-summary]');
      const copyFeedback = form.querySelector('[data-copy-feedback]');
      const whatsappSendLink = form.querySelector('[data-whatsapp-summary]');

      function setFieldError(input, message) {
        if (!input) return true;
        const fieldWrapper = input.closest('[data-field-group]') || input.parentElement;
        const errorEl = fieldWrapper ? fieldWrapper.querySelector('[data-field-error]') : null;

        if (message) {
          input.setAttribute('aria-invalid', 'true');
          input.classList.add('border-error', 'focus:border-error', 'focus:ring-error');
          input.classList.remove('border-outline-variant', 'focus:border-primary', 'focus:ring-primary');
          if (errorEl) {
            errorEl.textContent = message;
            errorEl.hidden = false;
          }
          return false;
        } else {
          input.removeAttribute('aria-invalid');
          input.classList.remove('border-error', 'focus:border-error', 'focus:ring-error');
          input.classList.add('border-outline-variant', 'focus:border-primary', 'focus:ring-primary');
          if (errorEl) {
            errorEl.textContent = '';
            errorEl.hidden = true;
          }
          return true;
        }
      }

      function validate() {
        let firstInvalid = null;
        let isValid = true;

        const nameVal = (nameInput?.value || '').trim();
        if (nameVal.length < 2) {
          setFieldError(nameInput, 'Please enter your full name (at least 2 characters).');
          firstInvalid = firstInvalid || nameInput;
          isValid = false;
        } else {
          setFieldError(nameInput, '');
        }

        const phoneRaw = (phoneInput?.value || '').trim();
        const digitsOnly = phoneRaw.replace(/\D/g, '');
        if (!phoneRaw || digitsOnly.length < 10 || digitsOnly.length > 15 || !/^[+\d\s()-]+$/.test(phoneRaw)) {
          setFieldError(phoneInput, 'Please enter a valid 10-to-15 digit contact number.');
          firstInvalid = firstInvalid || phoneInput;
          isValid = false;
        } else {
          setFieldError(phoneInput, '');
        }

        const emailVal = (emailInput?.value || '').trim();
        if (emailVal && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailVal)) {
          setFieldError(emailInput, 'Please enter a valid email address or leave this field blank.');
          firstInvalid = firstInvalid || emailInput;
          isValid = false;
        } else {
          setFieldError(emailInput, '');
        }

        const messageVal = (messageInput?.value || '').trim();
        if (messageVal.length < 15) {
          setFieldError(messageInput, 'Please provide a brief summary of at least 15 characters.');
          firstInvalid = firstInvalid || messageInput;
          isValid = false;
        } else {
          setFieldError(messageInput, '');
        }

        if (consentInput && !consentInput.checked) {
          setFieldError(consentInput, 'Please acknowledge that this enquiry does not create an advocate-client relationship.');
          firstInvalid = firstInvalid || consentInput;
          isValid = false;
        } else if (consentInput) {
          setFieldError(consentInput, '');
        }

        if (!isValid && firstInvalid) {
          firstInvalid.focus();
        }
        return isValid;
      }

      [nameInput, phoneInput, emailInput, messageInput, consentInput].forEach((input) => {
        if (!input) return;
        const evt = input.type === 'checkbox' ? 'change' : 'input';
        input.addEventListener(evt, () => {
          if (input.getAttribute('aria-invalid') === 'true') {
            validate();
          }
        });
      });

      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!validate()) {
          if (statusBox) statusBox.hidden = true;
          return;
        }

        const payload = {
          fullName: (nameInput?.value || '').trim(),
          telephone: (phoneInput?.value || '').trim(),
          email: (emailInput?.value || '').trim(),
          subject: subjectInput ? subjectInput.value : 'General Chambers Enquiry',
          message: (messageInput?.value || '').trim(),
          disclaimerAck: Boolean(consentInput?.checked)
        };

        if (submitBtn) submitBtn.disabled = true;

        let serverResult = null;
        try {
          const response = await fetch('/api/enquiry', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          if (response.ok) {
            serverResult = await response.json();
          }
        } catch {
          serverResult = null;
        } finally {
          if (submitBtn) submitBtn.disabled = false;
        }

        const lines = [
          'Chambers Appointment / Consultation Request — Advocate B.S. Tailor',
          serverResult && serverResult.referenceId ? 'Reference ID: ' + serverResult.referenceId : null,
          'Name: ' + payload.fullName,
          'Telephone: ' + payload.telephone,
          payload.email ? 'Email: ' + payload.email : null,
          'Subject: ' + payload.subject,
          'Summary: ' + payload.message
        ].filter(Boolean);

        const formattedSummary = lines.join('\n');

        if (summaryText) {
          summaryText.textContent = formattedSummary;
        }
        if (statusHeading) {
          statusHeading.textContent =
            serverResult && serverResult.referenceId
              ? 'Enquiry Recorded Locally (Ref: ' + serverResult.referenceId + ')'
              : 'Summary Validated Locally (Not Sent Electronically)';
        }
        if (statusDescription) {
          statusDescription.textContent =
            serverResult && serverResult.referenceId
              ? 'Saved to local file storage (data/enquiries.jsonl) on this development server only. No production database or external email service is configured — please call +91 99292 66326 or send via WhatsApp.'
              : 'Validated locally only (no server storage or external email delivery). Please call +91 99292 66326 directly, send via WhatsApp, or copy this validated summary.';
        }
        if (whatsappSendLink) {
          whatsappSendLink.href = 'https://wa.me/919929266326?text=' + encodeURIComponent(formattedSummary);
        }
        if (statusBox) {
          statusBox.hidden = false;
          statusBox.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
        }
        if (copyFeedback) {
          copyFeedback.hidden = true;
        }
        window.dispatchEvent(new CustomEvent('chambers:enquiry_validated', { detail: { subject: payload.subject } }));
      });

      if (copyBtn && summaryText) {
        copyBtn.addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(summaryText.textContent || '');
            if (copyFeedback) {
              copyFeedback.textContent = 'Enquiry summary copied to clipboard.';
              copyFeedback.hidden = false;
            }
          } catch {
            if (copyFeedback) {
              copyFeedback.textContent = 'Copy unavailable in this browser; please select the text above.';
              copyFeedback.hidden = false;
            }
          }
        });
      }
    });
  }

  /* 8. Privacy-Respecting Analytics & Conversion Event Readiness (GA4 Ready) */
  function initAnalyticsTracking() {
    const cfg = window.CHAMBERS_ANALYTICS_CONFIG || {};
    const gaId = typeof cfg.ga4MeasurementId === 'string' ? cfg.ga4MeasurementId.trim() : '';
    const dntEnabled = navigator.doNotTrack === '1' || window.doNotTrack === '1';
    if (!gaId || !/^G-[A-Z0-9]{6,}$/i.test(gaId) || dntEnabled) {
      return;
    }

    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', gaId, { anonymize_ip: true });

    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(gaId);
    document.head.appendChild(script);

    const track = (eventName, params) => {
      if (typeof window.gtag === 'function') {
        window.gtag('event', eventName, params || {});
      }
    };

    document.addEventListener('click', (event) => {
      const link = event.target.closest('a');
      if (!link) return;
      const href = link.getAttribute('href') || '';
      if (href.startsWith('tel:')) {
        track('chambers_phone_click', { link_text: link.textContent.trim() });
      } else if (href.includes('wa.me/')) {
        track('chambers_whatsapp_click', { link_text: link.textContent.trim() });
      } else if (href === '/contact' || href === '#contact') {
        track('chambers_contact_cta_click', { link_text: link.textContent.trim() });
      }
    });

    window.addEventListener('chambers:enquiry_validated', (event) => {
      track('chambers_enquiry_validated', event.detail || {});
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initStickyHeader();
    initMobileMenu();
    initAnchorNavigation();
    initScrollReveal();
    initVerifiedCounters();
    initInsightFilters();
    initInsightModal();
    initEnquiryForms();
    initAnalyticsTracking();
  });
})();
