// Site-wide: code copy buttons, share copy-link, analytics events, reading progress, theme toggle.
(function () {
  'use strict';

  // Shared helpers

  // Falls back to a hidden textarea + execCommand where the Clipboard API is missing (non-HTTPS, old browsers).
  function copyToClipboard(text, onOk, onFail) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(onOk).catch(onFail);
      return;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'absolute';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) { /* ignore */ }
    document.body.removeChild(ta);
    if (ok) onOk(); else onFail();
  }

  function trackEvent(name, params) {
    if (typeof window.gtag === 'function') {
      try { window.gtag('event', name, params || {}); } catch (_) { /* ignore */ }
    }
  }

  // Copy button on every code block
  const ICON_COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 7H10a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2Z"/><path d="M16 3H6a2 2 0 0 0-2 2v10"/></svg>';
  const ICON_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

  function injectCopyButtons() {
    document.querySelectorAll('.post-content pre').forEach(function (pre) {
      if (pre.querySelector('.copy-btn')) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'copy-btn';
      btn.innerHTML = ICON_COPY;
      btn.setAttribute('aria-label', 'Copy code to clipboard');
      btn.addEventListener('click', function () {
        if (btn.classList.contains('copied')) return;
        const code = pre.querySelector('code') || pre;
        copyToClipboard(code.innerText,
          function () {
            btn.classList.add('copied');
            btn.innerHTML = ICON_CHECK;
            btn.setAttribute('aria-label', 'Copied');
            setTimeout(function () {
              btn.classList.remove('copied');
              btn.innerHTML = ICON_COPY;
              btn.setAttribute('aria-label', 'Copy code to clipboard');
            }, 1500);
          },
          function () { btn.setAttribute('aria-label', 'Copy failed'); }
        );
      });
      pre.appendChild(btn);
    });
  }

  // Copy-link buttons in the post share row
  function bindCopyLinkButtons() {
    document.querySelectorAll('.copy-link-btn').forEach(function (btn) {
      // Captured once so a click mid-flash can't restore the transient label.
      const originalLabel = btn.getAttribute('aria-label');
      btn.addEventListener('click', function () {
        if (btn.classList.contains('copied')) return;   // already mid-flash
        const url = btn.getAttribute('data-copy-url') || window.location.href;
        const flash = function (ok) {
          // .copied shows the "Copied!" tooltip, so only add it on success.
          if (ok) btn.classList.add('copied');
          btn.setAttribute('aria-label', ok ? 'Link copied' : 'Copy failed');
          setTimeout(function () {
            btn.classList.remove('copied');
            btn.setAttribute('aria-label', originalLabel);
          }, 1500);
        };
        copyToClipboard(url, function () { flash(true); }, function () { flash(false); });
        trackEvent('share-copy-link', { event_label: url });
      });
    });
  }

  // Analytics events from data-track-event attributes
  function bindTrackedLinks() {
    document.querySelectorAll('[data-track-event]').forEach(function (el) {
      el.addEventListener('click', function () {
        const name = el.getAttribute('data-track-event');
        if (!name) return;
        trackEvent(name, {
          event_category: el.getAttribute('data-track-category') || 'engagement',
          event_label: el.getAttribute('data-track-label') || el.getAttribute('href') || ''
        });
      });
    });
  }

  // Reading-progress bar (post layout only)
  function bindReadingProgress() {
    const bar = document.querySelector('.reading-progress-bar');
    if (!bar) return;
    let ticking = false;
    function update() {
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - doc.clientHeight;
      const pct = scrollable > 0 ? (doc.scrollTop || document.body.scrollTop) / scrollable : 0;
      bar.style.width = Math.min(100, Math.max(0, pct * 100)) + '%';
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { window.requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  // Shrinks the site header once the page has scrolled (.is-scrolled in _base.scss)
  function bindHeaderShrink() {
    function update() {
      document.documentElement.classList.toggle('is-scrolled', window.scrollY > 16);
    }
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  // Theme toggle: an explicit choice lives on <html data-theme> + localStorage, else the OS preference applies
  function prefersDark() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function effectiveTheme() {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'dark' || attr === 'light') return attr;
    return prefersDark() ? 'dark' : 'light';
  }

  function syncGiscusTheme(theme) {
    const frame = document.querySelector('iframe.giscus-frame');
    if (!frame || !frame.contentWindow) return;
    frame.contentWindow.postMessage(
      { giscus: { setConfig: { theme: theme === 'dark' ? 'dark' : 'light' } } },
      'https://giscus.app'
    );
  }

  // The static theme-color metas in head.html follow the OS; swap them for one meta that
  // tracks the active theme, so an explicit choice also tints the browser chrome.
  function updateThemeColor(theme) {
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) {
      if (!m.hasAttribute('data-dynamic')) m.remove();
    });
    let meta = document.querySelector('meta[name="theme-color"][data-dynamic]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'theme-color');
      meta.setAttribute('data-dynamic', '');
      document.head.appendChild(meta);
    }
    // $bg-nav per theme, so the browser chrome matches the nav bar.
    meta.setAttribute('content', theme === 'dark' ? '#161619' : '#fbfbfb');
  }

  // Call right after the theme flips: without it the nav and links fade from their old colors
  // while the page behind them has already changed, which reads as a blink.
  function skipThemeTransitions() {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    void root.offsetHeight;       // apply the new colors while transitions are off
    root.classList.remove('theme-switching');
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    skipThemeTransitions();
    try { localStorage.setItem('theme', theme); } catch (_) { /* ignore */ }
    updateThemeColor(theme);
    syncGiscusTheme(theme);
    trackEvent('theme-toggle', { event_label: theme });
  }

  function bindThemeToggle() {
    const btn = document.querySelector('.theme-toggle');
    if (btn) {
      btn.addEventListener('click', function () {
        applyTheme(effectiveTheme() === 'dark' ? 'light' : 'dark');
      });
    }

    updateThemeColor(effectiveTheme());

    // giscus injects its iframe lazily, after this runs, and starts in the config theme;
    // re-send the active theme whenever it posts a message.
    window.addEventListener('message', function (e) {
      if (e.origin === 'https://giscus.app' && e.data && e.data.giscus) {
        syncGiscusTheme(effectiveTheme());
      }
    });

    // With no explicit choice, CSS follows OS flips by itself; the chrome tint, giscus and transitions need a push.
    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const onOsChange = function () {
        if (document.documentElement.getAttribute('data-theme')) return; // explicit choice wins
        skipThemeTransitions();
        const theme = mq.matches ? 'dark' : 'light';
        updateThemeColor(theme);
        syncGiscusTheme(theme);
      };
      if (mq.addEventListener) mq.addEventListener('change', onOsChange);
      else if (mq.addListener) mq.addListener(onOsChange); // Safari < 14
    }
  }

  function init() {
    injectCopyButtons();
    bindCopyLinkButtons();
    bindTrackedLinks();
    bindReadingProgress();
    bindHeaderShrink();
    bindThemeToggle();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
