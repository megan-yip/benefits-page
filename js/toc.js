/**
 * Table of contents + content panes.
 *
 * The left-hand table of contents (.toc) lists the benefit categories. The guide opens on a
 * home view (#home); clicking a category shows its pane on the right and hides the rest, and
 * the "Home" link above the list brings the home view back.
 *
 * The guide is rendered by app.js after the visitor picks a location and employee type, so
 * this script doesn't run on its own: app.js calls BenefitsExplorer.mount() once the content
 * is on the page, and unmount() before swapping it for another profile.
 *
 * - Deep links: #health, #community, etc. open that pane on load. No hash (or #home) is home.
 * - Back/forward buttons move between the panes you've visited.
 * - Keyboard: arrow keys move between categories, Home/End jump to first/last.
 * - Photo sliders inside hidden panes can't measure themselves, so we fire a resize event
 *   after showing a pane and they recalculate.
 */
(function () {
  var teardown = null;

  function mount() {
    unmount();

    var tabs = Array.prototype.slice.call(document.querySelectorAll('.toc [role="tab"]'));
    if (!tabs.length) return;

    var explorer = document.querySelector('.explorer');
    var list = document.querySelector('.toc-list');
    var homeLink = document.querySelector('.toc-home');
    var homePane = document.getElementById('home');
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var mobile = window.matchMedia('(max-width: 900px)');

    var panes = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    var HOME = -1;
    var current = null;

    // Returns the index of the pane named in the URL hash, or HOME if there isn't one
    function indexFromHash() {
      var id = decodeURIComponent((window.location.hash || '').replace(/^#/, ''));
      if (!id || id === 'home') return HOME;
      var i = panes.findIndex(function (p) { return p && p.id === id; });
      return i >= 0 ? i : HOME;
    }

    // On phones the table of contents is a horizontal strip; keep the active item in view
    function centerActiveTab(tab) {
      if (!mobile.matches || !tab) return;
      var left = tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2;
      list.scrollTo({ left: left, behavior: reduceMotion ? 'auto' : 'smooth' });
    }

    // If the user has scrolled past the top of the explorer, bring the new pane back into view
    function revealPane() {
      var top = explorer.getBoundingClientRect().top;
      if (top < 0) {
        window.scrollTo({ top: window.scrollY + top - 16, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    }

    function setUrl(index) {
      // Keep the ?location=...&type=... part of the address; only the hash changes
      var url = index === HOME
        ? window.location.pathname + window.location.search
        : '#' + panes[index].id;
      try { window.history.pushState(null, '', url); } catch (e) { /* file:// etc. */ }
    }

    // index is a category index, or HOME for the home view
    function select(index, opts) {
      opts = opts || {};
      var pane = index === HOME ? homePane : panes[index];
      if (!pane) return;
      current = index;

      explorer.classList.toggle('is-home', index === HOME);

      tabs.forEach(function (t, i) {
        var active = i === index;
        t.setAttribute('aria-selected', active ? 'true' : 'false');
        // Keep exactly one tab reachable with the keyboard; on the home view that's the first
        t.tabIndex = (active || (index === HOME && i === 0)) ? 0 : -1;
      });

      homePane.hidden = index !== HOME;
      homePane.classList.remove('is-entering');
      panes.forEach(function (p, i) {
        p.hidden = i !== index;
        p.classList.remove('is-entering');
      });

      // Restart the slide-in animation
      void pane.offsetWidth;
      pane.classList.add('is-entering');

      // Sliders in a pane that was hidden need to re-measure now that it's visible
      window.dispatchEvent(new Event('resize'));

      centerActiveTab(tabs[index]);
      if (opts.focus && tabs[index]) tabs[index].focus();
      if (opts.updateUrl) setUrl(index);
      if (opts.reveal) revealPane();
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function (e) {
        e.preventDefault();
        if (current !== i) select(i, { updateUrl: true, reveal: true });
      });

      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (i + 1) % tabs.length;
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        if (next !== null) {
          e.preventDefault();
          select(next, { focus: true, updateUrl: true });
        }
      });
    });

    if (homeLink) {
      homeLink.addEventListener('click', function (e) {
        e.preventDefault();
        if (current !== HOME) select(HOME, { updateUrl: true, reveal: true });
      });
    }

    // Back/forward buttons and hand-edited or in-page hash links
    function syncFromUrl() {
      var i = indexFromHash();
      if (i !== current) select(i, { reveal: true });
    }
    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('hashchange', syncFromUrl);

    teardown = function () {
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener('hashchange', syncFromUrl);
    };

    var initial = indexFromHash();
    select(initial, { reveal: initial !== HOME });
  }

  function unmount() {
    if (teardown) teardown();
    teardown = null;
  }

  window.BenefitsExplorer = { mount: mount, unmount: unmount };
})();
