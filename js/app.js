/**
 * Benefits profile picker.
 *
 * Visitors land on a short form that asks where they'll be based and what type of employee
 * they'll be. Their answers pick a benefits profile (a <template> in index.html), which is
 * rendered into the page.
 *
 * Choosing a profile
 *   1. profile-{location}-{type}   e.g. profile-poland-intern
 *   2. profile-{location}          e.g. profile-poland
 *   3. profile-us                  the default, used for any location without its own profile yet
 *
 *   So to give a location its own benefits, add a <template id="profile-{location}"> (or a
 *   {location}-{type} one for a single employee type). Anything without one shows the US guide.
 *
 * Shared sections (Community, Personal development, spotlight stories) live in
 * <template id="inc-...">. A profile pulls one in wherever it has a data-include="name" element.
 *
 * Sharing: the choice is kept in the address, e.g. ?location=poland&type=full-time, so a link
 * skips the form and the Back button returns to it.
 */
(function () {
  document.documentElement.classList.add('js');

  var form = document.getElementById('gate-form');
  var gate = document.getElementById('gate');
  var guide = document.getElementById('guide');
  var title = document.getElementById('page-title');
  var lead = document.getElementById('page-lead');
  var heroExtras = document.getElementById('hero-extras');
  var bar = document.getElementById('profile-bar');
  var barWhere = document.getElementById('profile-where');
  var barType = document.getElementById('profile-type');
  var changeBtn = document.getElementById('profile-change');
  var locationSelect = document.getElementById('location');
  var typeSelect = document.getElementById('employee-type');
  if (!form || !gate || !guide) return;

  var DEFAULT_LEAD = lead.textContent;
  var DEFAULT_TITLE = document.title;
  var current = null; // { location, type } while a guide is showing

  function optionLabel(select, value) {
    var opt = Array.prototype.find.call(select.options, function (o) { return o.value === value; });
    return opt ? opt.textContent.trim() : '';
  }

  function isValid(select, value) {
    return !!value && Array.prototype.some.call(select.options, function (o) { return o.value === value && !o.disabled; });
  }

  function readUrl() {
    var params = new URLSearchParams(window.location.search);
    var loc = params.get('location');
    var type = params.get('type');
    return {
      location: isValid(locationSelect, loc) ? loc : '',
      type: isValid(typeSelect, type) ? type : ''
    };
  }

  function findTemplate(loc, type) {
    return document.getElementById('profile-' + loc + '-' + type) ||
      document.getElementById('profile-' + loc) ||
      document.getElementById('profile-us');
  }

  function clearGuide() {
    window.BenefitsExplorer.unmount();
    window.BenefitsCarousel.unmount();
    guide.replaceChildren();
    heroExtras.replaceChildren();
  }

  function showGate(prefill) {
    clearGuide();
    current = null;
    guide.hidden = true;
    bar.hidden = true;
    gate.hidden = false;
    lead.textContent = DEFAULT_LEAD;
    document.title = DEFAULT_TITLE;
    locationSelect.value = (prefill && prefill.location) || '';
    typeSelect.value = (prefill && prefill.type) || '';
  }

  function showGuide(loc, type, opts) {
    opts = opts || {};
    var tpl = findTemplate(loc, type);
    var frag = tpl.content.cloneNode(true);

    // Pull in shared sections
    Array.prototype.forEach.call(frag.querySelectorAll('[data-include]'), function (el) {
      var shared = document.getElementById('inc-' + el.getAttribute('data-include'));
      if (shared) el.replaceWith(shared.content.cloneNode(true));
    });

    clearGuide();
    lead.innerHTML = frag.querySelector('[data-slot="lead"]').innerHTML.trim();
    heroExtras.replaceChildren.apply(heroExtras, frag.querySelector('[data-slot="hero"]').childNodes);
    guide.replaceChildren.apply(guide, frag.querySelector('[data-slot="body"]').childNodes);

    var where = optionLabel(locationSelect, loc);
    barWhere.textContent = where;
    barType.textContent = optionLabel(typeSelect, type);
    document.title = 'Benefits Guide — ' + where + ' — Box';

    current = { location: loc, type: type };
    gate.hidden = true;
    guide.hidden = false;
    bar.hidden = false;

    window.BenefitsCarousel.mount(guide);
    window.BenefitsExplorer.mount();

    if (opts.fromUser) {
      window.scrollTo(0, 0);
      title.focus({ preventScroll: true });
    }
  }

  function pushUrl(url) {
    try { window.history.pushState(null, '', url); } catch (e) { /* file:// etc. */ }
  }

  // Back/forward and first load: show whatever the address says
  function route() {
    var chosen = readUrl();
    if (chosen.location && chosen.type) {
      var same = current && current.location === chosen.location && current.type === chosen.type;
      if (!same) showGuide(chosen.location, chosen.type);
    } else {
      showGate(chosen);
    }
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.reportValidity()) return;
    var loc = locationSelect.value;
    var type = typeSelect.value;
    pushUrl(window.location.pathname + '?location=' + encodeURIComponent(loc) + '&type=' + encodeURIComponent(type));
    showGuide(loc, type, { fromUser: true });
  });

  changeBtn.addEventListener('click', function () {
    var prefill = current;
    pushUrl(window.location.pathname);
    showGate(prefill);
    window.scrollTo(0, 0);
    locationSelect.focus();
  });

  window.addEventListener('popstate', route);
  route();
})();
