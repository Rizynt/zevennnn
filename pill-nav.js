/* ==========================================================================
   PillNav — Vanilla JS (converted from React Bits PillNav component)
   Spring-animated pill navigation with fill/glide hover, dot/pill indicator,
   auto-collapse mobile menu, and light/dark theme sync.
   ========================================================================== */

(function () {
  'use strict';

  var THEMES = {
    dark: {
      '--pn-surface': 'rgba(38, 35, 46, 0.66)',
      '--pn-solid': '#26232e',
      '--pn-edge': 'rgba(255, 255, 255, 0.08)',
      '--pn-rim': 'rgba(255, 255, 255, 0.07)',
      '--pn-shadow': '0 22px 44px -20px rgba(0, 0, 0, 0.8), 0 6px 16px -8px rgba(0, 0, 0, 0.5)',
      '--pn-text': 'rgba(244, 244, 245, 0.64)',
      '--pn-strong': '#f4f4f5',
      '--pn-pill': 'linear-gradient(180deg, #ffffff 0%, #ebebf0 100%)',
      '--pn-pill-ink': '#121016',
      '--pn-pill-shadow': 'inset 0 1px 0 rgba(255, 255, 255, 0.9), 0 6px 16px -6px rgba(0, 0, 0, 0.6)',
      '--pn-dot': '#f4f4f5',
      '--pn-ring': 'rgba(244, 244, 245, 0.55)',
      '--pn-row-hover': 'rgba(255, 255, 255, 0.06)',
      '--pn-tile': 'linear-gradient(180deg, #3a3644 0%, #27242f 100%)',
      '--pn-tile-rim':
        'inset 0 0 0 1px rgba(255, 255, 255, 0.07), inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 4px 10px -4px rgba(0, 0, 0, 0.7)'
    },
    light: {
      '--pn-surface': 'rgba(240, 240, 243, 0.8)',
      '--pn-solid': '#f0f0f3',
      '--pn-edge': 'rgba(24, 24, 27, 0.07)',
      '--pn-rim': 'rgba(255, 255, 255, 0.95)',
      '--pn-shadow': '0 22px 44px -22px rgba(24, 24, 27, 0.3), 0 6px 16px -10px rgba(24, 24, 27, 0.16)',
      '--pn-text': 'rgba(24, 24, 27, 0.6)',
      '--pn-strong': '#18181b',
      '--pn-pill': 'linear-gradient(180deg, #2c2c31 0%, #18181b 100%)',
      '--pn-pill-ink': '#ffffff',
      '--pn-pill-shadow': 'inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 6px 14px -6px rgba(24, 24, 27, 0.45)',
      '--pn-dot': '#18181b',
      '--pn-ring': 'rgba(24, 24, 27, 0.45)',
      '--pn-row-hover': 'rgba(24, 24, 27, 0.05)',
      '--pn-tile': 'linear-gradient(180deg, #ffffff 0%, #f6f6f8 100%)',
      '--pn-tile-rim':
        'inset 0 0 0 1px rgba(24, 24, 27, 0.08), inset 0 1px 0 rgba(255, 255, 255, 1), 0 4px 10px -5px rgba(24, 24, 27, 0.25)'
    }
  };

  var SIZES = {
    sm: {
      '--pn-h': '36px',
      '--pn-pad': '3px',
      '--pn-inner': '30px',
      '--pn-x': '12px',
      '--pn-font': '13px',
      '--pn-gap': '6px',
      '--pn-mark': '18px'
    },
    md: {
      '--pn-h': '44px',
      '--pn-pad': '4px',
      '--pn-inner': '36px',
      '--pn-x': '16px',
      '--pn-font': '14px',
      '--pn-gap': '8px',
      '--pn-mark': '22px'
    },
    lg: {
      '--pn-h': '52px',
      '--pn-pad': '5px',
      '--pn-inner': '42px',
      '--pn-x': '20px',
      '--pn-font': '15px',
      '--pn-gap': '10px',
      '--pn-mark': '26px'
    }
  };

  var EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
  var panelUidCounter = 0;

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function contrastInk(color) {
    var hex = String(color || '').trim().replace('#', '');
    if (!/^([0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) return null;
    var full = hex.length === 3
      ? hex.split('').map(function (c) { return c + c; }).join('')
      : hex;
    function channel(index) {
      var value = parseInt(full.slice(index, index + 2), 16) / 255;
      return value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
    }
    var luminance = 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
    return luminance > 0.36 ? '#121016' : '#ffffff';
  }

  function readVar(element, name) {
    return parseFloat(getComputedStyle(element).getPropertyValue(name)) || 0;
  }

  function getSiteTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function getAccentForTheme(theme) {
    return theme === 'dark' ? '#FB923C' : '#B83B08';
  }

  function createEl(tag, className, attrs) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        if (attrs[key] !== undefined && attrs[key] !== null) {
          el.setAttribute(key, attrs[key]);
        }
      });
    }
    return el;
  }

  function initPillNav(mount, options) {
    options = options || {};
    var items = Array.isArray(options.items) && options.items.length
      ? options.items
      : [
          { label: 'Home', href: '#home', nav: 'home' },
          { label: 'Sosial', href: '#connect', nav: 'connect' },
          { label: 'About Me', href: '#about', nav: 'about' },
          { label: 'Diplomasi', href: '#diplomasi', nav: 'diplomasi' },
          { label: 'Margarana', href: '#margarana', nav: 'margarana' },
          { label: 'Galeri', href: '#galeri', nav: 'galeri' }
        ];

    var layout = options.layout || 'split';
    var joined = layout === 'joined';
    var size = options.size || 'md';
    var surface = options.surface || 'glass';
    var itemStyle = options.itemStyle || 'pill';
    var hoverEffect = options.hoverEffect || 'fill';
    var indicator = options.indicator || 'dot';
    var collapseMode = options.collapse || 'auto';
    var logoHref = options.logoHref || '#home';
    var logoAlt = options.logoAlt || 'Zharif Asyam Ghani, kembali ke atas';
    var logoText = options.logoText || 'Z';
    var ariaLabel = options.ariaLabel || 'Navigasi utama';
    var bounce = clamp(options.bounce != null ? options.bounce : 0.3, 0, 1);
    var stretch = clamp(options.stretch != null ? options.stretch : 0.5, 0, 1);
    var introEnabled = options.intro !== false;

    var fill = hoverEffect === 'fill';
    var glide = !fill && (hoverEffect === 'glide' || indicator === 'pill');

    var panelId = 'pill-nav-panel-' + (++panelUidCounter);
    var activeIndex = typeof options.defaultActiveIndex === 'number' ? options.defaultActiveIndex : 0;
    if (options.activeHref !== undefined) {
      var found = items.findIndex(function (it) { return it.href === options.activeHref; });
      if (found >= 0) activeIndex = found;
    }

    var collapsed = collapseMode === 'always';
    var open = false;
    var panelShown = false;
    var introDone = !introEnabled;
    var slideWaiting = false;

    var root = createEl('nav', ['pill-nav', joined ? 'pill-nav--surface-root pill-nav__surface' : '', options.className || ''].filter(Boolean).join(' '), {
      'data-layout': layout,
      'data-items': itemStyle,
      'aria-label': ariaLabel
    });

    function applyThemeVars(themeName) {
      var themeKey = themeName || getSiteTheme();
      var palette = THEMES[themeKey] || THEMES.dark;
      var sizeVars = SIZES[size] || SIZES.md;
      var vars = Object.assign({}, palette, sizeVars);

      if (surface === 'glass') vars['--pn-blur'] = 'blur(20px) saturate(1.6)';
      if (surface === 'solid') {
        vars['--pn-surface'] = palette['--pn-solid'];
        vars['--pn-blur'] = 'none';
      }
      if (surface === 'none') {
        vars['--pn-surface'] = 'transparent';
        vars['--pn-shadow'] = 'none';
        vars['--pn-blur'] = 'none';
        vars['--pn-edge'] = 'transparent';
        vars['--pn-rim'] = 'transparent';
      }
      if (options.barColor) {
        vars['--pn-surface'] = options.barColor;
        vars['--pn-solid'] = options.barColor;
      }
      if (options.textColor) {
        vars['--pn-strong'] = options.textColor;
        vars['--pn-text'] = 'color-mix(in srgb, ' + options.textColor + ' 64%, transparent)';
      }

      var hlColor = options.highlightColor !== undefined ? options.highlightColor : getAccentForTheme(themeKey);
      if (hlColor) {
        vars['--pn-pill'] = hlColor;
        vars['--pn-dot'] = hlColor;
        vars['--pn-pill-shadow'] = 'inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 6px 16px -6px rgba(0, 0, 0, 0.45)';
        vars['--pn-pill-ink'] = options.highlightTextColor || contrastInk(hlColor) || palette['--pn-pill-ink'];
      } else if (options.highlightTextColor) {
        vars['--pn-pill-ink'] = options.highlightTextColor;
      }

      Object.keys(vars).forEach(function (prop) {
        root.style.setProperty(prop, vars[prop]);
      });
    }

    applyThemeVars(options.theme || getSiteTheme());

    /* -- Logo Bubble ------------------------------------------------------- */
    var logoEl = createEl('span', ['pill-nav__logo', joined ? '' : 'pill-nav__surface'].filter(Boolean).join(' '));
    var logoLink = createEl('a', 'pill-nav__logo-link', { href: logoHref, 'aria-label': logoAlt });
    var markEl = createEl('span', 'pill-nav__mark');
    if (options.logoSrc) {
      var logoImg = createEl('img', '', { src: options.logoSrc, alt: '', draggable: 'false' });
      markEl.appendChild(logoImg);
    } else {
      markEl.textContent = logoText;
      markEl.style.fontFamily = '"Syne", "Segoe UI", sans-serif';
      markEl.style.fontWeight = '800';
      markEl.style.fontSize = '0.95em';
    }
    logoLink.appendChild(markEl);
    logoEl.appendChild(logoLink);
    if (!joined) logoEl.appendChild(createEl('span', 'pill-nav__rim'));

    logoLink.addEventListener('pointerenter', function (event) {
      if (event.pointerType === 'touch' || markEl.getAnimations().length) return;
      if (false) return;
      markEl.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], {
        duration: 900,
        easing: 'cubic-bezier(0.65, 0, 0.25, 1)'
      });
    });

    root.appendChild(logoEl);

    /* -- Desktop Bar ------------------------------------------------------- */
    var barEl = createEl('div', ['pill-nav__bar', joined ? '' : 'pill-nav__surface'].filter(Boolean).join(' '));
    var trackEl = createEl('div', 'pill-nav__track');
    var listEl = createEl('ul', 'pill-nav__list');
    var slotEls = [];
    var itemLinks = [];

    function buildFaceContent(item) {
      var frag = document.createDocumentFragment();
      frag.appendChild(document.createTextNode(item.label));
      return frag;
    }

    items.forEach(function (item, index) {
      var slot = createEl('li', 'pill-nav__slot');
      var linkEl = createEl(item.href ? 'a' : 'button', 'pill-nav__item', {
        href: item.href || undefined,
        type: item.href ? undefined : 'button',
        'data-nav': item.nav || undefined,
        'aria-label': item.ariaLabel || undefined,
        'aria-current': index === activeIndex ? 'page' : undefined
      });

      if (fill) {
        linkEl.appendChild(createEl('span', 'pill-nav__fill', { 'aria-hidden': 'true' }));
      }
      var faceEl = createEl('span', 'pill-nav__face');
      faceEl.appendChild(buildFaceContent(item));
      linkEl.appendChild(faceEl);

      if (fill) {
        var faceAltEl = createEl('span', 'pill-nav__face-alt', { 'aria-hidden': 'true' });
        faceAltEl.appendChild(buildFaceContent(item));
        linkEl.appendChild(faceAltEl);
      }

      slot.appendChild(linkEl);
      listEl.appendChild(slot);
      slotEls.push(slot);
      itemLinks.push(linkEl);
    });

    trackEl.appendChild(listEl);

    var glideEl = null;
    var inkEl = null;
    if (glide) {
      glideEl = createEl('span', 'pill-nav__glide', { 'aria-hidden': 'true' });
      inkEl = createEl('div', 'pill-nav__ink', { 'aria-hidden': 'true' });
      items.forEach(function (item) {
        var inkItem = createEl('span', 'pill-nav__ink-item');
        inkItem.appendChild(buildFaceContent(item));
        inkEl.appendChild(inkItem);
      });
      trackEl.appendChild(glideEl);
      trackEl.appendChild(inkEl);
    }

    var dotEl = null;
    if (indicator === 'dot') {
      dotEl = createEl('span', 'pill-nav__dot', { 'aria-hidden': 'true' });
      trackEl.appendChild(dotEl);
    }

    barEl.appendChild(trackEl);
    if (!joined) barEl.appendChild(createEl('span', 'pill-nav__rim'));
    root.appendChild(barEl);

    /* -- Mobile Toggle & Panel --------------------------------------------- */
    var toggleEl = createEl('button', ['pill-nav__toggle', joined ? 'pill-nav__toggle--bare' : 'pill-nav__surface'].join(' '), {
      type: 'button',
      'aria-expanded': 'false',
      'aria-controls': panelId,
      'aria-label': 'Buka menu navigasi'
    });
    var burgerEl = createEl('span', 'pill-nav__burger', { 'aria-hidden': 'true' });
    burgerEl.appendChild(createEl('span', 'pill-nav__line pill-nav__line--top'));
    burgerEl.appendChild(createEl('span', 'pill-nav__line pill-nav__line--bottom'));
    toggleEl.appendChild(burgerEl);
    if (!joined) toggleEl.appendChild(createEl('span', 'pill-nav__rim'));
    toggleEl.hidden = !collapsed;
    root.appendChild(toggleEl);

    var panelEl = createEl('div', 'pill-nav__panel pill-nav__surface', { id: panelId });
    var menuEl = createEl('ul', 'pill-nav__menu');
    var rowEls = [];
    items.forEach(function (item, index) {
      var li = document.createElement('li');
      var row = createEl(item.href ? 'a' : 'button', 'pill-nav__row', {
        href: item.href || undefined,
        type: item.href ? undefined : 'button',
        'data-nav': item.nav || undefined,
        'aria-current': index === activeIndex ? 'page' : undefined,
        tabindex: '-1'
      });
      row.appendChild(buildFaceContent(item));
      li.appendChild(row);
      menuEl.appendChild(li);
      rowEls.push(row);
    });
    panelEl.appendChild(menuEl);
    panelEl.appendChild(createEl('span', 'pill-nav__rim'));
    panelEl.hidden = true;
    root.appendChild(panelEl);

    /* -- Hidden Measure Element -------------------------------------------- */
    var measureEl = createEl('div', 'pill-nav__measure', { 'aria-hidden': 'true' });
    var measureListEl = createEl('div', 'pill-nav__list');
    items.forEach(function (item) {
      var mItem = createEl('span', 'pill-nav__ink-item');
      mItem.appendChild(buildFaceContent(item));
      measureListEl.appendChild(mItem);
    });
    measureEl.appendChild(measureListEl);
    root.appendChild(measureEl);

    if (joined) {
      root.appendChild(createEl('span', 'pill-nav__rim pill-nav__rim--root'));
    }

    mount.appendChild(root);

    /* -- Spring Physics Engine --------------------------------------------- */
    var reduceMotion = (false) || false;
    var state = {
      x0: 0,
      x1: 0,
      v0: 0,
      v1: 0,
      alpha: 0,
      pop: 1,
      press: 1,
      pressVelocity: 0,
      dotX: 0,
      dotVelocity: 0,
      dotAlpha: 0,
      hover: -1,
      focus: false,
      sliding: false,
      pressing: false,
      waiting: false
    };
    var rects = [];
    var trackWidth = 0;
    var trackHeight = 0;
    var raf = 0;
    var last = 0;

    function measure() {
      if (collapsed) return;
      trackWidth = trackEl.offsetWidth;
      trackHeight = trackEl.offsetHeight;
      slotEls.forEach(function (slot, index) {
        rects[index] = { left: slot.offsetLeft, width: slot.offsetWidth };
        var reach = Math.ceil(2 * Math.sqrt(Math.pow(slot.offsetWidth / 2, 2) + Math.pow(slot.offsetHeight, 2))) + 2;
        slot.style.setProperty('--pn-fill', reach + 'px');
      });
    }

    function glideIndex() {
      if (hoverEffect === 'fill') return -1;
      if (hoverEffect === 'glide' && state.hover >= 0) return state.hover;
      return indicator === 'pill' ? activeIndex : -1;
    }

    function sync() {
      slotEls.forEach(function (slot, index) {
        var hovered = state.hover === index;
        slot.toggleAttribute('data-lit', hovered);
        slot.toggleAttribute('data-hover', hovered && hoverEffect === 'fill');
        slot.toggleAttribute('data-on', fill && indicator === 'pill' && index === activeIndex);
      });
      itemLinks.forEach(function (link, index) {
        if (index === activeIndex) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });
      rowEls.forEach(function (row, index) {
        if (index === activeIndex) row.setAttribute('aria-current', 'page');
        else row.removeAttribute('aria-current');
      });
      root.toggleAttribute('data-focus', state.focus && state.hover >= 0);
      root.toggleAttribute('data-dot-lit', hoverEffect === 'fill' && state.hover >= 0 && state.hover === activeIndex);
    }

    function render() {
      var width = Math.max(0, state.x1 - state.x0);
      var scale = state.press * state.pop;
      var target = rects[glideIndex()];
      var squash = target ? 1 - clamp((width / Math.max(target.width, 1) - 1) * 0.3, 0, 0.14) : 1;

      if (glideEl) {
        glideEl.style.width = width + 'px';
        glideEl.style.transform = 'translate3d(' + state.x0 + 'px, 0, 0) scale(' + scale + ', ' + (scale * squash) + ')';
        glideEl.style.opacity = String(state.alpha);
      }
      if (inkEl) {
        var half = (width * scale) / 2;
        var center = (state.x0 + state.x1) / 2;
        var inset = (trackHeight * (1 - scale * squash)) / 2;
        inkEl.style.clipPath = 'inset(' + inset + 'px ' + (trackWidth - center - half) + 'px ' + inset + 'px ' + (center - half) + 'px round ' + (trackHeight / 2) + 'px)';
        inkEl.style.opacity = String(state.alpha);
      }
      if (dotEl) {
        var pull = clamp(Math.abs(state.dotVelocity) / 700, 0, 2.2);
        dotEl.style.transform = 'translate3d(' + state.dotX + 'px, 0, 0) scaleX(' + (1 + pull) + ')';
        dotEl.style.opacity = String(state.dotAlpha);
      }
    }

    function tick(now) {
      raf = 0;
      if (collapsed) return;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      var index = glideIndex();
      var target = rects[index];
      var zeta = 1 - 0.55 * bounce;
      var base = 520;
      var busy = false;

      if (target && !state.waiting) {
        var t0 = target.left;
        var t1 = target.left + target.width;
        if (state.alpha < 0.02 && !state.sliding) {
          state.x0 = t0;
          state.x1 = t1;
          state.v0 = 0;
          state.v1 = 0;
          state.pop = 0.9;
        }
        if (reduceMotion) {
          state.x0 = t0;
          state.x1 = t1;
          state.v0 = 0;
          state.v1 = 0;
        } else {
          var direction = Math.sign((t0 + t1) / 2 - (state.x0 + state.x1) / 2);
          var lead = base * (1 + 0.9 * stretch);
          var trail = base * (1 - 0.5 * stretch);
          var k0 = direction < 0 ? lead : direction > 0 ? trail : base;
          var k1 = direction > 0 ? lead : direction < 0 ? trail : base;
          var steps = Math.ceil(dt / (1 / 240));
          var h = dt / steps;
          for (var i = 0; i < steps; i++) {
            state.v0 += (-k0 * (state.x0 - t0) - 2 * zeta * Math.sqrt(k0) * state.v0) * h;
            state.x0 += state.v0 * h;
            state.v1 += (-k1 * (state.x1 - t1) - 2 * zeta * Math.sqrt(k1) * state.v1) * h;
            state.x1 += state.v1 * h;
          }
        }
        state.alpha += (1 - state.alpha) * (reduceMotion ? 1 : 1 - Math.exp(-dt / 0.06));
        busy =
          Math.abs(state.x0 - t0) > 0.05 ||
          Math.abs(state.x1 - t1) > 0.05 ||
          Math.abs(state.v0) > 0.5 ||
          Math.abs(state.v1) > 0.5 ||
          state.alpha < 0.999;
        if (!busy) state.sliding = false;
      } else {
        state.alpha += (0 - state.alpha) * (reduceMotion ? 1 : 1 - Math.exp(-dt / 0.07));
        if (state.alpha > 0.002) busy = true;
        else state.alpha = 0;
      }

      state.pop += (1 - state.pop) * (reduceMotion ? 1 : 1 - Math.exp(-dt / 0.09));
      if (Math.abs(1 - state.pop) > 0.001) busy = true;

      var pressTarget = state.pressing ? 0.95 : 1;
      if (reduceMotion) {
        state.press = pressTarget;
        state.pressVelocity = 0;
      } else {
        state.pressVelocity += (-700 * (state.press - pressTarget) - 30 * state.pressVelocity) * dt;
        state.press += state.pressVelocity * dt;
      }
      if (Math.abs(state.press - pressTarget) > 0.0005 || Math.abs(state.pressVelocity) > 0.01) busy = true;

      var dotTarget = indicator === 'dot' ? rects[activeIndex] : null;
      if (dotTarget && !state.waiting) {
        var center = dotTarget.left + dotTarget.width / 2;
        if (state.dotAlpha < 0.02) {
          state.dotX = center;
          state.dotVelocity = 0;
        }
        if (reduceMotion) {
          state.dotX = center;
          state.dotVelocity = 0;
        } else {
          var k = 360;
          var dSteps = Math.ceil(dt / (1 / 240));
          var dh = dt / dSteps;
          for (var j = 0; j < dSteps; j++) {
            state.dotVelocity += (-k * (state.dotX - center) - 2 * (1 - 0.5 * bounce) * Math.sqrt(k) * state.dotVelocity) * dh;
            state.dotX += state.dotVelocity * dh;
          }
        }
        state.dotAlpha += (1 - state.dotAlpha) * (reduceMotion ? 1 : 1 - Math.exp(-dt / 0.1));
        if (Math.abs(state.dotX - center) > 0.05 || Math.abs(state.dotVelocity) > 0.5 || state.dotAlpha < 0.999) {
          busy = true;
        }
      } else {
        state.dotAlpha += (0 - state.dotAlpha) * (reduceMotion ? 1 : 1 - Math.exp(-dt / 0.1));
        if (state.dotAlpha > 0.002) busy = true;
        else state.dotAlpha = 0;
      }

      render();
      if (busy) raf = requestAnimationFrame(tick);
    }

    function wake() {
      if (!raf && !collapsed) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    }

    function setActiveIndex(index) {
      if (index < 0 || index >= items.length || index === activeIndex) return;
      activeIndex = index;
      sync();
      wake();
    }

    function setPanelOpen(nextOpen) {
      if (open === nextOpen) return;
      open = nextOpen;
      toggleEl.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggleEl.setAttribute('aria-label', open ? 'Tutup menu navigasi' : 'Buka menu navigasi');
      root.toggleAttribute('data-open', open);

      rowEls.forEach(function (row) {
        if (open) row.removeAttribute('tabindex');
        else row.setAttribute('tabindex', '-1');
      });

      if (open) {
        panelShown = true;
        root.setAttribute('data-panel', '');
        panelEl.hidden = false;
      }

      var width = panelEl.offsetWidth;
      var height = panelEl.offsetHeight;
      var header = joined ? root.offsetHeight : (toggleEl.offsetHeight || 44);
      var start = joined
        ? 'inset(0px 0px ' + Math.max(0, height - header) + 'px 0px round ' + (header / 2) + 'px)'
        : 'inset(0px 0px ' + Math.max(0, height - header) + 'px ' + Math.max(0, width - header) + 'px round ' + (header / 2) + 'px)';
      var end = 'inset(0px 0px 0px 0px round 24px)';
      var rows = panelEl.querySelectorAll('li');

      if (open) {
        if (!reduceMotion) {
          panelEl.animate([{ clipPath: start }, { clipPath: end }], { duration: 560, easing: EASE_OUT });
          rows.forEach(function (row, idx) {
            row.animate(
              [
                { opacity: 0, transform: 'translateY(-8px)' },
                { opacity: 1, transform: 'translateY(0)' }
              ],
              { duration: 420, delay: 90 + idx * 40, easing: EASE_OUT, fill: 'backwards' }
            );
          });
        }
      } else {
        if (reduceMotion) {
          panelShown = false;
          root.removeAttribute('data-panel');
          panelEl.hidden = true;
        } else {
          var morph = panelEl.animate([{ clipPath: end }, { clipPath: start }], {
            duration: 380,
            easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
            fill: 'forwards'
          });
          morph.onfinish = function () {
            if (!open) {
              panelShown = false;
              root.removeAttribute('data-panel');
              panelEl.hidden = true;
            }
          };
          rows.forEach(function (row) {
            row.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
          });
        }
      }

      if (typeof options.onMenuToggle === 'function') {
        options.onMenuToggle(open);
      }
    }

    function applyCollapsed(nextCollapsed) {
      if (collapsed === nextCollapsed) return;
      collapsed = nextCollapsed;
      root.toggleAttribute('data-collapsed', collapsed);
      barEl.hidden = collapsed;
      toggleEl.hidden = !collapsed;
      if (!collapsed && open) {
        setPanelOpen(false);
      }
      if (!collapsed) {
        measure();
        sync();
        render();
        wake();
      }
    }

    function evaluateCollapse() {
      if (collapseMode === 'always' || collapseMode === 'never') {
        applyCollapsed(collapseMode === 'always');
        return;
      }
      var parent = root.parentElement;
      if (!parent) return;
      var styles = getComputedStyle(parent);
      var available = parent.clientWidth - (parseFloat(styles.paddingLeft) || 0) - (parseFloat(styles.paddingRight) || 0);
      var listWidth = measureListEl.offsetWidth || 0;
      var height = readVar(root, '--pn-h');
      var pad = readVar(root, '--pn-pad');
      var gap = readVar(root, '--pn-gap');
      var inner = readVar(root, '--pn-inner');
      var need = joined
        ? pad * 2 + (inner + 2) + listWidth
        : (height + gap) + listWidth + pad * 2;
      applyCollapsed(need > available + 0.5);
    }

    /* -- Event Listeners --------------------------------------------------- */
    trackEl.addEventListener('pointerleave', function () {
      if (state.focus) return;
      state.hover = -1;
      sync();
      wake();
    });

    slotEls.forEach(function (slot, index) {
      slot.addEventListener('pointerenter', function (event) {
        if (event.pointerType === 'touch') return;
        state.hover = index;
        state.focus = false;
        sync();
        wake();
      });
      slot.addEventListener('pointerdown', function (event) {
        if (event.button > 0) return;
        state.pressing = true;
        wake();
      });
      slot.addEventListener('focusin', function (event) {
        var target = event.target;
        var visible = target instanceof Element && target.matches(':focus-visible');
        state.focus = visible;
        state.hover = visible ? index : state.hover;
        sync();
        wake();
      });
      slot.addEventListener('focusout', function () {
        if (!state.focus) return;
        state.focus = false;
        state.hover = -1;
        sync();
        wake();
      });
    });

    itemLinks.forEach(function (link, index) {
      link.addEventListener('click', function (event) {
        setActiveIndex(index);
        if (typeof options.onItemClick === 'function') {
          options.onItemClick(items[index], index, event);
        }
      });
    });

    rowEls.forEach(function (row, index) {
      row.addEventListener('click', function (event) {
        setActiveIndex(index);
        setPanelOpen(false);
        if (typeof options.onItemClick === 'function') {
          options.onItemClick(items[index], index, event);
        }
      });
    });

    toggleEl.addEventListener('click', function () {
      setPanelOpen(!open);
    });

    document.addEventListener('pointerdown', function (event) {
      if (!open) return;
      if (event.target instanceof Node && root.contains(event.target)) return;
      setPanelOpen(false);
    });

    document.addEventListener('keydown', function (event) {
      if (open && event.key === 'Escape') {
        setPanelOpen(false);
        toggleEl.focus();
      }
    });

    window.addEventListener('pointerup', function () {
      if (!state.pressing) return;
      state.pressing = false;
      wake();
    });

    window.addEventListener('pointercancel', function () {
      if (!state.pressing) return;
      state.pressing = false;
      wake();
    });

    var resizeObserver = new ResizeObserver(function () {
      evaluateCollapse();
      measure();
      render();
      wake();
    });
    if (root.parentElement) resizeObserver.observe(root.parentElement);
    resizeObserver.observe(measureEl);
    resizeObserver.observe(trackEl);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        evaluateCollapse();
        measure();
        sync();
        wake();
      }).catch(function () {});
    }

    var themeObserver = new MutationObserver(function (mutations) {
      for (var i = 0; i < mutations.length; i++) {
        if (mutations[i].attributeName === 'data-theme') {
          applyThemeVars(getSiteTheme());
          break;
        }
      }
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    /* -- Initial Layout & Intro Animation ---------------------------------- */
    evaluateCollapse();
    measure();
    sync();
    render();

    if (!introDone && !reduceMotion) {
      introDone = true;
      function pop(element, delay) {
        if (!element) return;
        element.animate(
          [
            { opacity: 0, transform: 'scale(0.6)' },
            { opacity: 1, transform: 'scale(1)' }
          ],
          { duration: 700, delay: delay, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)', fill: 'backwards' }
        );
      }
      function reveal(element) {
        if (!element) return;
        var w = element.offsetWidth;
        var h = element.offsetHeight;
        element.animate(
          [
            { clipPath: 'inset(0px ' + Math.max(0, w - h) + 'px 0px 0px round ' + (h / 2) + 'px)' },
            { clipPath: 'inset(0px 0px 0px 0px round ' + (h / 2) + 'px)' }
          ],
          { duration: 760, delay: 90, easing: EASE_OUT, fill: 'backwards' }
        );
      }
      pop(logoEl, 0);
      if (collapsed) {
        pop(toggleEl, 120);
      } else {
        reveal(joined ? root : barEl);
        slotEls.forEach(function (slot, idx) {
          slot.animate(
            [
              { opacity: 0, transform: 'translateX(-10px)' },
              { opacity: 1, transform: 'translateX(0)' }
            ],
            { duration: 560, delay: 200 + idx * 50, easing: EASE_OUT, fill: 'backwards' }
          );
        });
      }
    }

    wake();

    return {
      setActiveHref: function (href) {
        var idx = items.findIndex(function (it) { return it.href === href; });
        if (idx >= 0) setActiveIndex(idx);
      },
      setActiveNav: function (navKey) {
        var idx = items.findIndex(function (it) { return it.nav === navKey; });
        if (idx >= 0) setActiveIndex(idx);
      }
    };
  }

  function boot() {
    var mount = document.getElementById('pill-nav-mount');
    if (!mount) return;

    window.pillNavInstance = initPillNav(mount, {
      logoText: 'Z',
      logoHref: '#home',
      logoAlt: 'Zharif Asyam Ghani, kembali ke atas',
      items: [
        { label: 'Home', href: '#home', nav: 'home' },
        { label: 'Sosial', href: '#connect', nav: 'connect' },
        { label: 'About Me', href: '#about', nav: 'about' },
        { label: 'Diplomasi', href: '#diplomasi', nav: 'diplomasi' },
        { label: 'Margarana', href: '#margarana', nav: 'margarana' },
        { label: 'Galeri', href: '#galeri', nav: 'galeri' }
      ],
      defaultActiveIndex: 0,
      layout: 'split',
      itemStyle: 'pill',
      hoverEffect: 'fill',
      indicator: 'dot',
      surface: 'glass',
      size: 'md',
      collapse: 'auto',
      intro: true
    });
  }

  window.initPillNav = initPillNav;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
