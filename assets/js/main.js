(function () {
  'use strict';

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Mobile nav toggle + auto-close on link selection
  var header = document.querySelector('.site-header');
  var toggle = document.querySelector('.nav-toggle');
  if (header && toggle) {
    toggle.addEventListener('click', function () {
      var open = header.classList.toggle('nav-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    header.querySelectorAll('.nav-link').forEach(function (link) {
      link.addEventListener('click', function () {
        if (header.classList.contains('nav-open')) {
          header.classList.remove('nav-open');
          toggle.setAttribute('aria-expanded', 'false');
        }
      });
    });
  }

  // Platform install tabs (click + WAI-ARIA Left/Right keyboard navigation)
  var tabButtons = Array.prototype.slice.call(document.querySelectorAll('.tab-btn'));
  var activateTab = function (btn) {
    var targetId = btn.getAttribute('data-tab');
    tabButtons.forEach(function (b) {
      var active = b === btn;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    document.querySelectorAll('.tab-panel').forEach(function (panel) {
      panel.classList.toggle('active', panel.id === targetId);
    });
  };
  tabButtons.forEach(function (btn, idx) {
    btn.addEventListener('click', function () { activateTab(btn); });
    btn.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
        ev.preventDefault();
        var nextIdx = (idx + (ev.key === 'ArrowRight' ? 1 : -1) + tabButtons.length) % tabButtons.length;
        activateTab(tabButtons[nextIdx]);
        tabButtons[nextIdx].focus();
      }
    });
  });

  // Copy-to-clipboard buttons
  document.querySelectorAll('.code-block').forEach(function (block) {
    var btn = block.querySelector('.copy-btn');
    var code = block.querySelector('pre code');
    if (!btn || !code) return;
    btn.addEventListener('click', function () {
      var text = code.textContent || '';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          btn.textContent = 'Copied';
          btn.classList.add('copied');
          setTimeout(function () {
            btn.textContent = 'Copy';
            btn.classList.remove('copied');
          }, 1800);
        });
      }
    });
  });

  // Wiki live search & scroll-spy TOC
  var searchInput = document.getElementById('wiki-search');
  var searchMeta = document.getElementById('wiki-search-meta');
  var emptyState = document.getElementById('wiki-empty');
  var articles = Array.prototype.slice.call(document.querySelectorAll('.wiki-article'));
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.wiki-toc a'));

  if (searchInput && articles.length > 0) {
    searchInput.addEventListener('input', function () {
      var q = searchInput.value.trim().toLowerCase();
      var shown = 0;
      articles.forEach(function (art) {
        var match = !q || art.textContent.toLowerCase().indexOf(q) !== -1;
        art.classList.toggle('hidden-by-search', !match);
        if (match) shown++;
      });
      if (searchMeta) {
        searchMeta.textContent = q
          ? ('// ' + shown + ' / ' + articles.length + ' SECTORS MATCH')
          : '';
      }
      if (emptyState) {
        emptyState.style.display = (q && shown === 0) ? 'block' : 'none';
      }
    });
  }

  if (tocLinks.length > 0 && articles.length > 0 && 'IntersectionObserver' in window) {
    var linkById = {};
    tocLinks.forEach(function (a) {
      var href = a.getAttribute('href') || '';
      if (href.charAt(0) === '#') linkById[href.slice(1)] = a;
    });

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && linkById[entry.target.id]) {
          tocLinks.forEach(function (a) { a.classList.remove('active'); });
          linkById[entry.target.id].classList.add('active');
        }
      });
    }, { rootMargin: '-18% 0px -70% 0px', threshold: 0.01 });

    articles.forEach(function (art) { observer.observe(art); });
  }

  // Subtle optical vortex particle canvas (inspired by PyrolinkVR vortex.frag)
  var canvas = document.getElementById('neural-canvas');
  if (canvas && canvas.getContext && !prefersReduced) {
    var ctx = canvas.getContext('2d');
    var cw = 0, ch = 0, rafId = 0;
    var streaks = [];
    var STREAK_COUNT = 34;

    var resize = function () {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      cw = window.innerWidth;
      ch = window.innerHeight;
      canvas.width = Math.floor(cw * dpr);
      canvas.height = Math.floor(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    var makeStreak = function (randomZ) {
      var palette = ['#00e5ff', '#22d3ee', '#d946ef', '#e879f9', '#fbbf24'];
      return {
        angle: Math.random() * Math.PI * 2,
        z: randomZ ? Math.random() : 0.98 + Math.random() * 0.02,
        speed: 0.0012 + Math.random() * 0.0022,
        color: palette[Math.floor(Math.random() * palette.length)]
      };
    };

    for (var i = 0; i < STREAK_COUNT; i++) streaks.push(makeStreak(true));
    resize();
    window.addEventListener('resize', resize);

    var frame = function () {
      ctx.clearRect(0, 0, cw, ch);
      var cx = cw * 0.5;
      var cy = ch * 0.34;
      var maxR = Math.hypot(cw, ch) * 0.65;

      for (var j = 0; j < streaks.length; j++) {
        var s = streaks[j];
        var prevZ = s.z;
        s.z -= s.speed;
        if (s.z <= 0.06) {
          streaks[j] = makeStreak(false);
          continue;
        }
        var r1 = (1.0 / prevZ) * 42;
        var r2 = (1.0 / s.z) * 42;
        if (r1 > maxR) {
          streaks[j] = makeStreak(false);
          continue;
        }
        var x1 = cx + Math.cos(s.angle) * r1;
        var y1 = cy + Math.sin(s.angle) * r1 * 0.72;
        var x2 = cx + Math.cos(s.angle) * r2;
        var y2 = cy + Math.sin(s.angle) * r2 * 0.72;

        ctx.strokeStyle = s.color;
        ctx.globalAlpha = Math.max(0.03, Math.min(0.32, (1 - s.z) * 0.34));
        ctx.lineWidth = Math.max(0.8, (1 - s.z) * 2.1);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (!rafId) {
        rafId = requestAnimationFrame(frame);
      }
    });
  }

  // Interactive Eye-Tracked Hybrid Foveation Simulator
  var vp = document.getElementById('fov-viewport');
  if (vp) {
    var gazeLabel = document.getElementById('fov-gaze-readout');
    var chromaBtn = document.getElementById('btn-chroma-444');
    var autoBtn = document.getElementById('btn-auto-scan');
    var chromaChip = document.getElementById('fov-chip-chroma');
    var targetX = 50, targetY = 46;
    var curX = 50, curY = 46;
    var autoScan = !prefersReduced;
    var lastUserMove = 0;

    var updateCoords = function (px, py) {
      vp.style.setProperty('--gx', px.toFixed(2) + '%');
      vp.style.setProperty('--gy', py.toFixed(2) + '%');
      if (gazeLabel) {
        var yaw = Math.round((px - 50) * 1.1);
        var pitch = Math.round((50 - py) * 0.9);
        var ys = (yaw >= 0 ? '+' : '') + yaw + '°';
        var ps = (pitch >= 0 ? '+' : '') + pitch + '°';
        gazeLabel.textContent = 'GAZE: ' + ys + ' / ' + ps;
      }
    };

    var setTargetFromEvent = function (ev) {
      var rect = vp.getBoundingClientRect();
      var x = ((ev.clientX - rect.left) / rect.width) * 100;
      var y = ((ev.clientY - rect.top) / rect.height) * 100;
      targetX = Math.max(10, Math.min(90, x));
      targetY = Math.max(14, Math.min(86, y));
      lastUserMove = Date.now();
    };

    vp.addEventListener('pointermove', setTargetFromEvent);
    vp.addEventListener('pointerdown', setTargetFromEvent);

    if (chromaBtn) {
      chromaBtn.addEventListener('click', function () {
        var on = vp.classList.toggle('chroma-444');
        chromaBtn.classList.toggle('active', on);
        chromaBtn.textContent = on ? '4:4:4 Focus: ON' : '4:4:4 Focus: OFF';
        if (chromaChip) chromaChip.textContent = on ? 'CHROMA: 4:4:4' : 'CHROMA: 4:2:0';
      });
    }

    if (autoBtn) {
      autoBtn.classList.toggle('active', autoScan);
      autoBtn.textContent = autoScan ? 'Auto-Scan: ON' : 'Auto-Scan: OFF';
      autoBtn.addEventListener('click', function () {
        autoScan = !autoScan;
        autoBtn.classList.toggle('active', autoScan);
        autoBtn.textContent = autoScan ? 'Auto-Scan: ON' : 'Auto-Scan: OFF';
      });
    }

    if (!prefersReduced) {
      var t0 = performance.now();
      var tickGaze = function (now) {
        var idleLong = (Date.now() - lastUserMove) > 2200;
        if (autoScan && idleLong) {
          var t = (now - t0) * 0.00075;
          targetX = 50 + Math.sin(t) * 28;
          targetY = 47 + Math.sin(t * 2) * 17;
        }
        curX += (targetX - curX) * 0.14;
        curY += (targetY - curY) * 0.14;
        updateCoords(curX, curY);
        requestAnimationFrame(tickGaze);
      };
      requestAnimationFrame(tickGaze);
    } else {
      updateCoords(50, 46);
    }
  }

  // Subtle scroll-reveal for feature & headset cards (safe progressive enhancement)
  var revealNodes = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  if (revealNodes.length > 0 && !prefersReduced && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('js-ready');
    var revObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revObs.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    revealNodes.forEach(function (el) { revObs.observe(el); });
  }

  // Back-to-top floating button
  var topBtn = document.querySelector('.back-to-top');
  if (topBtn) {
    var syncTopBtn = function () {
      topBtn.classList.toggle('visible', window.scrollY > 480);
    };
    window.addEventListener('scroll', syncTopBtn, { passive: true });
    syncTopBtn();
    topBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
    });
  }
})();
