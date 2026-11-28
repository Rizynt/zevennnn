/* ==========================================================================
   Zharif Asyam Ghani — Lenis + GSAP ScrollTrigger + Card Motion
   ========================================================================== */

(function () {
  'use strict';

  const root = document.documentElement;
  const prefersReducedMotion = { matches: false } /* animasi tetap tampil meski 'kurangi gerakan' aktif */;
  const themeButtons = document.querySelectorAll('[data-theme-choice]');
  const bubbleOverlay = document.getElementById('theme-bubble-overlay');

  let lenisInstance = null;

  /* ------------------------------------------------------------------------
     1. LENIS SMOOTH SCROLL + GSAP SCROLLTRIGGER INTEGRATION
     ------------------------------------------------------------------------ */
  function initLenis() {
    if (typeof window.Lenis !== 'function' || prefersReducedMotion.matches) return;

    lenisInstance = new window.Lenis({
      duration: 1.2,
      easing: function (t) {
        return Math.min(1, 1.001 - Math.pow(2, -10 * t));
      },
      smoothWheel: true,
      touchMultiplier: 1.5
    });

    // Bridge Lenis → GSAP ticker so ScrollTrigger stays in sync
    if (window.gsap && window.ScrollTrigger) {
      lenisInstance.on('scroll', window.ScrollTrigger.update);
      window.gsap.ticker.add(function (time) {
        lenisInstance.raf(time * 1000);
      });
      window.gsap.ticker.lagSmoothing(0);
    } else {
      (function raf(time) {
        lenisInstance.raf(time);
        requestAnimationFrame(raf);
      })(performance.now());
    }
  }

  /* ------------------------------------------------------------------------
     2. ANCHOR SMOOTH SCROLL (via Lenis or native)
     ------------------------------------------------------------------------ */
  function initAnchorScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
      anchor.addEventListener('click', function (e) {
        var id = anchor.getAttribute('href');
        if (!id || id === '#') return;
        var target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        if (lenisInstance) {
          lenisInstance.scrollTo(target, { offset: -72 });
        } else {
          target.scrollIntoView({
            behavior: prefersReducedMotion.matches ? 'auto' : 'smooth'
          });
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     3. GSAP + SCROLLTRIGGER: JUDUL MUNCUL PER KATA SAAT DI-SCROLL
     ------------------------------------------------------------------------ */
  function splitIntoWords(el) {
    if (!el || el.dataset.splitDone === 'true') return [];

    var text = el.textContent.trim().replace(/\s+/g, ' ');
    var words = text.split(' ');
    el.setAttribute('aria-label', text);
    el.textContent = '';

    var spans = [];
    words.forEach(function (word, i) {
      var mask = document.createElement('span');
      mask.className = 'word-mask';
      mask.setAttribute('aria-hidden', 'true');

      var inner = document.createElement('span');
      inner.className = 'word-inner';
      inner.textContent = word;

      mask.appendChild(inner);
      el.appendChild(mask);
      spans.push(inner);

      if (i < words.length - 1) {
        el.appendChild(document.createTextNode(' '));
      }
    });

    el.dataset.splitDone = 'true';
    return spans;
  }

  function initWordByWordHeadings() {
    var gsap = window.gsap;
    if (!gsap) return;

    document.querySelectorAll('[data-split-words]').forEach(function (heading) {
      var words = splitIntoWords(heading);
      if (!words.length) return;

      var isHero = heading.id === 'hero-name';

      gsap.fromTo(
        words,
        { yPercent: 120, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.1,
          ease: 'power3.out',
          delay: isHero ? 0.3 : 0,
          scrollTrigger: isHero
            ? undefined
            : {
                trigger: heading,
                start: 'top 88%',
                once: true
              }
        }
      );
    });
  }

  /* ------------------------------------------------------------------------
     4. HERO ENTRANCE ANIMATION
     ------------------------------------------------------------------------ */
  function initHeroEntrance() {
    var gsap = window.gsap;
    if (!gsap) return;

    var tl = gsap.timeline({ delay: 0.1 });

    // Ring pulse
    var ring = document.querySelector('.hero-backdrop-ring');
    if (ring) {
      tl.fromTo(ring,
        { scale: 0.7, opacity: 0 },
        { scale: 1, opacity: 1, duration: 1, ease: 'power2.out' },
        0
      );
    }

    // Portrait slide up
    var portrait = document.querySelector('.hero-portrait');
    if (portrait) {
      tl.fromTo(portrait,
        { y: 60, opacity: 0, scale: 0.95 },
        { y: 0, opacity: 1, scale: 1, duration: 1, ease: 'power3.out' },
        0.1
      );
    }

    // Kicker
    var kicker = document.querySelector('.hero-kicker');
    if (kicker) {
      tl.fromTo(kicker,
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6, ease: 'power2.out' },
        0.5
      );
    }

    // Subtitle
    var subtitle = document.querySelector('.hero-subtitle');
    if (subtitle) {
      tl.fromTo(subtitle,
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6, ease: 'power2.out' },
        0.9
      );
    }

    // CTA buttons
    var ctas = gsap.utils.toArray('.hero-cta-row .btn');
    if (ctas.length) {
      tl.fromTo(ctas,
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, stagger: 0.12, ease: 'power2.out' },
        1.05
      );
    }
  }

  /* ------------------------------------------------------------------------
     5. CARD ENTRANCE ANIMATIONS (scroll-triggered stagger)
     ------------------------------------------------------------------------ */
  function showAllCardsImmediately() {
    document.querySelectorAll('[data-motion-card]').forEach(function (c) {
      c.style.opacity = '1';
      c.style.transform = 'none';
    });
  }

  function initCardEntranceGSAP() {
    var gsap = window.gsap;
    if (!gsap) return;

    // Connect section cards
    var connectCards = gsap.utils.toArray('.connect-section [data-motion-card]');
    if (connectCards.length) {
      gsap.fromTo(
        connectCards,
        { y: 40, opacity: 0, scale: 0.96 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 0.7,
          stagger: 0.12,
          ease: 'power3.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: '.connect-section',
            start: 'top 85%',
            once: true
          }
        }
      );
    }

    // Section eyebrows & connect heading
    var eyebrows = gsap.utils.toArray('.section-eyebrow');
    eyebrows.forEach(function (el) {
      gsap.fromTo(el,
        { x: -24, opacity: 0 },
        {
          x: 0, opacity: 1,
          duration: 0.6, ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 90%', once: true }
        }
      );
    });

    // About section cards
    var aboutCards = gsap.utils.toArray('.about-section [data-motion-card]');
    if (aboutCards.length) {
      gsap.fromTo(
        aboutCards,
        { y: 40, opacity: 0, scale: 0.96 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 0.7,
          stagger: 0.15,
          ease: 'power3.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: '.about-section',
            start: 'top 80%',
            once: true
          }
        }
      );
    }

    // About prose paragraphs stagger
    var prosePs = gsap.utils.toArray('.about-prose p');
    if (prosePs.length) {
      gsap.fromTo(
        prosePs,
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.6,
          stagger: 0.1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.about-prose',
            start: 'top 85%',
            once: true
          }
        }
      );
    }

    // Footer
    var footer = document.querySelector('.site-footer');
    if (footer) {
      gsap.fromTo(footer,
        { y: 20, opacity: 0 },
        {
          y: 0, opacity: 1, duration: 0.5, ease: 'power2.out',
          scrollTrigger: { trigger: footer, start: 'top 95%', once: true }
        }
      );
    }
  }

  /* ------------------------------------------------------------------------
     6. CARD HOVER MOTION (GSAP-driven lift + scale)
     ------------------------------------------------------------------------ */
  function initCardHoverMotion() {
    if (prefersReducedMotion.matches) return;

    document.querySelectorAll('[data-motion-card]').forEach(function (card) {
      card.addEventListener('pointerenter', function () {
        if (!window.gsap) return;
        window.gsap.to(card, {
          y: -6,
          scale: 1.02,
          boxShadow: '0 20px 44px -20px rgba(0,0,0,0.22)',
          duration: 0.3,
          ease: 'power2.out',
          overwrite: 'auto'
        });
      });

      card.addEventListener('pointerleave', function () {
        if (!window.gsap) return;
        window.gsap.to(card, {
          y: 0,
          scale: 1,
          boxShadow: 'none',
          duration: 0.35,
          ease: 'power2.out',
          overwrite: 'auto'
        });
      });

      card.addEventListener('pointerdown', function () {
        if (!window.gsap) return;
        window.gsap.to(card, {
          scale: 0.975,
          duration: 0.1,
          ease: 'power1.out',
          overwrite: 'auto'
        });
      });

      card.addEventListener('pointerup', function () {
        if (!window.gsap) return;
        window.gsap.to(card, {
          scale: 1.02,
          duration: 0.18,
          ease: 'back.out(2)',
          overwrite: 'auto'
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     7. THEME SWITCHER with View Transition / Bubble Fallback
     ------------------------------------------------------------------------ */
  var TAB_DATA = {
    identitas: [
      { label: 'Nama Lengkap', value: 'Zharif Asyam Ghani' },
      { label: 'Kelas & Absen', value: 'XI TEK 3, Nomor 35' },
      { label: 'Kota Kelahiran', value: 'Semarang' }
    ],
    teknologi: [
      { label: 'Bidang Utama', value: 'Pemrograman (Coding)' },
      { label: 'Perangkat Keras', value: 'Desain PCB' },
      { label: 'Tujuan', value: 'Meningkatkan kemampuan & kreativitas teknologi' }
    ],
    hobi: [
      { label: 'Waktu Luang', value: 'Bermain Game' },
      { label: 'Relaksasi', value: 'Mendengarkan Musik' },
      { label: 'Kebiasaan', value: 'Senang mempelajari hal-hal baru' }
    ]
  };

  function getCurrentTheme() {
    return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function syncThemeButtons(theme) {
    themeButtons.forEach(function (btn) {
      var active = btn.getAttribute('data-theme-choice') === theme;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function persistTheme(theme) {
    try { localStorage.setItem('zharif-theme', theme); } catch (e) {}
  }

  function applyThemeState(theme) {
    root.setAttribute('data-theme', theme);
    syncThemeButtons(theme);
    persistTheme(theme);
  }

  function getOriginPoint(el) {
    if (!el) return { x: window.innerWidth / 2, y: 36 };
    var rect = el.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }

  function switchThemeWithBubble(nextTheme, triggerEl) {
    if (getCurrentTheme() === nextTheme) return;

    if (prefersReducedMotion.matches) {
      applyThemeState(nextTheme);
      return;
    }

    var origin = getOriginPoint(triggerEl);
    var maxR = Math.hypot(
      Math.max(origin.x, window.innerWidth - origin.x),
      Math.max(origin.y, window.innerHeight - origin.y)
    );

    var fx = window.ZharifFX;

    if (typeof document.startViewTransition === 'function') {
      var vt = document.startViewTransition(function () {
        applyThemeState(nextTheme);
      });
      vt.ready.then(function () {
        if (fx) fx.themeExit(origin, maxR);
        if (fx) fx.themeBurst(nextTheme, origin, maxR);
        document.documentElement.animate(
          {
            clipPath: [
              'circle(0px at ' + origin.x + 'px ' + origin.y + 'px)',
              'circle(' + maxR + 'px at ' + origin.x + 'px ' + origin.y + 'px)'
            ]
          },
          {
            duration: 620,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)'
          }
        );
      }).catch(function () {});
      vt.finished.then(function () {
        if (fx) fx.themeEnter(nextTheme, origin);
      }).catch(function () {});
      return;
    }

    if (bubbleOverlay && typeof bubbleOverlay.animate === 'function') {
      if (fx) fx.themeBurst(nextTheme, origin, maxR);
      bubbleOverlay.style.backgroundColor = nextTheme === 'dark' ? '#0E1116' : '#F5F3EE';
      bubbleOverlay.classList.add('is-animating');

      var expand = bubbleOverlay.animate(
        [
          { clipPath: 'circle(0px at ' + origin.x + 'px ' + origin.y + 'px)', opacity: 1 },
          { clipPath: 'circle(' + maxR + 'px at ' + origin.x + 'px ' + origin.y + 'px)', opacity: 1 }
        ],
        { duration: 460, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
      );

      expand.onfinish = function () {
        applyThemeState(nextTheme);
        var fadeOut = bubbleOverlay.animate(
          [{ opacity: 1 }, { opacity: 0 }],
          { duration: 220, easing: 'ease-out', fill: 'forwards' }
        );
        fadeOut.onfinish = function () {
          bubbleOverlay.classList.remove('is-animating');
          bubbleOverlay.getAnimations().forEach(function (a) { a.cancel(); });
          if (fx) fx.themeEnter(nextTheme, origin);
        };
      };
      return;
    }

    applyThemeState(nextTheme);
  }

  themeButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var chosen = btn.getAttribute('data-theme-choice');
      if (chosen === 'light' || chosen === 'dark') {
        switchThemeWithBubble(chosen, btn);
      }
    });
  });

  syncThemeButtons(getCurrentTheme());

  /* ------------------------------------------------------------------------
     8. MOBILE MENU
     ------------------------------------------------------------------------ */
  var menuToggle = document.getElementById('menu-toggle');
  var mobileMenu = document.getElementById('mobile-menu');
  var mobileNavLinks = document.querySelectorAll('.mobile-nav-link');

  function setMobileMenuOpen(open) {
    if (!menuToggle || !mobileMenu) return;
    menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuToggle.setAttribute('aria-label', open ? 'Tutup menu navigasi' : 'Buka menu navigasi');
    mobileMenu.hidden = !open;
  }

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', function () {
      setMobileMenuOpen(menuToggle.getAttribute('aria-expanded') !== 'true');
    });
    mobileNavLinks.forEach(function (link) {
      link.addEventListener('click', function () { setMobileMenuOpen(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        setMobileMenuOpen(false);
        menuToggle.focus();
      }
    });
  }

  /* ------------------------------------------------------------------------
     9. ACTIVE NAV TRACKING
     ------------------------------------------------------------------------ */
  var allNavLinks = document.querySelectorAll('[data-nav]');
  var sections = ['home', 'connect', 'about']
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);

  function setActiveNav(id) {
    allNavLinks.forEach(function (link) {
      link.classList.toggle('is-active', link.getAttribute('data-nav') === id);
    });
    if (window.pillNavInstance && typeof window.pillNavInstance.setActiveNav === 'function') {
      window.pillNavInstance.setActiveNav(id);
    }
  }

  if ('IntersectionObserver' in window && sections.length) {
    var navObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) setActiveNav(entry.target.id);
        });
      },
      { rootMargin: '-35% 0px -50% 0px', threshold: 0 }
    );
    sections.forEach(function (s) { navObserver.observe(s); });
  }

  allNavLinks.forEach(function (link) {
    link.addEventListener('click', function () {
      setActiveNav(link.getAttribute('data-nav'));
    });
  });

  /* ------------------------------------------------------------------------
     10. BUTTON RIPPLE
     ------------------------------------------------------------------------ */
  document.addEventListener('click', function (e) {
    if (prefersReducedMotion.matches) return;
    var target = e.target.closest('.btn-anim');
    if (!target) return;

    var rect = target.getBoundingClientRect();
    var size = Math.max(rect.width, rect.height);
    var ripple = document.createElement('span');
    ripple.className = 'btn-ripple';
    ripple.style.width = size + 'px';
    ripple.style.height = size + 'px';
    ripple.style.left = (e.clientX ? e.clientX - rect.left - size / 2 : rect.width / 2 - size / 2) + 'px';
    ripple.style.top = (e.clientY ? e.clientY - rect.top - size / 2 : rect.height / 2 - size / 2) + 'px';

    target.appendChild(ripple);
    ripple.addEventListener('animationend', function () { ripple.remove(); });
  });

  /* ------------------------------------------------------------------------
     11. EMAIL COPY
     ------------------------------------------------------------------------ */
  var copyBtn = document.getElementById('copy-email-btn');
  var copyStatus = document.getElementById('copy-status');

  if (copyBtn && copyStatus) {
    copyBtn.addEventListener('click', function () {
      var email = copyBtn.getAttribute('data-email');
      if (!email) return;
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(email).then(
          function () { copyStatus.textContent = 'Alamat email disalin: ' + email; },
          function () { copyStatus.textContent = 'Email Zharif: ' + email; }
        );
      } else {
        copyStatus.textContent = 'Email Zharif: ' + email;
      }
    });
  }

  /* ------------------------------------------------------------------------
     12. ABOUT PHOTO SKELETON
     ------------------------------------------------------------------------ */
  var aboutFrame = document.getElementById('about-photo-frame');
  var aboutPhoto = document.getElementById('about-photo');
  var aboutPhotoError = document.getElementById('about-photo-error');
  var retryPhotoBtn = document.getElementById('retry-photo-btn');

  function markPhotoLoaded() {
    if (!aboutFrame || !aboutPhoto || !aboutPhotoError) return;
    aboutPhotoError.hidden = true;
    aboutPhoto.hidden = false;
    aboutFrame.classList.add('is-loaded');
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }

  function markPhotoError() {
    if (!aboutFrame || !aboutPhoto || !aboutPhotoError) return;
    aboutFrame.classList.add('is-loaded');
    aboutPhoto.hidden = true;
    aboutPhotoError.hidden = false;
  }

  if (aboutPhoto) {
    if (aboutPhoto.complete) {
      (aboutPhoto.naturalWidth > 0) ? markPhotoLoaded() : markPhotoError();
    } else {
      aboutPhoto.addEventListener('load', markPhotoLoaded);
      aboutPhoto.addEventListener('error', markPhotoError);
    }
  }

  if (retryPhotoBtn && aboutPhoto && aboutFrame) {
    retryPhotoBtn.addEventListener('click', function () {
      aboutFrame.classList.remove('is-loaded');
      aboutPhotoError.hidden = true;
      aboutPhoto.hidden = false;
      aboutPhoto.src = 'assets/zharif-about.jpg?retry=' + Date.now();
    });
  }

  /* ------------------------------------------------------------------------
     13. FOCUS PANEL TABS + SKELETON SHIMMER
     ------------------------------------------------------------------------ */
  var focusTabs = Array.from(document.querySelectorAll('.focus-tab'));
  var focusPanel = document.getElementById('focus-tabpanel');
  var focusSkeleton = document.getElementById('focus-skeleton');
  var focusContent = document.getElementById('focus-content');
  var replayBtn = document.getElementById('replay-shimmer-btn');
  var activeTabKey = 'identitas';
  var shimmerTimer = null;

  function renderFactRows(rows) {
    var dl = document.createElement('dl');
    dl.className = 'fact-list';
    rows.forEach(function (item) {
      var row = document.createElement('div');
      row.className = 'fact-row';
      var dt = document.createElement('dt');
      dt.textContent = item.label;
      var dd = document.createElement('dd');
      dd.textContent = item.value;
      row.appendChild(dt);
      row.appendChild(dd);
      dl.appendChild(row);
    });
    return dl;
  }

  function activateTab(tabKey, withShimmer) {
    var rows = TAB_DATA[tabKey];
    if (!rows || !focusPanel || !focusContent || !focusSkeleton) return;
    activeTabKey = tabKey;

    focusTabs.forEach(function (tab) {
      var sel = tab.getAttribute('data-tab') === tabKey;
      tab.classList.toggle('is-active', sel);
      tab.setAttribute('aria-selected', sel ? 'true' : 'false');
      if (sel) focusPanel.setAttribute('aria-labelledby', tab.id);
    });

    if (shimmerTimer) clearTimeout(shimmerTimer);

    if (!withShimmer || prefersReducedMotion.matches) {
      focusSkeleton.hidden = true;
      focusContent.hidden = false;
      focusContent.replaceChildren(renderFactRows(rows));
      return;
    }

    focusContent.hidden = true;
    focusSkeleton.hidden = false;

    shimmerTimer = setTimeout(function () {
      focusContent.replaceChildren(renderFactRows(rows));
      focusSkeleton.hidden = true;
      focusContent.hidden = false;
    }, 280);
  }

  focusTabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () {
      var key = tab.getAttribute('data-tab');
      if (key) activateTab(key, true);
    });
    tab.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight') next = (i + 1) % focusTabs.length;
      else if (e.key === 'ArrowLeft') next = (i - 1 + focusTabs.length) % focusTabs.length;
      if (next !== null) {
        e.preventDefault();
        focusTabs[next].focus();
        activateTab(focusTabs[next].getAttribute('data-tab'), true);
      }
    });
  });

  if (replayBtn) {
    replayBtn.addEventListener('click', function () {
      activateTab(activeTabKey, true);
    });
  }

  /* ------------------------------------------------------------------------
     BOOT: Register GSAP plugins, init Lenis, fire animations
     ------------------------------------------------------------------------ */
  function boot() {
    // Register GSAP plugins
    if (window.gsap && window.ScrollTrigger) {
      window.gsap.registerPlugin(window.ScrollTrigger);
    }

    // Start Lenis smooth scroll
    initLenis();

    // Anchor links
    initAnchorScroll();

    // Fire animations
    if (window.gsap && !prefersReducedMotion.matches) {
      initHeroEntrance();
      initWordByWordHeadings();
      initCardEntranceGSAP();
    } else {
      showAllCardsImmediately();
    }

    initCardHoverMotion();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
