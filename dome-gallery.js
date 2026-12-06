/* ==========================================================================
   Dome Gallery — Vanilla JS port of React Bits <DomeGallery />
   Uses photos from foto.js (FOTO object) as gallery images.
   ========================================================================== */

(function () {
  'use strict';

  const DEFAULTS = {
    fit: 0.5,
    fitBasis: 'auto',
    minRadius: 600,
    maxRadius: Infinity,
    padFactor: 0.25,
    overlayBlurColor: '#120F17',
    maxVerticalRotationDeg: 5,
    dragSensitivity: 20,
    enlargeTransitionMs: 300,
    segments: 35,
    dragDampening: 2,
    openedImageWidth: '400px',
    openedImageHeight: '400px',
    imageBorderRadius: '30px',
    openedImageBorderRadius: '30px',
    grayscale: true
  };

  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
  const normalizeAngle = d => ((d % 360) + 360) % 360;
  const wrapAngleSigned = deg => {
    const a = (((deg + 180) % 360) + 360) % 360;
    return a - 180;
  };
  const getDataNumber = (el, name, fallback) => {
    const attr = el.dataset[name] ?? el.getAttribute('data-' + name);
    const n = attr == null ? NaN : parseFloat(attr);
    return Number.isFinite(n) ? n : fallback;
  };

  function buildItems(pool, seg) {
    const xCols = Array.from({ length: seg }, (_, i) => -37 + i * 2);
    const evenYs = [-4, -2, 0, 2, 4];
    const oddYs = [-3, -1, 1, 3, 5];

    const coords = xCols.flatMap((x, c) => {
      const ys = c % 2 === 0 ? evenYs : oddYs;
      return ys.map(y => ({ x, y, sizeX: 2, sizeY: 2 }));
    });

    const totalSlots = coords.length;
    if (pool.length === 0) {
      return coords.map(c => ({ ...c, src: '', alt: '' }));
    }

    const normalizedImages = pool.map(image => {
      if (typeof image === 'string') {
        return { src: image, alt: '' };
      }
      return { src: image.src || '', alt: image.alt || '' };
    });

    const usedImages = Array.from({ length: totalSlots }, (_, i) => normalizedImages[i % normalizedImages.length]);

    for (let i = 1; i < usedImages.length; i++) {
      if (usedImages[i].src === usedImages[i - 1].src) {
        for (let j = i + 1; j < usedImages.length; j++) {
          if (usedImages[j].src !== usedImages[i].src) {
            const tmp = usedImages[i];
            usedImages[i] = usedImages[j];
            usedImages[j] = tmp;
            break;
          }
        }
      }
    }

    return coords.map((c, i) => ({
      ...c,
      src: usedImages[i].src,
      alt: usedImages[i].alt
    }));
  }

  function computeItemBaseRotation(offsetX, offsetY, sizeX, sizeY, segments) {
    const unit = 360 / segments / 2;
    const rotateY = unit * (offsetX + (sizeX - 1) / 2);
    const rotateX = unit * (offsetY - (sizeY - 1) / 2);
    return { rotateX, rotateY };
  }

  class DomeGallery {
    constructor(container, options = {}) {
      this.container = container;
      this.options = { ...DEFAULTS, ...options };
      const opt = this.options;

      // Build image pool from FOTO object
      const foto = (window.FOTO && typeof window.FOTO === 'object') ? window.FOTO : {};
      const pool = Object.keys(foto).map(key => ({ src: foto[key], alt: key }));
      this.images = pool.length ? pool : [];
      this.items = buildItems(this.images, opt.segments);

      this.container.innerHTML = '';
      this.root = document.createElement('div');
      this.root.className = 'sphere-root';
      this.root.style.cssText = '--segments-x:' + opt.segments + ';--segments-y:' + opt.segments + ';--overlay-blur-color:' + opt.overlayBlurColor + ';--tile-radius:' + opt.imageBorderRadius + ';--enlarge-radius:' + opt.openedImageBorderRadius + ';--image-filter:' + (opt.grayscale ? 'grayscale(1)' : 'none');
      this.container.appendChild(this.root);

      this.root.innerHTML = `
        <main class="sphere-main">
          <div class="stage">
            <div class="sphere"></div>
          </div>
          <div class="overlay"></div>
          <div class="overlay overlay--blur"></div>
          <div class="edge-fade edge-fade--top"></div>
          <div class="edge-fade edge-fade--bottom"></div>
          <div class="viewer">
            <div class="scrim"></div>
            <div class="frame"></div>
          </div>
        </main>
      `;

      this.main = this.root.querySelector('main.sphere-main');
      this.sphere = this.root.querySelector('.sphere');
      this.viewer = this.root.querySelector('.viewer');
      this.scrim = this.root.querySelector('.scrim');
      this.frame = this.root.querySelector('.frame');

      // Render items
      this.items.forEach((it, i) => {
        const item = document.createElement('div');
        item.className = 'item';
        item.dataset.src = it.src;
        item.dataset.offsetX = it.x;
        item.dataset.offsetY = it.y;
        item.dataset.sizeX = it.sizeX;
        item.dataset.sizeY = it.sizeY;
        item.style.cssText = '--offset-x:' + it.x + ';--offset-y:' + it.y + ';--item-size-x:' + it.sizeX + ';--item-size-y:' + it.sizeY;

        const imgWrap = document.createElement('div');
        imgWrap.className = 'item__image';
        imgWrap.setAttribute('role', 'button');
        imgWrap.setAttribute('tabindex', '0');
        imgWrap.setAttribute('aria-label', it.alt || 'Open image');

        const img = document.createElement('img');
        img.src = it.src;
        img.alt = it.alt || '';
        img.draggable = false;
        imgWrap.appendChild(img);

        item.appendChild(imgWrap);
        this.sphere.appendChild(item);
      });

      this.rotation = { x: 0, y: 0 };
      this.startRot = { x: 0, y: 0 };
      this.startPos = null;
      this.dragging = false;
      this.moved = false;
      this.inertiaRAF = null;
      this.opening = false;
      this.openStartedAt = 0;
      this.lastDragEndAt = 0;
      this.focusedEl = null;
      this.originalTilePosition = null;
      this.scrollLocked = false;

      this.lockedRadius = null;

      this.setupResizeObserver();
      this.setupDrag();
      this.setupScrimClose();
      this.setupTileClicks();

      // Listen for keydown Escape
      this.onKey = (e) => {
        if (e.key === 'Escape') this.closeFocused();
      };
      window.addEventListener('keydown', this.onKey);
    }

    setupResizeObserver() {
      const opt = this.options;
      const ro = new ResizeObserver(entries => {
        const cr = entries[0].contentRect;
        const w = Math.max(1, cr.width);
        const h = Math.max(1, cr.height);
        const minDim = Math.min(w, h);
        const maxDim = Math.max(w, h);
        const aspect = w / h;
        let basis;
        switch (opt.fitBasis) {
          case 'min': basis = minDim; break;
          case 'max': basis = maxDim; break;
          case 'width': basis = w; break;
          case 'height': basis = h; break;
          default: basis = aspect >= 1.3 ? w : minDim;
        }
        let radius = basis * opt.fit;
        const heightGuard = h * 1.35;
        radius = Math.min(radius, heightGuard);
        radius = clamp(radius, opt.minRadius, opt.maxRadius);
        this.lockedRadius = Math.round(radius);

        const viewerPad = Math.max(8, Math.round(minDim * opt.padFactor));
        this.root.style.setProperty('--radius', this.lockedRadius + 'px');
        this.root.style.setProperty('--viewer-pad', viewerPad + 'px');
        this.applyTransform(this.rotation.x, this.rotation.y);
      });
      ro.observe(this.root);
      this.ro = ro;
    }

    applyTransform(xDeg, yDeg) {
      if (this.sphere) {
        this.sphere.style.transform = 'translateZ(calc(var(--radius) * -1)) rotateX(' + xDeg + 'deg) rotateY(' + yDeg + 'deg)';
      }
    }

    stopInertia() {
      if (this.inertiaRAF) {
        cancelAnimationFrame(this.inertiaRAF);
        this.inertiaRAF = null;
      }
    }

    startInertia(vx, vy) {
      const opt = this.options;
      const MAX_V = 1.4;
      let vX = clamp(vx, -MAX_V, MAX_V) * 80;
      let vY = clamp(vy, -MAX_V, MAX_V) * 80;
      let frames = 0;
      const d = clamp(opt.dragDampening ?? 0.6, 0, 1);
      const frictionMul = 0.94 + 0.055 * d;
      const stopThreshold = 0.015 - 0.01 * d;
      const maxFrames = Math.round(90 + 270 * d);
      const step = () => {
        vX *= frictionMul;
        vY *= frictionMul;
        if (Math.abs(vX) < stopThreshold && Math.abs(vY) < stopThreshold) {
          this.inertiaRAF = null;
          return;
        }
        if (++frames > maxFrames) {
          this.inertiaRAF = null;
          return;
        }
        const nextX = clamp(this.rotation.x - vY / 200, -opt.maxVerticalRotationDeg, opt.maxVerticalRotationDeg);
        const nextY = wrapAngleSigned(this.rotation.y + vX / 200);
        this.rotation = { x: nextX, y: nextY };
        this.applyTransform(nextX, nextY);
        this.inertiaRAF = requestAnimationFrame(step);
      };
      this.stopInertia();
      this.inertiaRAF = requestAnimationFrame(step);
    }

    setupDrag() {
      const opt = this.options;
      const main = this.main;
      let startPos = null;
      let startRot = null;
      let dragging = false;
      let moved = false;

      const onPointerDown = (e) => {
        if (this.focusedEl) return;
        this.stopInertia();
        dragging = true;
        moved = false;
        startRot = { ...this.rotation };
        startPos = { x: e.clientX, y: e.clientY };
      };

      const onPointerMove = (e) => {
        if (!dragging || !startPos) return;
        const dxTotal = e.clientX - startPos.x;
        const dyTotal = e.clientY - startPos.y;
        if (!moved) {
          const dist2 = dxTotal * dxTotal + dyTotal * dyTotal;
          if (dist2 > 16) moved = true;
        }
        const nextX = clamp(startRot.x - dyTotal / opt.dragSensitivity, -opt.maxVerticalRotationDeg, opt.maxVerticalRotationDeg);
        const nextY = wrapAngleSigned(startRot.y + dxTotal / opt.dragSensitivity);
        if (this.rotation.x !== nextX || this.rotation.y !== nextY) {
          this.rotation = { x: nextX, y: nextY };
          this.applyTransform(nextX, nextY);
        }
      };

      const onPointerUp = (e) => {
        if (!dragging) return;
        dragging = false;
        if (moved) {
          this.lastDragEndAt = performance.now();
        }
        moved = false;
        startPos = null;
      };

      main.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      this._dragHandlers = { onPointerDown, onPointerMove, onPointerUp };
    }

    setupTileClicks() {
      const tiles = this.sphere.querySelectorAll('.item__image');
      tiles.forEach(tile => {
        tile.addEventListener('click', (e) => {
          if (this.dragging) return;
          if (performance.now() - this.lastDragEndAt < 80) return;
          if (this.opening) return;
          this.openItemFromElement(tile);
        });
      });
    }

    openItemFromElement(el) {
      if (this.opening) return;
      this.opening = true;
      this.openStartedAt = performance.now();
      this.lockScroll();
      const parent = el.parentElement;
      this.focusedEl = el;
      el.setAttribute('data-focused', 'true');

      const offsetX = getDataNumber(parent, 'offsetX', 0);
      const offsetY = getDataNumber(parent, 'offsetY', 0);
      const sizeX = getDataNumber(parent, 'sizeX', 2);
      const sizeY = getDataNumber(parent, 'sizeY', 2);
      const parentRot = computeItemBaseRotation(offsetX, offsetY, sizeX, sizeY, this.options.segments);
      const parentY = normalizeAngle(parentRot.rotateY);
      const globalY = normalizeAngle(this.rotation.y);
      let rotY = -(parentY + globalY) % 360;
      if (rotY < -180) rotY += 360;
      const rotX = -parentRot.rotateX - this.rotation.x;
      parent.style.setProperty('--rot-y-delta', rotY + 'deg');
      parent.style.setProperty('--rot-x-delta', rotX + 'deg');

      const refDiv = document.createElement('div');
      refDiv.className = 'item__image item__image--reference';
      refDiv.style.opacity = '0';
      refDiv.style.transform = 'rotateX(' + (-parentRot.rotateX) + 'deg) rotateY(' + (-parentRot.rotateY) + 'deg)';
      parent.appendChild(refDiv);

      void refDiv.offsetHeight;

      const tileR = refDiv.getBoundingClientRect();
      const mainR = this.main.getBoundingClientRect();
      const frameR = this.frame.getBoundingClientRect();

      if (!mainR || !frameR || tileR.width <= 0 || tileR.height <= 0) {
        this.opening = false;
        this.focusedEl = null;
        parent.removeChild(refDiv);
        this.unlockScroll();
        return;
      }

      this.originalTilePosition = { left: tileR.left, top: tileR.top, width: tileR.width, height: tileR.height };
      el.style.visibility = 'hidden';
      el.style.zIndex = 0;

      const overlay = document.createElement('div');
      overlay.className = 'enlarge';
      overlay.style.position = 'absolute';
      overlay.style.left = (frameR.left - mainR.left) + 'px';
      overlay.style.top = (frameR.top - mainR.top) + 'px';
      overlay.style.width = frameR.width + 'px';
      overlay.style.height = frameR.height + 'px';
      overlay.style.opacity = '0';
      overlay.style.zIndex = '30';
      overlay.style.willChange = 'transform, opacity';
      overlay.style.transformOrigin = 'top left';
      overlay.style.transition = 'transform ' + this.options.enlargeTransitionMs + 'ms ease, opacity ' + this.options.enlargeTransitionMs + 'ms ease';

      const rawSrc = parent.dataset.src || el.querySelector('img')?.src || '';
      const img = document.createElement('img');
      img.src = rawSrc;
      overlay.appendChild(img);
      this.viewer.appendChild(overlay);

      const tx0 = tileR.left - frameR.left;
      const ty0 = tileR.top - frameR.top;
      const sx0 = tileR.width / frameR.width;
      const sy0 = tileR.height / frameR.height;

      const validSx0 = isFinite(sx0) && sx0 > 0 ? sx0 : 1;
      const validSy0 = isFinite(sy0) && sy0 > 0 ? sy0 : 1;

      overlay.style.transform = 'translate(' + tx0 + 'px, ' + ty0 + 'px) scale(' + validSx0 + ', ' + validSy0 + ')';

      setTimeout(() => {
        if (!overlay.parentElement) return;
        overlay.style.opacity = '1';
        overlay.style.transform = 'translate(0px, 0px) scale(1, 1)';
        this.root.setAttribute('data-enlarging', 'true');
      }, 16);

      const wantsResize = this.options.openedImageWidth || this.options.openedImageHeight;
      if (wantsResize) {
        const onFirstEnd = (ev) => {
          if (ev.propertyName !== 'transform') return;
          overlay.removeEventListener('transitionend', onFirstEnd);
          const prevTransition = overlay.style.transition;
          overlay.style.transition = 'none';
          const tempWidth = this.options.openedImageWidth || (frameR.width + 'px');
          const tempHeight = this.options.openedImageHeight || (frameR.height + 'px');
          overlay.style.width = tempWidth;
          overlay.style.height = tempHeight;
          const newRect = overlay.getBoundingClientRect();
          overlay.style.width = frameR.width + 'px';
          overlay.style.height = frameR.height + 'px';
          void overlay.offsetWidth;
          overlay.style.transition = 'left ' + this.options.enlargeTransitionMs + 'ms ease, top ' + this.options.enlargeTransitionMs + 'ms ease, width ' + this.options.enlargeTransitionMs + 'ms ease, height ' + this.options.enlargeTransitionMs + 'ms ease';
          const centeredLeft = frameR.left - mainR.left + (frameR.width - newRect.width) / 2;
          const centeredTop = frameR.top - mainR.top + (frameR.height - newRect.height) / 2;
          requestAnimationFrame(() => {
            overlay.style.left = centeredLeft + 'px';
            overlay.style.top = centeredTop + 'px';
            overlay.style.width = tempWidth;
            overlay.style.height = tempHeight;
          });
          const cleanupSecond = () => {
            overlay.removeEventListener('transitionend', cleanupSecond);
            overlay.style.transition = prevTransition;
          };
          overlay.addEventListener('transitionend', cleanupSecond, { once: true });
        };
        overlay.addEventListener('transitionend', onFirstEnd);
      }
    }

    closeFocused() {
      if (performance.now() - this.openStartedAt < 250) return;
      const el = this.focusedEl;
      if (!el) return;
      const parent = el.parentElement;
      const overlay = this.viewer.querySelector('.enlarge');
      if (!overlay) return;
      const refDiv = parent.querySelector('.item__image--reference');
      const originalPos = this.originalTilePosition;
      if (!originalPos) {
        overlay.remove();
        if (refDiv) refDiv.remove();
        parent.style.setProperty('--rot-y-delta', '0deg');
        parent.style.setProperty('--rot-x-delta', '0deg');
        el.style.visibility = '';
        el.style.zIndex = 0;
        this.focusedEl = null;
        this.root.removeAttribute('data-enlarging');
        this.opening = false;
        this.unlockScroll();
        return;
      }

      const currentRect = overlay.getBoundingClientRect();
      const rootRect = this.root.getBoundingClientRect();
      const originalPosRelativeToRoot = {
        left: originalPos.left - rootRect.left,
        top: originalPos.top - rootRect.top,
        width: originalPos.width,
        height: originalPos.height
      };
      const overlayRelativeToRoot = {
        left: currentRect.left - rootRect.left,
        top: currentRect.top - rootRect.top,
        width: currentRect.width,
        height: currentRect.height
      };

      const animatingOverlay = document.createElement('div');
      animatingOverlay.className = 'enlarge-closing';
      animatingOverlay.style.cssText = 'position:absolute;left:' + overlayRelativeToRoot.left + 'px;top:' + overlayRelativeToRoot.top + 'px;width:' + overlayRelativeToRoot.width + 'px;height:' + overlayRelativeToRoot.height + 'px;z-index:9999;border-radius: var(--enlarge-radius, 32px);overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.35);transition:all ' + this.options.enlargeTransitionMs + 'ms ease-out;pointer-events:none;margin:0;transform:none;';
      const originalImg = overlay.querySelector('img');
      if (originalImg) {
        const img = originalImg.cloneNode();
        img.style.cssText = 'width:100%;height:100%;object-fit:cover;';
        animatingOverlay.appendChild(img);
      }
      overlay.remove();
      this.root.appendChild(animatingOverlay);
      void animatingOverlay.getBoundingClientRect();
      requestAnimationFrame(() => {
        animatingOverlay.style.left = originalPosRelativeToRoot.left + 'px';
        animatingOverlay.style.top = originalPosRelativeToRoot.top + 'px';
        animatingOverlay.style.width = originalPosRelativeToRoot.width + 'px';
        animatingOverlay.style.height = originalPosRelativeToRoot.height + 'px';
        animatingOverlay.style.opacity = '0';
      });

      const cleanup = () => {
        animatingOverlay.remove();
        this.originalTilePosition = null;
        if (refDiv) refDiv.remove();
        parent.style.transition = 'none';
        el.style.transition = 'none';
        parent.style.setProperty('--rot-y-delta', '0deg');
        parent.style.setProperty('--rot-x-delta', '0deg');
        requestAnimationFrame(() => {
          el.style.visibility = '';
          el.style.opacity = '0';
          el.style.zIndex = 0;
          this.focusedEl = null;
          this.root.removeAttribute('data-enlarging');
          requestAnimationFrame(() => {
            parent.style.transition = '';
            el.style.transition = 'opacity 300ms ease-out';
            requestAnimationFrame(() => {
              el.style.opacity = '1';
              setTimeout(() => {
                el.style.transition = '';
                el.style.opacity = '';
                this.opening = false;
                if (!this.scrollLocked) document.body.classList.remove('dg-scroll-lock');
              }, 300);
            });
          });
        });
      };
      animatingOverlay.addEventListener('transitionend', cleanup, { once: true });
    }

    setupScrimClose() {
      const scrim = this.scrim;
      if (!scrim) return;
      scrim.addEventListener('click', () => this.closeFocused());
    }

    lockScroll() {
      if (this.scrollLocked) return;
      this.scrollLocked = true;
      document.body.classList.add('dg-scroll-lock');
    }

    unlockScroll() {
      if (!this.scrollLocked) return;
      if (this.root.getAttribute('data-enlarging') === 'true') return;
      this.scrollLocked = false;
      document.body.classList.remove('dg-scroll-lock');
    }

    destroy() {
      window.removeEventListener('keydown', this.onKey);
      if (this.ro) this.ro.disconnect();
      if (this._dragHandlers) {
        const main = this.main;
        main.removeEventListener('pointerdown', this._dragHandlers.onPointerDown);
        window.removeEventListener('pointermove', this._dragHandlers.onPointerMove);
        window.removeEventListener('pointerup', this._dragHandlers.onPointerUp);
      }
      this.container.innerHTML = '';
    }
  }

  window.DomeGallery = DomeGallery;

  document.addEventListener('DOMContentLoaded', () => {
    const wrap = document.getElementById('dome-gallery-wrap');
    if (wrap) {
      wrap._domeGallery = new DomeGallery(wrap, {
        grayscale: true,
        fit: 0.5,
        segments: 35
      });
    }
  });
})();