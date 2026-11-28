/* ==========================================================================
   MagnetLines — Vanilla JS (converted from React Bits MagnetLines component)
   WebGL2 instanced magnetic field lines background with cursor & pulse physics
   ========================================================================== */

(function () {
  'use strict';

  var VERTEX = [
    '#version 300 es',
    'layout(location = 0) in vec2 aCorner;',
    'layout(location = 1) in vec2 aCenter;',
    'layout(location = 2) in vec4 aState;',
    'uniform mat3 uView;',
    'uniform vec2 uCanvas;',
    'uniform vec2 uOffset;',
    'uniform vec2 uLine;',
    'uniform float uStretch;',
    'uniform float uHead;',
    'uniform float uPad;',
    'uniform float uFar;',
    'out vec2 vLocal;',
    'out vec2 vHalf;',
    'out float vEmphasis;',
    'out float vFlash;',
    'out float vAngle;',
    'out float vShown;',
    'void main() {',
    '  float angle = aState.x;',
    '  float emphasis = aState.y;',
    '  float halfLength = uLine.x * (1.0 + uStretch * emphasis);',
    '  float halfWidth = uLine.y;',
    '  vec2 extent = vec2(halfLength + uPad, max(halfWidth, uHead * halfLength) + uPad);',
    '  vec2 local = aCorner * extent;',
    '  vec2 axis = vec2(cos(angle), sin(angle));',
    '  vec2 point = aCenter + axis * local.x + vec2(-axis.y, axis.x) * local.y;',
    '  vec3 screen = uView * vec3(point, 1.0);',
    '  vec2 scale = vec2(2.0 / uCanvas.x, -2.0 / uCanvas.y);',
    '  vec2 shift = vec2(-1.0 + 2.0 * uOffset.x / uCanvas.x, 1.0 - 2.0 * uOffset.y / uCanvas.y);',
    '  gl_Position = vec4(screen.xy * scale + shift * screen.z, 0.0, screen.z);',
    '  float depth = (uView * vec3(aCenter, 1.0)).z;',
    '  vLocal = local;',
    '  vHalf = vec2(halfLength, halfWidth);',
    '  vEmphasis = emphasis;',
    '  vFlash = aState.z;',
    '  vAngle = angle;',
    '  vShown = aState.w * (1.0 - smoothstep(uFar * 0.45, uFar, depth));',
    '}'
  ].join('\n');

  var FRAGMENT = [
    '#version 300 es',
    'precision highp float;',
    'in vec2 vLocal;',
    'in vec2 vHalf;',
    'in float vEmphasis;',
    'in float vFlash;',
    'in float vAngle;',
    'in float vShown;',
    'out vec4 fragColor;',
    'uniform vec3 uColor;',
    'uniform vec3 uAccent;',
    'uniform float uAccentMix;',
    'uniform float uOpacity;',
    'uniform float uFade;',
    'uniform int uShape;',
    'uniform float uHead;',
    'uniform float uRainbow;',
    'uniform float uTone;',
    'uniform float uPeriod;',
    'uniform vec2 uCanvas;',
    'uniform vec2 uOffset;',
    'uniform vec2 uPixels;',
    'uniform vec2 uEdge;',
    '',
    'float ndot(vec2 a, vec2 b) {',
    '  return a.x * b.x - a.y * b.y;',
    '}',
    '',
    'float rhombus(vec2 p, vec2 b) {',
    '  p = abs(p);',
    '  float h = clamp(ndot(b - 2.0 * p, b) / dot(b, b), -1.0, 1.0);',
    '  float d = length(p - 0.5 * b * vec2(1.0 - h, 1.0 + h));',
    '  return d * sign(p.x * b.y + p.y * b.x - b.x * b.y);',
    '}',
    '',
    'float triangle(vec2 p, vec2 q) {',
    '  p.x = abs(p.x);',
    '  vec2 a = p - q * clamp(dot(p, q) / dot(q, q), 0.0, 1.0);',
    '  vec2 b = p - q * vec2(clamp(p.x / q.x, 0.0, 1.0), 1.0);',
    '  float s = -sign(q.y);',
    '  vec2 d = min(vec2(dot(a, a), s * (p.x * q.y - p.y * q.x)), vec2(dot(b, b), s * (p.y - q.y)));',
    '  return -sqrt(d.x) * sign(d.y);',
    '}',
    '',
    'float capsule(vec2 p, float from, float to, float radius) {',
    '  float x = clamp(p.x, from, to);',
    '  return length(vec2(p.x - x, p.y)) - radius;',
    '}',
    '',
    'float feather(float distance, float zone) {',
    '  if (zone <= 0.0) return 1.0;',
    '  float t = clamp(distance / zone, 0.0, 1.0);',
    '  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);',
    '}',
    '',
    'vec3 spectrum(float hue, float tone) {',
    '  vec3 k = clamp(abs(fract(hue + vec3(0.0, 2.0, 1.0) / 3.0) * 6.0 - 3.0) - 1.0, 0.0, 1.0);',
    '  k = k * k * (3.0 - 2.0 * k);',
    '  float chroma = (1.0 - abs(2.0 * tone - 1.0)) * 0.92;',
    '  return tone + chroma * (k - 0.5);',
    '}',
    '',
    'void main() {',
    '  vec2 p = vLocal;',
    '  float aa = max(length(fwidth(p)) * 0.7071, 0.0001);',
    '  float halfWidth = max(vHalf.y, aa * 0.5);',
    '  float thin = vHalf.y / halfWidth;',
    '  float halfLength = max(vHalf.x, halfWidth);',
    '  float d;',
    '  if (uShape == 1) {',
    '    float head = min(halfLength * 0.9, max(halfWidth * 4.5, halfLength * 0.55));',
    '    float wing = max(uHead * halfLength, halfWidth * 2.2);',
    '    float shaft = capsule(p, -halfLength + halfWidth, halfLength - head * 0.6, halfWidth);',
    '    float tip = triangle(vec2(p.y, halfLength - p.x), vec2(wing, head));',
    '    d = min(shaft, tip);',
    '  } else if (uShape == 2) {',
    '    d = rhombus(p, vec2(halfLength, max(uHead * halfLength, halfWidth)));',
    '  } else {',
    '    d = capsule(p, -halfLength + halfWidth, halfLength - halfWidth, halfWidth);',
    '  }',
    '  float coverage = clamp(0.5 - d / aa, 0.0, 1.0) * thin;',
    '  if (coverage <= 0.0) discard;',
    '',
    '  float emphasis = clamp(vEmphasis + vFlash, 0.0, 1.0);',
    '  vec3 color = mix(uColor, uAccent, uAccentMix * emphasis);',
    '  if (uShape == 2) {',
    '    float north = smoothstep(-aa, aa, p.x);',
    '    color = mix(uColor, uAccent, north);',
    '  }',
    '  if (uRainbow > 0.5) {',
    '    float hue = fract(vAngle / uPeriod);',
    '    vec3 tint = spectrum(hue, uTone);',
    '    color = uShape == 2 ? mix(tint, uColor, 1.0 - smoothstep(-aa, aa, p.x)) : tint;',
    '  }',
    '  float alpha = uOpacity * mix(1.0 - uFade, 1.0, clamp(vEmphasis, 0.0, 1.0));',
    '  alpha = clamp(alpha + vFlash * 0.6, 0.0, 1.0) * coverage * vShown;',
    '  vec2 point = vec2(gl_FragCoord.x, uPixels.y - gl_FragCoord.y) * (uCanvas / uPixels) - uOffset;',
    '  vec2 inside = min(point, uCanvas - 2.0 * uOffset - point);',
    '  alpha *= feather(inside.x, uEdge.x) * feather(inside.y, uEdge.y);',
    '  fragColor = vec4(color * alpha, alpha);',
    '}'
  ].join('\n');

  var MODES = ['orbit', 'attract', 'spiral', 'dipole'];
  var SHAPES = { line: 0, arrow: 1, needle: 2 };
  var TAU = Math.PI * 2;
  var PULSE_SPEED = 520;
  var PULSE_SPIN = 0.34;
  var INTRO_SPEED = 700;
  var INTRO_TIME = 1.1;
  var INTRO_SPIN = 0.65;
  var FAR = 4;
  var MAX_LINES = 30000;

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function smootherstep(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  function wrap(value, period) {
    var half = period / 2;
    return ((((value + half) % period) + period) % period) - half;
  }

  function seedFor(column, row) {
    var hash = Math.imul(column + 40503, 2246822519) ^ Math.imul(row + 9973, 3266489917);
    hash = Math.imul(hash ^ (hash >>> 15), 668265263);
    hash = Math.imul(hash ^ (hash >>> 13), 374761393);
    return (((hash ^ (hash >>> 16)) >>> 0) / 4294967296) * 2 - 1;
  }

  function parseColor(value) {
    var text = String(value || '').trim();
    var hex = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text);
    if (hex) {
      var full = hex[1].length === 3 ? hex[1].replace(/./g, function (d) { return d + d; }) : hex[1];
      return [0, 2, 4].map(function (i) { return parseInt(full.slice(i, i + 2), 16) / 255; });
    }
    var rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(text);
    if (rgb) {
      return [rgb[1], rgb[2], rgb[3]].map(function (c) { return clamp(parseFloat(c) / 255, 0, 1); });
    }
    if (typeof document !== 'undefined') {
      var context = document.createElement('canvas').getContext('2d');
      if (context) {
        context.fillStyle = '#000000';
        context.fillStyle = text;
        var normal = String(context.fillStyle);
        if (normal !== '#000000' || /^(#0{3}|#0{6}|black)$/i.test(text)) return parseColor(normal);
      }
    }
    return [0.94, 0.94, 0.94];
  }

  function lightness(rgb) {
    return (Math.max.apply(null, rgb) + Math.min.apply(null, rgb)) / 2;
  }

  function compile(gl, type, source) {
    var shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  }

  function link(gl) {
    var vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
    var fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    var program = vertex && fragment ? gl.createProgram() : null;
    if (!vertex || !fragment || !program) {
      if (vertex) gl.deleteShader(vertex);
      if (fragment) gl.deleteShader(fragment);
      return null;
    }
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    return { program: program, vertex: vertex, fragment: fragment };
  }

  function finish(gl, linking) {
    var program = linking.program;
    var vertex = linking.vertex;
    var fragment = linking.fragment;
    var linked = gl.getProgramParameter(program, gl.LINK_STATUS);
    if (!linked) {
      var compiled = true;
      var shaders = [vertex, fragment];
      for (var s = 0; s < shaders.length; s++) {
        if (gl.getShaderParameter(shaders[s], gl.COMPILE_STATUS)) continue;
        console.error(gl.getShaderInfoLog(shaders[s]));
        compiled = false;
      }
      if (compiled) console.error(gl.getProgramInfoLog(program));
    }
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!linked) {
      gl.deleteProgram(program);
      return null;
    }
    var uniforms = {};
    var count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < count; i++) {
      var info = gl.getActiveUniform(program, i);
      if (info) uniforms[info.name] = gl.getUniformLocation(program, info.name);
    }
    return { program: program, uniforms: uniforms };
  }

  function retire(gl, parallel, linking) {
    if (parallel && gl.getProgramParameter(linking.program, parallel.COMPLETION_STATUS_KHR) === false) {
      requestAnimationFrame(function () { retire(gl, parallel, linking); });
      return;
    }
    gl.deleteShader(linking.vertex);
    gl.deleteShader(linking.fragment);
    gl.deleteProgram(linking.program);
  }

  function multiply(a, b) {
    var out = [];
    for (var r = 0; r < 3; r++) {
      for (var c = 0; c < 3; c++) {
        out.push(a[r * 3] * b[c] + a[r * 3 + 1] * b[c + 3] + a[r * 3 + 2] * b[c + 6]);
      }
    }
    return out;
  }

  function invert(m) {
    var a = m[0], b = m[1], c = m[2], d = m[3], e = m[4], f = m[5], g = m[6], h = m[7], i = m[8];
    var A = e * i - f * h;
    var B = f * g - d * i;
    var C = d * h - e * g;
    var det = a * A + b * B + c * C;
    return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map(
      function (v) { return v / det; }
    );
  }

  function apply(m, x, y) {
    var w = m[6] * x + m[7] * y + m[8];
    return [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w, w];
  }

  function viewFor(tiltX, tiltY, width, height, fill) {
    var ax = (tiltX * Math.PI) / 180;
    var ay = (tiltY * Math.PI) / 180;
    var depth = Math.max(width, height) * 1.25;
    var tilt = [
      Math.cos(ay), 0, 0,
      Math.sin(ax) * Math.sin(ay), Math.cos(ax), 0,
      (Math.sin(ay) * Math.cos(ax)) / depth, -Math.sin(ax) / depth, 1
    ];
    if (fill) {
      var forward = multiply([1, 0, width / 2, 0, 1, height / 2, 0, 0, 1], tilt);
      return { forward: forward, inverse: invert(forward), minScale: 1, maxScale: 1 };
    }
    var corners = [
      [-width / 2, -height / 2],
      [width / 2, -height / 2],
      [width / 2, height / 2],
      [-width / 2, height / 2]
    ].map(function (pt) { return apply(tilt, pt[0], pt[1]); });
    var xs = corners.map(function (pt) { return pt[0]; });
    var ys = corners.map(function (pt) { return pt[1]; });
    var spanX = Math.max.apply(null, xs) - Math.min.apply(null, xs);
    var spanY = Math.max.apply(null, ys) - Math.min.apply(null, ys);
    var fit = Math.min(1, width / Math.max(1, spanX), height / Math.max(1, spanY));
    var midX = (Math.max.apply(null, xs) + Math.min.apply(null, xs)) / 2;
    var midY = (Math.max.apply(null, ys) + Math.min.apply(null, ys)) / 2;
    var place = [fit, 0, width / 2 - midX * fit, 0, fit, height / 2 - midY * fit, 0, 0, 1];
    var fwd = multiply(place, tilt);
    var scales = corners.map(function (pt) { return fit / Math.abs(pt[2]); });
    return {
      forward: fwd,
      inverse: invert(fwd),
      minScale: Math.min.apply(null, scales),
      maxScale: Math.max.apply(null, scales)
    };
  }

  function visibleRange(view, width, height, cellX, cellY) {
    var inv = view.inverse;
    var edge = Math.max(cellX, cellY) * 2;
    var corners = [
      [-edge, -edge],
      [width + edge, -edge],
      [width + edge, height + edge],
      [-edge, height + edge]
    ];
    function depthOf(pt) {
      return inv[6] * pt[0] + inv[7] * pt[1] + inv[8] - 1 / FAR;
    }
    var hull = [];
    for (var i = 0; i < corners.length; i++) {
      var from = corners[i];
      var to = corners[(i + 1) % corners.length];
      var a = depthOf(from);
      var b = depthOf(to);
      if (a >= 0) hull.push(from);
      if ((a >= 0) !== (b >= 0)) {
        var t = a / (a - b);
        hull.push([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]);
      }
    }
    if (hull.length < 3) return null;
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (var j = 0; j < hull.length; j++) {
      var pt = apply(inv, hull[j][0], hull[j][1]);
      minX = Math.min(minX, pt[0]);
      minY = Math.min(minY, pt[1]);
      maxX = Math.max(maxX, pt[0]);
      maxY = Math.max(maxY, pt[1]);
    }
    return {
      fromColumn: Math.floor((minX + width / 2) / cellX - 0.5) - 1,
      toColumn: Math.ceil((maxX + width / 2) / cellX - 0.5) + 1,
      fromRow: Math.floor((minY + height / 2) / cellY - 0.5) - 1,
      toRow: Math.ceil((maxY + height / 2) / cellY - 0.5) + 1
    };
  }

  function nearestFirst(depths) {
    var total = depths.length;
    var near = Infinity, far = -Infinity;
    for (var i = 0; i < total; i++) {
      near = Math.min(near, depths[i]);
      far = Math.max(far, depths[i]);
    }
    var scale = far > near ? (total - 1) / (far - near) : 0;
    var starts = new Uint32Array(total + 1);
    for (var j = 0; j < total; j++) starts[Math.floor((depths[j] - near) * scale) + 1] += 1;
    for (var k = 0; k < total; k++) starts[k + 1] += starts[k];
    var order = new Uint32Array(total);
    for (var m = 0; m < total; m++) order[starts[Math.floor((depths[m] - near) * scale)]++] = m;
    for (var n = 1; n < total; n++) {
      var item = order[n];
      var depth = depths[item];
      var at = n - 1;
      while (at >= 0 && depths[order[at]] > depth) {
        order[at + 1] = order[at];
        at -= 1;
      }
      order[at + 1] = item;
    }
    return order;
  }

  function getThemeColors() {
    var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      lineColor: isDark ? '#efefef' : '#3a3d42',
      opacity: isDark ? 0.85 : 0.42
    };
  }

  function initMagnetLines(container, options) {
    options = options || {};

    var canvas = document.createElement('canvas');
    canvas.className = 'magnet-lines__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    container.appendChild(canvas);

    var probe = document.createElement('span');
    probe.className = 'magnet-lines__probe';
    probe.setAttribute('aria-hidden', 'true');
    container.appendChild(probe);

    var gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'default'
    });
    var parallel = gl ? gl.getExtension('KHR_parallel_shader_compile') : null;
    var linking = gl ? link(gl) : null;
    var program = gl && linking && !parallel ? finish(gl, linking) : null;
    if (!gl || !linking || (!parallel && !program)) return function () {};

    var reduced = false;
    var themeDefaults = getThemeColors();
    var lineColorStr = options.lineColor != null ? options.lineColor : themeDefaults.lineColor;
    var color = parseColor(lineColorStr);
    var accent = options.accentColor ? parseColor(options.accentColor) : null;
    var shapeName = SHAPES[options.shape] !== undefined ? options.shape : 'line';

    var s = {
      square: Boolean(options.containerSize),
      spacing: Math.max(4, Number(options.spacing) || 30),
      rows: options.rows ? clamp(Math.round(options.rows), 1, 400) : 0,
      columns: options.columns ? clamp(Math.round(options.columns), 1, 400) : 0,
      lineWidth: options.lineWidth != null ? options.lineWidth : 2,
      lineHeight: options.lineHeight != null ? options.lineHeight : 18,
      baseAngle: ((options.baseAngle != null ? options.baseAngle : -10) * Math.PI) / 180,
      mode: MODES.indexOf(options.mode) !== -1 ? options.mode : 'orbit',
      shape: shapeName,
      color: color,
      accent: accent || (shapeName === 'needle' ? parseColor('#f43f5e') : color),
      accentMix: accent ? 1 : 0,
      opacity: options.opacity != null ? options.opacity : themeDefaults.opacity,
      rainbow: Boolean(options.rainbow),
      tone: clamp(lightness(color), 0.42, 0.66),
      radius: Math.max(1, options.radius != null ? options.radius : 200),
      fade: clamp(options.fade != null ? options.fade : 0.65, 0, 1),
      edgeFade: clamp(options.edgeFade != null ? options.edgeFade : 0, 0, 1),
      stretch: clamp(options.stretch != null ? options.stretch : 0.4, 0, 2),
      reach: Math.max(0, options.reach != null ? options.reach : 0),
      scatter: clamp(options.scatter != null ? options.scatter : 0, 0, 1),
      inertia: clamp(options.inertia != null ? options.inertia : 0.35, 0, 1),
      bounce: clamp(options.bounce != null ? options.bounce : 0.3, 0, 1),
      ripple: clamp(options.ripple != null ? options.ripple : 0.3, 0, 1),
      clickPulse: options.clickPulse !== false,
      intro: options.intro !== false,
      idle: Boolean(options.idle),
      tiltX: clamp(options.tiltX != null ? options.tiltX : 0, -70, 70),
      tiltY: clamp(options.tiltY != null ? options.tiltY : 0, -70, 70),
      maxRatio: clamp(options.maxDevicePixelRatio != null ? options.maxDevicePixelRatio : 2, 0.5, 3)
    };

    var vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    var cornerBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    var centerBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, centerBuffer);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(1, 1);
    var stateBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, stateBuffer);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(2, 1);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    var field = {
      width: 1,
      height: 1,
      pad: 0,
      ratio: 1,
      view: null,
      length: 20,
      thickness: 2,
      fill: true,
      edgePad: 1,
      minScale: 1,
      maxScale: 1,
      introSpeed: INTRO_SPEED,
      bounds: [0, 0, 0, 0],
      span: [0, 0, 0, 0],
      key: ''
    };
    var pointer = { x: 0, y: 0, vx: 0, vy: 0, time: 0, seen: false, inside: false, away: 0 };
    var target = { x: 0, y: 0, heading: 0 };
    var pulses = [];
    var count = 0;
    var centers = new Float32Array(0);
    var cells = new Int32Array(0);
    var reveal = new Float32Array(0);
    var rests = new Float32Array(0);
    var seeds = new Float32Array(0);
    var angles = new Float32Array(0);
    var speeds = new Float32Array(0);
    var seenX = new Float32Array(0);
    var seenY = new Float32Array(0);
    var pending = new Uint8Array(0);
    var state = new Float32Array(0);
    var introStart = -1;
    var introLive = s.intro && !reduced;
    var raf = 0;
    var last = 0;
    var clock = 0;
    var visible = true;
    var pageVisible = document.visibilityState !== 'hidden';
    var lost = false;
    var dirty = true;

    function measure(value) {
      if (typeof value === 'number') return value;
      probe.style.width = String(value);
      return probe.getBoundingClientRect().width;
    }

    function layout(width, height, view, columnCount, rowCount, tiled) {
      var cellX = width / columnCount;
      var cellY = height / rowCount;
      var range = tiled
        ? visibleRange(view, width, height, cellX, cellY)
        : { fromColumn: 0, toColumn: columnCount - 1, fromRow: 0, toRow: rowCount - 1 };
      var m = view.forward;
      var origin = apply(m, 0, 0);
      var slack = 0.49 * Math.min(cellX, cellY);

      function scan(visit) {
        var seen = 0;
        if (!range) return seen;
        for (var row = range.fromRow; row <= range.toRow; row++) {
          var y = (row + 0.5) * cellY - height / 2;
          for (var column = range.fromColumn; column <= range.toColumn; column++) {
            var x = (column + 0.5) * cellX - width / 2;
            var w = m[6] * x + m[7] * y + m[8];
            var screenX = (m[0] * x + m[1] * y + m[2]) / w;
            var screenY = (m[3] * x + m[4] * y + m[5]) / w;
            if (tiled) {
              if (w <= 0 || w > FAR) continue;
              var margin = slack / w;
              if (screenX < -margin || screenX > width + margin || screenY < -margin || screenY > height + margin)
                continue;
            }
            if (visit) visit(seen, column, row, x, y, w, screenX, screenY);
            seen += 1;
          }
        }
        return seen;
      }

      var available = scan(null);
      var total = Math.min(available, MAX_LINES);
      var slots = null;
      if (available > MAX_LINES) {
        var depths = new Float64Array(available);
        scan(function (seen, column, row, x, y, w) {
          depths[seen] = w;
        });
        var order = nearestFirst(depths);
        slots = new Int32Array(available).fill(-1);
        for (var idx = 0; idx < total; idx++) slots[order[idx]] = idx;
      }

      var firstColumn = field.span[0];
      var firstRow = field.span[1];
      var spanColumns = field.span[2];
      var spanRows = field.span[3];
      var previous = new Int32Array(spanColumns * spanRows);
      for (var i = 0; i < count; i++) {
        previous[(cells[i * 2 + 1] - firstRow) * spanColumns + cells[i * 2] - firstColumn] = i + 1;
      }

      var next = {
        centers: new Float32Array(total * 2),
        cells: new Int32Array(total * 2),
        reveal: new Float32Array(total),
        seeds: new Float32Array(total),
        rests: new Float32Array(total),
        angles: new Float32Array(total),
        speeds: new Float32Array(total),
        seenX: new Float32Array(total),
        seenY: new Float32Array(total),
        pending: new Uint8Array(total)
      };
      var farthest = 0;
      var nearest = Infinity;
      var deepest = 0;
      var bounds = [Infinity, Infinity, -Infinity, -Infinity];
      var span = [Infinity, Infinity, -Infinity, -Infinity];

      scan(function (seen, column, row, x, y, w, screenX, screenY) {
        var index = slots ? slots[seen] : seen;
        if (index < 0) return;
        var distance = Math.hypot(screenX - origin[0], screenY - origin[1]);
        next.centers[index * 2] = x;
        next.centers[index * 2 + 1] = y;
        next.cells[index * 2] = column;
        next.cells[index * 2 + 1] = row;
        next.reveal[index] = distance;
        next.seeds[index] = seedFor(column, row);
        farthest = Math.max(farthest, distance);
        nearest = Math.min(nearest, w);
        deepest = Math.max(deepest, w);
        bounds[0] = Math.min(bounds[0], x);
        bounds[1] = Math.min(bounds[1], y);
        bounds[2] = Math.max(bounds[2], x);
        bounds[3] = Math.max(bounds[3], y);
        span[0] = Math.min(span[0], column);
        span[1] = Math.min(span[1], row);
        span[2] = Math.max(span[2], column);
        span[3] = Math.max(span[3], row);
        var u = column - firstColumn;
        var v = row - firstRow;
        var old = u >= 0 && u < spanColumns && v >= 0 && v < spanRows ? previous[v * spanColumns + u] - 1 : -1;
        if (old < 0) {
          next.pending[index] = 1;
          return;
        }
        next.angles[index] = angles[old];
        next.speeds[index] = speeds[old];
        next.seenX[index] = seenX[old];
        next.seenY[index] = seenY[old];
      });

      count = total;
      centers = next.centers;
      cells = next.cells;
      reveal = next.reveal;
      seeds = next.seeds;
      rests = next.rests;
      angles = next.angles;
      speeds = next.speeds;
      seenX = next.seenX;
      seenY = next.seenY;
      pending = next.pending;
      state = new Float32Array(total * 4);
      field.introSpeed = Math.max(INTRO_SPEED, farthest / INTRO_TIME);
      field.bounds = total ? bounds : [0, 0, 0, 0];
      field.span = total ? [span[0], span[1], span[2] - span[0] + 1, span[3] - span[1] + 1] : [0, 0, 0, 0];
      field.minScale = total ? 1 / deepest : 1;
      field.maxScale = total ? 1 / nearest : 1;
      gl.bindBuffer(gl.ARRAY_BUFFER, centerBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, centers, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, stateBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, state.byteLength || 16, gl.DYNAMIC_DRAW);
    }

    function rebuild() {
      var rect = container.getBoundingClientRect();
      var width = Math.max(1, rect.width);
      var height = Math.max(1, rect.height);
      var length = Math.max(1, measure(s.lineHeight));
      var thickness = Math.max(0.25, measure(s.lineWidth));
      var fill = !s.square;
      var tiled = fill && (s.tiltX !== 0 || s.tiltY !== 0);
      var view = viewFor(s.tiltX, s.tiltY, width, height, fill);
      var ratio = Math.min(window.devicePixelRatio || 1, s.maxRatio);

      var columnCount = Math.max(1, Math.round(s.columns || (s.rows ? (s.rows * width) / height : width / s.spacing)));
      var rowCount = Math.max(1, Math.round(s.rows || (s.columns ? (s.columns * height) / width : height / s.spacing)));
      if (columnCount * rowCount > MAX_LINES) {
        var shrink = Math.sqrt((columnCount * rowCount) / MAX_LINES);
        columnCount = Math.max(1, Math.floor(columnCount / shrink));
        rowCount = Math.max(1, Math.floor(rowCount / shrink));
      }

      var key = [
        fill,
        columnCount,
        rowCount,
        width.toFixed(1),
        height.toFixed(1),
        tiled ? s.tiltX + ',' + s.tiltY : ''
      ].join('|');
      if (key !== field.key) {
        field.key = key;
        layout(width, height, view, columnCount, rowCount, tiled);
      }

      var minScale = fill ? field.minScale : view.minScale;
      var maxScale = fill ? field.maxScale : view.maxScale;
      var pad = fill ? 0 : Math.ceil((length * (1 + s.stretch) + thickness * 2) * Math.max(1, maxScale) + 8);
      var canvasWidth = width + pad * 2;
      var canvasHeight = height + pad * 2;
      canvas.style.left = -pad + 'px';
      canvas.style.top = -pad + 'px';
      canvas.style.width = canvasWidth + 'px';
      canvas.style.height = canvasHeight + 'px';
      var pixelWidth = Math.max(1, Math.round(canvasWidth * ratio));
      var pixelHeight = Math.max(1, Math.round(canvasHeight * ratio));
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      field.width = width;
      field.height = height;
      field.pad = pad;
      field.ratio = ratio;
      field.view = view;
      field.length = length;
      field.thickness = thickness;
      field.fill = fill;
      field.edgePad = 2 / (ratio * Math.max(0.05, minScale));
    }

    function fieldAngle(index, px, py) {
      var dx = px - centers[index * 2];
      var dy = py - centers[index * 2 + 1];
      if (s.mode === 'dipole') {
        var distance = Math.hypot(dx, dy) || 1;
        var rx = -dx / distance;
        var ry = -dy / distance;
        var mx = Math.cos(target.heading);
        var my = Math.sin(target.heading);
        var dot = mx * rx + my * ry;
        return Math.atan2(3 * dot * ry - my, 3 * dot * rx - mx);
      }
      var toward = Math.atan2(dy, dx);
      if (s.mode === 'attract') return toward;
      if (s.mode === 'spiral') return toward + Math.PI / 4;
      return toward + Math.PI / 2;
    }

    function frame(now) {
      raf = 0;
      if (lost) return;
      if (!program) {
        if (!parallel || gl.isContextLost()) return;
        if (!gl.getProgramParameter(linking.program, parallel.COMPLETION_STATUS_KHR)) {
          last = Math.max(last, now);
          if (visible && pageVisible) raf = requestAnimationFrame(frame);
          return;
        }
        program = finish(gl, linking);
        if (!program) {
          lost = true;
          return;
        }
      }

      var dt = clamp((now - last) / 1000 || 0, 0, 0.05);
      last = Math.max(last, now);
      clock += dt;
      if (dirty) rebuild();
      dirty = false;

      var period = s.shape === 'line' ? Math.PI : TAU;
      var spread = s.scatter * Math.PI * 0.5;
      for (var r = 0; r < count; r++) rests[r] = s.baseAngle + Math.PI / 2 + seeds[r] * spread;

      var wandering = s.idle && !reduced && (!pointer.seen || pointer.away > 1.2);
      if (pointer.seen && !pointer.inside) pointer.away += dt;
      var px = pointer.seen ? pointer.x : 0;
      var py = pointer.seen ? pointer.y : 0;
      if (wandering) {
        var amount = Math.min(field.width, field.height) * 0.32;
        px = Math.cos(clock * 0.37) * amount + Math.sin(clock * 0.21) * amount * 0.35;
        py = Math.sin(clock * 0.53 + 1.3) * amount * 0.8;
      }
      var follow = 1 - Math.exp(-dt / (pointer.seen && !wandering ? 0.035 : 0.6));
      target.x += (px - target.x) * follow;
      target.y += (py - target.y) * follow;
      var speed = Math.hypot(pointer.vx, pointer.vy);
      if (speed > 40) {
        var turn = wrap(Math.atan2(pointer.vy, pointer.vx) - target.heading, TAU);
        target.heading += turn * (1 - Math.exp(-dt / 0.25));
      }
      pointer.vx *= Math.exp(-dt / 0.12);
      pointer.vy *= Math.exp(-dt / 0.12);

      if (introLive && introStart < 0) introStart = clock;
      var introTime = introLive ? clock - introStart : Infinity;
      var introBusy = false;

      var stiffness = s.inertia <= 0 || reduced ? 0 : Math.pow(6 + 42 * Math.pow(1 - s.inertia, 2), 2);
      var damping = stiffness ? 2 * Math.sqrt(stiffness) * (1 - 0.75 * s.bounce) : 0;
      var steps = stiffness ? Math.max(1, Math.ceil(dt / (1 / 240))) : 0;
      var h = steps ? dt / steps : 0;
      var lag = reduced ? 0 : s.ripple / 900;
      var radius = s.radius;
      var reachIn = s.reach * 0.55;
      var reachOut = s.reach;

      for (var i = pulses.length - 1; i >= 0; i--) {
        var age = clock - pulses[i].start;
        if (age > pulses[i].life) pulses.splice(i, 1);
      }

      var moving = false;
      for (var index = 0; index < count; index++) {
        var cx = centers[index * 2];
        var cy = centers[index * 2 + 1];
        var born = pending[index] === 1;
        if (born) {
          seenX[index] = target.x;
          seenY[index] = target.y;
        } else {
          var distance = Math.hypot(target.x - cx, target.y - cy);
          var tau = lag * distance;
          var k = tau > 0 ? 1 - Math.exp(-dt / tau) : 1;
          seenX[index] += (target.x - seenX[index]) * k;
          seenY[index] += (target.y - seenY[index]) * k;
          if (Math.abs(target.x - seenX[index]) + Math.abs(target.y - seenY[index]) > 0.05) moving = true;
        }
        var sx = seenX[index];
        var sy = seenY[index];
        var near = Math.hypot(sx - cx, sy - cy);
        var goal = fieldAngle(index, sx, sy);
        var rest = rests[index];
        if (reachOut > 0) {
          var t = clamp((reachOut - near) / Math.max(1, reachOut - reachIn), 0, 1);
          goal = rest + wrap(goal - rest, period) * smootherstep(t);
        }
        var shown = 1;
        if (introLive) {
          var local = (introTime - reveal[index] / field.introSpeed) / INTRO_SPIN;
          var progress = smootherstep(clamp(local, 0, 1));
          if (local < 1) introBusy = true;
          goal = rest + wrap(goal - rest, period) * progress;
          shown = clamp(local * 2.5, 0, 1);
        }
        if (born) {
          angles[index] = introLive ? rest : goal;
          speeds[index] = 0;
          pending[index] = 0;
        } else if (!stiffness) {
          angles[index] = angles[index] + wrap(goal - angles[index], period);
          speeds[index] = 0;
        } else {
          var angle = angles[index];
          var velocity = speeds[index];
          for (var step = 0; step < steps; step++) {
            velocity += (stiffness * wrap(goal - angle, period) - damping * velocity) * h;
            angle += velocity * h;
          }
          if (Math.abs(velocity) < 0.002 && Math.abs(wrap(goal - angle, period)) < 0.0005) {
            angle += wrap(goal - angle, period);
            velocity = 0;
          } else moving = true;
          if (angle > 40 || angle < -40) angle = wrap(angle, TAU);
          angles[index] = angle;
          speeds[index] = velocity;
        }

        var spin = 0;
        var flash = 0;
        for (var p = 0; p < pulses.length; p++) {
          var pulse = pulses[p];
          var travelled = (clock - pulse.start) * PULSE_SPEED;
          var gap = Math.hypot(cx - pulse.x, cy - pulse.y);
          var localPulse = (travelled - gap) / (PULSE_SPEED * PULSE_SPIN);
          if (localPulse > 0 && localPulse < 1) spin += smootherstep(localPulse) * period;
          var band = (travelled - gap - PULSE_SPEED * PULSE_SPIN * 0.5) / 60;
          flash += Math.exp(-band * band) * Math.max(0, 1 - (clock - pulse.start) / pulse.life);
        }

        var emphasis = Math.exp(-(near * near) / (radius * radius)) * shown;
        state[index * 4] = angles[index] + spin;
        state[index * 4 + 1] = emphasis;
        state[index * 4 + 2] = Math.min(1, flash * 0.9) * shown;
        state[index * 4 + 3] = shown;
      }
      if (introLive && !introBusy && clock - introStart > 0.2) introLive = false;
      if (Math.abs(px - target.x) + Math.abs(py - target.y) > 0.05) moving = true;

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (count && field.view) {
        var u = program.uniforms;
        gl.useProgram(program.program);
        gl.uniformMatrix3fv(u.uView, true, field.view.forward);
        gl.uniform2f(u.uCanvas, field.width + field.pad * 2, field.height + field.pad * 2);
        gl.uniform2f(u.uOffset, field.pad, field.pad);
        gl.uniform2f(u.uLine, field.length / 2, field.thickness / 2);
        gl.uniform1f(u.uStretch, s.stretch);
        gl.uniform1f(u.uHead, s.shape === 'needle' ? 0.16 : s.shape === 'arrow' ? 0.32 : 0);
        gl.uniform1f(u.uPad, field.edgePad);
        gl.uniform1f(u.uFar, field.fill ? FAR : 1e6);
        gl.uniform3fv(u.uColor, s.color);
        gl.uniform3fv(u.uAccent, s.accent);
        gl.uniform1f(u.uAccentMix, s.accentMix);
        gl.uniform1f(u.uOpacity, s.opacity);
        gl.uniform1f(u.uFade, s.fade);
        gl.uniform1i(u.uShape, SHAPES[s.shape]);
        gl.uniform1f(u.uRainbow, s.rainbow ? 1 : 0);
        gl.uniform1f(u.uTone, s.tone);
        gl.uniform1f(u.uPeriod, period);
        gl.uniform2f(u.uPixels, canvas.width, canvas.height);
        gl.uniform2f(u.uEdge, s.edgeFade * 0.34 * field.width, s.edgeFade * 0.44 * field.height);
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, stateBuffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, state);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
      }

      var busy = moving || introLive || pulses.length > 0 || wandering;
      if (busy && visible && pageVisible) raf = requestAnimationFrame(frame);
    }

    function wake() {
      if (raf || lost || !visible || !pageVisible) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    function toPlane(clientX, clientY) {
      if (!field.view) return null;
      var rect = container.getBoundingClientRect();
      var res = apply(field.view.inverse, clientX - rect.left, clientY - rect.top);
      var x = res[0], y = res[1], w = res[2];
      if (w <= 0) return null;
      var inside = clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
      return { x: x, y: y, inside: inside };
    }

    function onPointerMove(event) {
      var spot = toPlane(event.clientX, event.clientY);
      if (!spot) return;
      var now = performance.now();
      var dt = Math.max(1, now - pointer.time) / 1000;
      if (pointer.seen && dt < 0.2) {
        pointer.vx = pointer.vx * 0.6 + ((spot.x - pointer.x) / dt) * 0.4;
        pointer.vy = pointer.vy * 0.6 + ((spot.y - pointer.y) / dt) * 0.4;
      }
      pointer.time = now;
      pointer.x = spot.x;
      pointer.y = spot.y;
      pointer.seen = true;
      pointer.inside = spot.inside;
      if (spot.inside) pointer.away = 0;
      wake();
    }

    function onPointerDown(event) {
      onPointerMove(event);
      if (!s.clickPulse || reduced || !count) return;
      var spot = toPlane(event.clientX, event.clientY);
      if (!spot) return;
      var inside = field.fill
        ? spot.inside
        : Math.abs(spot.x) <= field.width / 2 && Math.abs(spot.y) <= field.height / 2;
      if (!inside) return;
      var minX = field.bounds[0], minY = field.bounds[1], maxX = field.bounds[2], maxY = field.bounds[3];
      var farthest = Math.max(
        Math.hypot(spot.x - minX, spot.y - minY),
        Math.hypot(spot.x - maxX, spot.y - minY),
        Math.hypot(spot.x - minX, spot.y - maxY),
        Math.hypot(spot.x - maxX, spot.y - maxY)
      );
      pulses.push({
        x: spot.x,
        y: spot.y,
        start: clock,
        life: Math.min(6, farthest / PULSE_SPEED + PULSE_SPIN + 0.1)
      });
      if (pulses.length > 6) pulses.shift();
      wake();
    }

    function onLeave() {
      pointer.inside = false;
      wake();
    }

    function onLost(event) {
      event.preventDefault();
      lost = true;
      cancelAnimationFrame(raf);
      raf = 0;
    }

    function onResize() {
      dirty = true;
      wake();
    }

    function onVisibility() {
      pageVisible = document.visibilityState !== 'hidden';
      wake();
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('resize', onResize);
    document.documentElement.addEventListener('pointerleave', onLeave);
    document.addEventListener('visibilitychange', onVisibility);
    canvas.addEventListener('webglcontextlost', onLost);

    var resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    var intersection = new IntersectionObserver(function (entries) {
      visible = entries.some(function (entry) { return entry.isIntersecting; });
      wake();
    });
    intersection.observe(container);

    var themeObserver = new MutationObserver(function (mutations) {
      for (var i = 0; i < mutations.length; i++) {
        if (mutations[i].attributeName === 'data-theme') {
          var nextTheme = getThemeColors();
          if (options.lineColor == null) {
            s.color = parseColor(nextTheme.lineColor);
            if (!options.accentColor && s.shape !== 'needle') s.accent = s.color;
            s.tone = clamp(lightness(s.color), 0.42, 0.66);
          }
          if (options.opacity == null) s.opacity = nextTheme.opacity;
          dirty = true;
          wake();
          break;
        }
      }
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    wake();

    return function destroy() {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersection.disconnect();
      themeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', onResize);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onLost);
      if (!gl.isContextLost()) {
        gl.deleteBuffer(cornerBuffer);
        gl.deleteBuffer(centerBuffer);
        gl.deleteBuffer(stateBuffer);
        gl.deleteVertexArray(vao);
        if (!canvas.isConnected) {
          var ext = gl.getExtension('WEBGL_lose_context');
          if (ext) ext.loseContext();
        } else if (!lost) {
          retire(gl, parallel, linking);
        }
      }
    };
  }

  function boot() {
    var container = document.getElementById('magnet-lines-bg');
    if (!container) return;

    var testCanvas = document.createElement('canvas');
    if (!testCanvas.getContext('webgl2')) return;

    initMagnetLines(container, {
      spacing: 30,
      lineWidth: 2,
      lineHeight: 18,
      mode: 'orbit',
      shape: 'line',
      radius: 200,
      fade: 0.65
    });
  }

  window.initMagnetLines = initMagnetLines;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
