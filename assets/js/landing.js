// Landing page: typewriter title, scroll-down button, scroll-revealed timeline.
// Titles come from data-titles in index.md (site.landing_titles in _config.yml).
(function () {
  'use strict';

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function initTypewriter() {
    const titleElement = document.querySelector('.title');
    if (!titleElement) return;

    let titles;
    try {
      titles = JSON.parse(titleElement.getAttribute('data-titles') || '[]');
    } catch (_) {
      titles = [];
    }
    if (!titles.length) {
      titleElement.classList.add('typewriter-static');
      return;
    }

    // Runs under reduced motion too, by design; there landing.scss only stops the cursor blink.
    // Select, then retype: hold the title Liquid already rendered, highlight it as if selected,
    // then type the next one over it.
    const HOLD_MS = 2800;
    const SELECT_MS = 450;
    const TYPE_MS = 75;
    let titleIndex = 0;

    // Rewriting the line wipes any selection on it, so hold still while one touches it.
    function isSelected() {
      const sel = window.getSelection();
      return sel && !sel.isCollapsed && sel.containsNode(titleElement, true);
    }

    function later(step, ms) {
      setTimeout(function () {
        if (isSelected()) {
          later(step, 250);
          return;
        }
        step();
      }, ms);
    }

    function select() {
      const mark = document.createElement('span');
      mark.className = 'title-select';
      mark.textContent = titles[titleIndex];
      titleElement.replaceChildren(mark);
      titleIndex = (titleIndex + 1) % titles.length;
      later(function () { type(0); }, SELECT_MS);
    }

    function type(n) {
      const next = titles[titleIndex];
      titleElement.textContent = next.substring(0, n);
      if (n < next.length) {
        later(function () { type(n + 1); }, TYPE_MS);
      } else {
        later(select, HOLD_MS);
      }
    }

    later(select, HOLD_MS);
  }

  // Without JS the bare #experience anchor still works via the global scroll-padding-top.
  function initScrollButton() {
    const btn = document.querySelector('.scroll-down-btn');
    if (!btn) return;

    btn.addEventListener('click', function (e) {
      const target = document.querySelector(btn.getAttribute('href'));
      if (!target) return; // fall back to the bare hash jump
      e.preventDefault();
      // Land flush under the sticky header (scroll-padding-top's 5rem overshoots it). Use offsetTop, not
      // getBoundingClientRect(): the latter includes the section's pending reveal translateY(30px).
      const header = document.querySelector('.site-header');
      const offset = header ? header.offsetHeight : 0;
      let top = 0;
      for (let el = target; el; el = el.offsetParent) {
        top += el.offsetTop;
      }
      window.scrollTo({
        top: top - offset,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    });

    let ticking = false;
    function update() {
      const hideAfter = window.innerHeight * 0.4;
      btn.classList.toggle('is-hidden', window.scrollY > hideAfter);
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }, { passive: true });
    update();
  }

  function initTimelineReveal() {
    const timelineSection = document.querySelector('.timeline-section');
    const footer = document.querySelector('footer');
    if (!timelineSection) return;

    // Reduced motion: just show everything immediately.
    if (prefersReducedMotion) {
      timelineSection.classList.add('visible');
      timelineSection.querySelectorAll('.timeline-entry').forEach(function (e) {
        e.classList.add('visible');
      });
      if (footer) footer.style.display = 'block';
      return;
    }

    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          observer.disconnect();
          timelineSection.classList.add('visible');
          const items = timelineSection.querySelectorAll('.timeline-entry');
          items.forEach(function (el, i) {
            setTimeout(function () { el.classList.add('visible'); }, i * 60);
          });
          if (footer) footer.style.display = 'block';
        }
      });
    }, { rootMargin: '0px 0px -60px 0px', threshold: 0 });

    observer.observe(timelineSection);
  }

  function init() {
    initTypewriter();
    initScrollButton();
    initTimelineReveal();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
