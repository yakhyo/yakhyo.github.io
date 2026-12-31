// Landing page: rolling word in the job title, scroll-down button, scroll-revealed timeline.
(function () {
  'use strict';

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Rolls one word of the job title into the next ("Software" to "Research"); the rest stays still.
  // Runs under reduced motion too, by design; there _base.scss makes the swap instant.
  function initTitleRoll() {
    const title = document.querySelector('.title');
    if (!title) return;

    const HOLD_MS = 3200;
    const words = JSON.parse(title.dataset.words);
    const [before, after] = title.textContent.split(words[0]);
    const roll = document.createElement('span');
    roll.className = 'title-roll';
    const items = words.map(function (word) {
      const item = document.createElement('span');
      item.textContent = word;
      roll.append(item);
      return item;
    });
    let current = 0;
    items[current].className = 'is-in';
    title.replaceChildren(before, roll, after);

    setInterval(function () {
      items[current].className = 'is-out';
      current = (current + 1) % items.length;
      items[current].className = '';
      void roll.offsetWidth;   // applies the line above, so the word rolls in from below
      items[current].className = 'is-in';
    }, HOLD_MS);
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
      const offset = 44;   // the header's height after the jump, --nav-height in _base.scss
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
    initTitleRoll();
    initScrollButton();
    initTimelineReveal();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
