/* ==========================================================================
   effects.js — Efek scroll (GSAP ScrollTrigger + Lenis) & animasi tema
   Dimuat setelah script.js. Mengekspos window.ZharifFX yang dipakai script.js.
   ========================================================================== */

(function () {
  'use strict';

  var reduceMotion = { matches: false } /* animasi tetap tampil meski 'kurangi gerakan' aktif */;
  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  var root = document.documentElement;

  /* ------------------------------------------------------------------------
     A. TOGGLE TEMA — THUMB YANG BERGESER
     ------------------------------------------------------------------------ */
  function initThemeThumb() {
    var switcher = document.querySelector('.theme-switcher');
    if (!switcher) return;
    var buttons = Array.prototype.slice.call(switcher.querySelectorAll('.theme-btn'));
    if (!buttons.length) return;

    var thumb = document.createElement('span');
    thumb.className = 'theme-thumb';
    thumb.setAttribute('aria-hidden', 'true');
    switcher.insertBefore(thumb, switcher.firstChild);

    function place(instant) {
      var active = buttons.filter(function (b) {
        return b.getAttribute('aria-pressed') === 'true';
      })[0] || buttons[0];
      if (instant) switcher.classList.add('is-measuring');
      thumb.style.width = active.offsetWidth + 'px';
      thumb.style.height = active.offsetHeight + 'px';
      thumb.style.top = active.offsetTop + 'px';
      thumb.style.transform = 'translateX(' + active.offsetLeft + 'px)';
      if (instant) {
        // paksa reflow supaya posisi awal tidak beranimasi
        void thumb.offsetWidth;
        switcher.classList.remove('is-measuring');
      }
    }

    place(true);

    var mo = new MutationObserver(function () { place(false); });
    buttons.forEach(function (b) {
      mo.observe(b, { attributes: true, attributeFilter: ['aria-pressed'] });
    });

    window.addEventListener('resize', function () { place(true); });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { place(true); });
    }
    window.addEventListener('load', function () { place(true); });
  }

  /* ------------------------------------------------------------------------
     B. EFEK PERGANTIAN TEMA
        - themeExit  : halaman lama "keluar" (mengecil + sedikit blur)
        - themeBurst : gelombang cincin + ikon matahari/bulan + percikan
        - themeEnter : konten "masuk" kembali (blur -> tajam, bergiliran)
     ------------------------------------------------------------------------ */
  var SUN_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<circle cx="12" cy="12" r="4"></circle>' +
    '<path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path></svg>';
  var MOON_SVG =
    '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';

  function themeExit() {
    if (reduceMotion.matches || !root.animate) return;
    try {
      root.animate(
        {
          transform: ['scale(1)', 'scale(0.965)'],
          filter: ['blur(0px) brightness(1)', 'blur(3px) brightness(0.9)'],
          opacity: [1, 0.85]
        },
        {
          duration: 620,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'forwards',
          pseudoElement: '::view-transition-old(root)'
        }
      );
      // halaman baru "masuk" dari sedikit lebih besar
      root.animate(
        { transform: ['scale(1.035)', 'scale(1)'] },
        {
          duration: 760,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'both',
          pseudoElement: '::view-transition-new(root)'
        }
      );
    } catch (e) {}
  }

  function themeBurst(nextTheme, origin, maxR) {
    if (reduceMotion.matches || !document.body.animate) return;

    var isDark = nextTheme === 'dark';
    var color = isDark ? '#FB923C' : '#B83B08';
    var glow = isDark ? 'rgba(251,146,60,0.45)' : 'rgba(184,59,8,0.35)';

    var layer = document.createElement('div');
    layer.className = 'theme-fx';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.setProperty('--fx-color', color);
    layer.style.setProperty('--fx-glow', glow);

    // 1) cincin gelombang yang mengikuti tepi lingkaran reveal
    var ring = document.createElement('div');
    ring.className = 'theme-fx__ring';
    ring.style.width = maxR * 2 + 'px';
    ring.style.height = maxR * 2 + 'px';
    ring.style.left = origin.x - maxR + 'px';
    ring.style.top = origin.y - maxR + 'px';
    layer.appendChild(ring);

    ring.animate(
      [{ transform: 'scale(0)' }, { transform: 'scale(1)' }],
      { duration: 620, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
    );
    ring.animate(
      [{ opacity: 1 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }],
      { duration: 700, easing: 'linear', fill: 'forwards' }
    );

    // 2) ikon matahari / bulan yang "meledak" dari tombol
    var icon = document.createElement('div');
    icon.className = 'theme-fx__icon';
    icon.innerHTML = isDark ? MOON_SVG : SUN_SVG;
    icon.style.left = origin.x - 32 + 'px';
    icon.style.top = origin.y - 32 + 'px';
    layer.appendChild(icon);

    icon.animate(
      [
        { transform: 'scale(0.3) rotate(-120deg)', opacity: 0 },
        { transform: 'scale(1.5) rotate(0deg)', opacity: 1, offset: 0.35 },
        { transform: 'scale(3.2) rotate(' + (isDark ? 25 : 90) + 'deg)', opacity: 0 }
      ],
      { duration: 850, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
    );

    // 3) percikan: bintang (gelap) atau sinar (cerah)
    var count = 16;
    for (var i = 0; i < count; i++) {
      var dot = document.createElement('span');
      dot.className = 'theme-fx__dot';
      var size = 4 + Math.random() * 6;
      dot.style.width = size + 'px';
      dot.style.height = isDark ? size + 'px' : size * 2.4 + 'px';
      dot.style.left = origin.x - size / 2 + 'px';
      dot.style.top = origin.y - size / 2 + 'px';
      layer.appendChild(dot);

      var angle = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      var dist = 90 + Math.random() * Math.min(300, maxR * 0.35);
      var dx = Math.cos(angle) * dist;
      var dy = Math.sin(angle) * dist;
      var rot = (angle * 180) / Math.PI + 90;

      dot.animate(
        [
          { transform: 'translate(0,0) rotate(' + rot + 'deg) scale(0.4)', opacity: 1 },
          { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(' + rot + 'deg) scale(1)', opacity: 0 }
        ],
        {
          duration: 650 + Math.random() * 350,
          delay: Math.random() * 90,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          fill: 'forwards'
        }
      );
    }

    document.body.appendChild(layer);
    setTimeout(function () {
      if (layer.parentNode) layer.parentNode.removeChild(layer);
    }, 1400);
  }

  function inViewport(el) {
    var r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
  }

  function themeEnter(nextTheme, origin) {
    if (reduceMotion.matches || !gsap) return;

    var targets = Array.prototype.slice.call(
      document.querySelectorAll(
        '.hero-kicker, .hero-title, .hero-subtitle, .hero-cta-row .btn,' +
        '.social-card, .copy-email-btn, .section-eyebrow, .section-title,' +
        '.focus-panel, .portrait-frame, .about-prose p, .marquee-section, .footer-copy'
      )
    ).filter(function (el) {
      return inViewport(el) && parseFloat(getComputedStyle(el).opacity) > 0.9;
    });

    if (!targets.length) return;

    // urutkan dari yang paling dekat dengan tombol tema supaya terasa "menjalar"
    targets.sort(function (a, b) {
      function d(el) {
        var r = el.getBoundingClientRect();
        return Math.hypot(r.left + r.width / 2 - origin.x, r.top + r.height / 2 - origin.y);
      }
      return d(a) - d(b);
    });

    gsap.fromTo(
      targets,
      { opacity: 0.25, filter: 'blur(8px)' },
      {
        opacity: 1,
        filter: 'blur(0px)',
        duration: 0.7,
        ease: 'power2.out',
        stagger: { each: 0.035, ease: 'power1.in' },
        overwrite: 'auto',
        clearProps: 'filter'
      }
    );

    // hero portrait + ring: "denyut" kecil pada pergantian mode
    var ring = document.querySelector('.hero-backdrop-ring');
    if (ring) {
      gsap.fromTo(ring, { scale: 0.9 }, { scale: 1, duration: 0.9, ease: 'elastic.out(1, 0.55)', overwrite: 'auto' });
    }
  }

  window.ZharifFX = {
    themeExit: themeExit,
    themeBurst: themeBurst,
    themeEnter: themeEnter
  };

  /* ------------------------------------------------------------------------
     C. EFEK SCROLL
     ------------------------------------------------------------------------ */
  function initScrollEffects() {
    if (!gsap || !ScrollTrigger || reduceMotion.matches) return;
    gsap.registerPlugin(ScrollTrigger);

    var progress = document.getElementById('scroll-progress');
    var header = document.querySelector('.site-header');
    var toTop = document.getElementById('back-to-top');

    // 1) progress bar + header shadow + tombol kembali ke atas
    ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: function (self) {
        if (progress) progress.style.transform = 'scaleX(' + self.progress.toFixed(4) + ')';
        var y = self.scroll();
        if (header) header.classList.toggle('is-scrolled', y > 8);
        if (toTop) toTop.classList.toggle('is-visible', y > window.innerHeight * 0.6);
      }
    });

    // 2) HERO: foto turun pelan (parallax), teks naik dan memudar
    var heroSection = document.querySelector('.hero-section');
    var photoLayer = document.querySelector('.hero-photo-layer');
    var nameLayer = document.querySelector('.hero-name-layer');

    if (heroSection && photoLayer) {
      gsap.to(photoLayer, {
        y: 90,
        scale: 0.96,
        ease: 'none',
        scrollTrigger: { trigger: heroSection, start: 'top top', end: 'bottom top', scrub: 0.6 }
      });
    }
    if (heroSection && nameLayer) {
      gsap.to(nameLayer, {
        y: -50,
        opacity: 0.15,
        ease: 'none',
        scrollTrigger: { trigger: heroSection, start: 'center top', end: 'bottom top', scrub: 0.6 }
      });
    }

    // 3) MARQUEE: bergeser mengikuti scroll (dua arah berlawanan)
    gsap.utils.toArray('.marquee-row').forEach(function (row) {
      var track = row.querySelector('.marquee-track');
      if (!track) return;
      var toLeft = row.getAttribute('data-marquee') !== 'right';
      gsap.fromTo(
        track,
        { xPercent: toLeft ? 0 : -33 },
        {
          xPercent: toLeft ? -33 : 0,
          ease: 'none',
          scrollTrigger: {
            trigger: '.marquee-section',
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.8
          }
        }
      );
    });

    // 4) FOTO ABOUT: bingkai terbuka (clip-path) + gambar parallax di dalamnya
    var frame = document.getElementById('about-photo-frame');
    var photo = document.getElementById('about-photo');
    if (frame) {
      gsap.fromTo(
        frame,
        { clipPath: 'inset(14% 10% 14% 10% round 28px)' },
        {
          clipPath: 'inset(0% 0% 0% 0% round 16px)',
          ease: 'none',
          scrollTrigger: { trigger: frame, start: 'top 92%', end: 'top 40%', scrub: 0.7 },
          onComplete: function () { frame.style.clipPath = 'none'; }
        }
      );
    }
    if (frame && photo) {
      gsap.fromTo(
        photo,
        { scale: 1.2, yPercent: -6 },
        {
          scale: 1,
          yPercent: 6,
          ease: 'none',
          scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: 0.7 }
        }
      );
    }

    // 5) SKEW BERDASAR KECEPATAN SCROLL (judul section + marquee)
    var skewTargets = gsap.utils.toArray('.section-title, .marquee-track');
    if (skewTargets.length) {
      var proxy = { skew: 0 };
      var setSkew = gsap.quickSetter(skewTargets, 'skewY', 'deg');
      var clampSkew = gsap.utils.clamp(-5, 5);

      ScrollTrigger.create({
        onUpdate: function (self) {
          var s = clampSkew(self.getVelocity() / -350);
          if (Math.abs(s) > Math.abs(proxy.skew)) {
            proxy.skew = s;
            setSkew(s);
            gsap.to(proxy, {
              skew: 0,
              duration: 0.9,
              ease: 'power3.out',
              overwrite: true,
              onUpdate: function () { setSkew(proxy.skew); }
            });
          }
        }
      });
    }

    // 6) FOOTER: teks sedikit naik saat mendekati dasar halaman
    var footerInner = document.querySelector('.footer-inner');
    if (footerInner) {
      gsap.fromTo(
        footerInner,
        { yPercent: 40 },
        {
          yPercent: 0,
          ease: 'none',
          scrollTrigger: { trigger: '.site-footer', start: 'top bottom', end: 'bottom bottom', scrub: 0.5 }
        }
      );
    }

    // Hitung ulang posisi setelah semua gambar/font siap
    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
    }
  }

  function boot() {
    initThemeThumb();
    initScrollEffects();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
