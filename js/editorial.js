(function () {
  'use strict';

  var SUN_SVG =
    '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="4"></circle>' +
    '<path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path>' +
    '</svg>';

  var MOON_SVG =
    '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>' +
    '</svg>';

  function normalizeText(str) {
    return (str || '').replace(/\s+/g, ' ').trim();
  }

  function initThemeToggle() {
    var btn = document.getElementById('theme-toggle');
    if (!btn) return;

    function syncButton() {
      var isDark = document.documentElement.classList.contains('dark');
      btn.innerHTML = isDark ? SUN_SVG : MOON_SVG;
      btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
      btn.title = isDark ? 'Switch to light mode' : 'Switch to dark mode';
    }

    syncButton();

    btn.addEventListener('click', function () {
      var isDark = document.documentElement.classList.contains('dark');
      var next = isDark ? 'light' : 'dark';
      document.documentElement.classList.toggle('dark', next === 'dark');
      document.documentElement.style.colorScheme = next;
      try {
        localStorage.setItem('color-scheme', next);
      } catch (e) {
        // Ignore storage errors in restricted contexts.
      }
      syncButton();
    });
  }

  function initActiveNav() {
    var path = window.location.pathname || '/';
    var links = document.querySelectorAll('#main-nav .main-nav-link');
    links.forEach(function (link) {
      var href = link.getAttribute('href') || '';
      var linkPath = href;
      try {
        linkPath = new URL(href, window.location.origin).pathname;
      } catch (e) {
        linkPath = href;
      }

      var normPath = path.replace(/index\.html$/, '');
      var normLink = linkPath.replace(/index\.html$/, '');
      var active = false;

      if (normLink === '/' || normLink === '') {
        active = normPath === '/' || /^\/page\/\d+\/?$/.test(normPath);
      } else if (normLink.indexOf('/archives') === 0) {
        active =
          normPath.indexOf('/archives') === 0 ||
          normPath.indexOf('/tags') === 0 ||
          normPath.indexOf('/categories') === 0;
      } else {
        active = normPath.indexOf(normLink) === 0;
      }

      if (active) {
        link.classList.add('is-current');
      }
    });
  }

  function buildTocAndScrollspy() {
    var entry = document.querySelector('.article-entry');
    if (!entry) return;

    var headings = Array.prototype.slice.call(
      entry.querySelectorAll('h1, h2, h3, h4, h5, h6')
    );

    var usedIds = new Set();
    headings.forEach(function (h, idx) {
      var rawId = h.getAttribute('id') || '';
      var dirty = !rawId || /[<>"'\s]/.test(rawId) || usedIds.has(rawId);
      if (dirty) {
        var nextId = 'sec-' + (idx + 1);
        while (usedIds.has(nextId)) {
          nextId += '-x';
        }
        h.setAttribute('id', nextId);
        rawId = nextId;
      }
      usedIds.add(rawId);
    });

    var toc = document.getElementById('article-toc');
    if (!toc) return;

    var tocLinks = Array.prototype.slice.call(toc.querySelectorAll('.toc-link'));
    var cursor = 0;
    var paired = [];

    tocLinks.forEach(function (link) {
      var textEl = link.querySelector('.toc-text');
      var linkText = normalizeText(textEl ? textEl.textContent : link.textContent);
      var matchedHeading = null;

      for (var i = cursor; i < headings.length; i++) {
        var hText = normalizeText(headings[i].textContent);
        if (hText === linkText) {
          matchedHeading = headings[i];
          cursor = i + 1;
          break;
        }
      }

      if (!matchedHeading) {
        for (var j = 0; j < headings.length; j++) {
          if (normalizeText(headings[j].textContent) === linkText) {
            matchedHeading = headings[j];
            break;
          }
        }
      }

      var item = link.closest('.toc-item');

      if (matchedHeading && matchedHeading.id) {
        link.setAttribute('href', '#' + matchedHeading.id);
        paired.push({ link: link, item: item, heading: matchedHeading });
      }

      link.addEventListener('click', function (ev) {
        var href = link.getAttribute('href') || '';
        if (href.charAt(0) !== '#') return;
        var target = document.getElementById(href.slice(1));
        if (!target) return;
        ev.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (history.replaceState) {
          history.replaceState(null, '', '#' + target.id);
        }
        tocLinks.forEach(function (l) {
          l.classList.remove('is-active');
          var li = l.closest('.toc-item');
          if (li) li.classList.remove('is-active');
        });
        link.classList.add('is-active');
        if (item) item.classList.add('is-active');
      });
    });

    // Mobile / tablet collapsible TOC
    var tocTitle = toc.querySelector('.widget-title');
    if (tocTitle) {
      tocTitle.setAttribute('role', 'button');
      tocTitle.setAttribute('tabindex', '0');

      function updateAria() {
        var expanded = window.innerWidth >= 1220 || toc.classList.contains('is-open');
        tocTitle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      }

      function toggleToc() {
        if (window.innerWidth >= 1220) return;
        toc.classList.toggle('is-open');
        updateAria();
      }

      tocTitle.addEventListener('click', toggleToc);
      tocTitle.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          toggleToc();
        }
      });
      window.addEventListener('resize', updateAria, { passive: true });
      updateAria();
    }

    // Scrollspy
    if (paired.length > 0) {
      var ticking = false;
      function updateScrollspy() {
        ticking = false;
        var offset = 120;
        var activeIdx = 0;

        for (var i = 0; i < paired.length; i++) {
          var top = paired[i].heading.getBoundingClientRect().top;
          if (top <= offset) {
            activeIdx = i;
          } else {
            break;
          }
        }

        paired.forEach(function (entryItem, idx) {
          var isAct = idx === activeIdx;
          entryItem.link.classList.toggle('is-active', isAct);
          if (entryItem.item) {
            entryItem.item.classList.toggle('is-active', isAct);
          }
        });
      }

      window.addEventListener(
        'scroll',
        function () {
          if (!ticking) {
            ticking = true;
            window.requestAnimationFrame(updateScrollspy);
          }
        },
        { passive: true }
      );
      updateScrollspy();
    }
  }

  function wrapTables() {
    var entry = document.querySelector('.article-entry');
    if (!entry) return;

    var tables = entry.querySelectorAll('table');
    tables.forEach(function (table) {
      if (table.parentElement && table.parentElement.classList.contains('table-scroll')) {
        return;
      }
      var wrapper = document.createElement('div');
      wrapper.className = 'table-scroll';
      table.parentNode.insertBefore(wrapper, table);
      wrapper.appendChild(table);
    });
  }

  function initPostBackLink() {
    var link = document.querySelector('.post-back-link');
    if (!link) return;
    link.addEventListener('click', function (ev) {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) {
        return;
      }
      if (!document.referrer || window.history.length <= 1) return;
      try {
        var refUrl = new URL(document.referrer);
        if (
          refUrl.origin === window.location.origin &&
          refUrl.pathname !== window.location.pathname
        ) {
          ev.preventDefault();
          window.history.back();
        }
      } catch (e) {
        // Fall back to href="/"
      }
    });
  }

  function initBackToTop() {
    var btn = document.getElementById('back-to-top');
    if (!btn) return;
    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  function init() {
    initThemeToggle();
    initActiveNav();
    buildTocAndScrollspy();
    wrapTables();
    initPostBackLink();
    initBackToTop();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
