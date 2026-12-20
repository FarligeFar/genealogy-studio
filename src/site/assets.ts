/**
 * Zero-dependency CSS and vanilla JS assets for the Stage 4 interactive static website.
 * Designed to work seamlessly over both `file://` and static HTTP hosting.
 */

import { getSiteChartsJs } from './charts-client.js';
export { getSiteCss } from './styles.js';

export function getSiteJs(): string {
  return `(function () {
  'use strict';

  var DATA = window.TREE_DATA;
  var CHART_SVGS = window.CHART_SVGS || {};
  if (!DATA) return;

  var S = DATA.strings;
  var app = document.getElementById('app');
  var navLinks = document.querySelectorAll('.nav a[data-route]');
  var lightbox = document.getElementById('lightbox');
  var collator = new Intl.Collator(DATA.meta.collation || 'en', { sensitivity: 'base' });

  var state = {
    search: '',
    surname: '',
    living: 'all',
    sex: 'all',
    hasPhoto: false,
    nameOnly: false,
    sort: 'name',
    mediaAlbum: '',
    mediaPerson: '',
    mediaStatus: 'all',
    showCutouts: false,
    chartRootIdx: 0,
    chartRootId: DATA.meta.rootId || (DATA.peopleOrder && DATA.peopleOrder[0]) || '',
    chartType: 'pedigree',
    chartGenerations: 4,
    chartFamilyId: '',
  };

  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function initials(name) {
    var parts = String(name || '?').trim().split(/\\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function avatarHtml(person, large) {
    var cls = large ? 'avatar-lg' : 'avatar';
    var label = initials(person.name);
    if (person.portraitSrc) {
      return '<img class="' + cls + '" src="' + esc(person.portraitSrc) + '" alt="' + esc(person.name) + '" loading="lazy" decoding="async" data-fallback="' + esc(label) + '"/>';
    }
    return '<div class="' + cls + ' avatar-fallback" aria-hidden="true">' + esc(label) + '</div>';
  }

  function statusBadge(status) {
    var label = status === 'cached' ? S.mediaStatusCached : status === 'remote' ? S.mediaStatusRemote : S.mediaStatusMissing;
    return '<span class="badge ' + esc(status) + '">' + esc(label) + '</span>';
  }

  function formatBytes(bytes) {
    if (!bytes || !isFinite(bytes)) return '';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function setActiveNav(route) {
    navLinks.forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('data-route') === route);
    });
  }

  function bindImageFallbacks(root) {
    root.querySelectorAll('img[data-fallback]').forEach(function (img) {
      img.addEventListener('error', function () {
        var ph = document.createElement('div');
        ph.className = img.className + ' avatar-fallback';
        ph.textContent = img.getAttribute('data-fallback') || '?';
        if (img.parentNode) img.parentNode.replaceChild(ph, img);
      }, { once: true });
    });
  }

  function getMediaExt(m) {
    var form = String((m && m.form) || '').toLowerCase().replace(/^\\./, '').trim();
    if (form && form.indexOf('/') === -1) return form;
    var src = String((m && (m.src || m.originalUrl)) || '').split(/[?#]/)[0];
    var match = /\\.([A-Za-z0-9]{2,5})$/.exec(src);
    return match ? match[1].toLowerCase() : '';
  }

  function getMediaKind(m) {
    if (!m) return 'document';
    var form = String(m.form || '').toLowerCase();
    var ext = getMediaExt(m);
    if (form === 'pdf' || form === 'application/pdf' || ext === 'pdf') return 'pdf';
    if (form.indexOf('video/') === 0 || ['mp4','webm','mov','avi','mkv','ogv','m4v'].indexOf(ext) !== -1) return 'video';
    if (form.indexOf('audio/') === 0 || ['mp3','wav','m4a','ogg','flac','aac','wma'].indexOf(ext) !== -1) return 'audio';
    if (form.indexOf('image/') === 0 || ['jpg','jpeg','png','webp','gif','svg','bmp','avif'].indexOf(ext) !== -1) return 'image';
    if (!ext && /^https?:\\/\\//i.test(String(m.src || ''))) return 'image';
    return 'document';
  }

  function openLightbox(mediaId) {
    var m = DATA.media[mediaId];
    if (!m || !lightbox) return;
    var kind = getMediaKind(m);
    var extLabel = (getMediaExt(m) || 'FILE').toUpperCase();
    var stage;
    if (!m.src) {
      stage = '<div class="muted">' + esc(S.mediaUnavailable) + '</div>';
    } else if (kind === 'pdf') {
      stage = '<iframe class="pdf-frame" src="' + esc(m.src) + '" title="' + esc(m.title || m.id) + '"></iframe>';
    } else if (kind === 'video') {
      stage = '<video controls preload="metadata" src="' + esc(m.src) + '"></video>';
    } else if (kind === 'audio') {
      stage = '<audio controls preload="metadata" src="' + esc(m.src) + '"></audio>';
    } else if (kind === 'document') {
      stage = '<div style="text-align:center;color:#fff;"><div style="font-size:3rem;margin-bottom:10px;">📎</div><div style="margin-bottom:12px;font-weight:600;">' + esc(extLabel) + '</div><a class="btn primary" href="' + esc(m.src) + '" target="_blank" rel="noopener noreferrer">' + esc(extLabel) + ' ↗</a></div>';
    } else {
      stage = '<img src="' + esc(m.src) + '" alt="' + esc(m.title || m.id) + '" data-fallback="' + esc(S.mediaUnavailable) + '"/>';
    }
    var openDocBtn = kind !== 'image' && m.src
      ? '<a class="btn small primary" href="' + esc(m.src) + '" target="_blank" rel="noopener noreferrer">' + esc(extLabel) + ' ↗</a> '
      : '';

    var metaRows = [];
    if (m.album) metaRows.push('<dt>' + esc(S.mediaAlbumLabel) + '</dt><dd>' + esc(m.album) + '</dd>');
    if (m.date) metaRows.push('<dt>' + esc(S.mediaDateLabel) + '</dt><dd>' + esc(m.date) + '</dd>');
    if (m.place) metaRows.push('<dt>' + esc(S.mediaPlaceLabel) + '</dt><dd>' + esc(m.place) + '</dd>');
    if (m.form) metaRows.push('<dt>' + esc(S.mediaFileLabel) + '</dt><dd>' + esc(m.form.toUpperCase()) + '</dd>');
    if (m.fileSize) metaRows.push('<dt>' + esc(S.mediaSizeLabel) + '</dt><dd>' + esc(formatBytes(m.fileSize)) + '</dd>');

    var flags = statusBadge(m.status);
    if (m.isPrimary) flags += ' <span class="badge neutral">' + esc(S.primaryBadge) + '</span>';
    if (m.isCutout) flags += ' <span class="badge neutral">' + esc(S.cutoutBadge) + '</span>';

    var notesHtml = '';
    if (m.notes && m.notes.length > 0) {
      notesHtml = '<h4>' + esc(S.mediaNotesLabel) + '</h4>' +
        m.notes.map(function (n) { return '<div class="note-block">' + esc(n) + '</div>'; }).join('');
    }

    var tags = [];
    (m.taggedIndividuals || []).forEach(function (t) {
      tags.push('<a class="chip" href="#/person/' + encodeURIComponent(t.id) + '" data-close-lb="1">' + esc(t.name) + (t.eventTag ? ' <span class="muted small">(' + esc(t.eventTag) + ')</span>' : '') + '</a>');
    });
    (m.taggedFamilies || []).forEach(function (t) {
      tags.push('<a class="chip" href="#/family/' + encodeURIComponent(t.id) + '" data-close-lb="1">' + esc(t.label) + '</a>');
    });
    (m.taggedSources || []).forEach(function (t) {
      tags.push('<a class="chip" href="#/sources" data-close-lb="1">' + esc(t.label) + '</a>');
    });

    var tagsHtml = tags.length > 0
      ? '<h4>' + esc(S.mediaTaggedLabel) + '</h4><div class="chips">' + tags.join('') + '</div>'
      : '';

    lightbox.innerHTML =
      '<div class="lightbox-panel" role="dialog" aria-modal="true">' +
        '<div class="lightbox-stage">' + stage + '</div>' +
        '<div class="lightbox-meta">' +
          '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">' +
            '<h3 style="margin:0;font-family:var(--serif);color:var(--accent);">' + esc(m.title || m.album || m.id) + '</h3>' +
            '<button class="btn small" type="button" data-close-lb="1">' + esc(S.closeButton) + '</button>' +
          '</div>' +
          '<div style="margin-top:8px;">' + openDocBtn + flags + '</div>' +
          (metaRows.length ? '<dl>' + metaRows.join('') + '</dl>' : '') +
          notesHtml +
          tagsHtml +
        '</div>' +
      '</div>';

    lightbox.classList.remove('hidden');
    bindImageFallbacks(lightbox);
    lightbox.querySelectorAll('[data-close-lb]').forEach(function (el) {
      el.addEventListener('click', closeLightbox);
    });
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.add('hidden');
    lightbox.innerHTML = '';
  }

  if (lightbox) {
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeLightbox();
  });

  function mediaCardHtml(m) {
    var kind = getMediaKind(m);
    var extLabel = (getMediaExt(m) || 'FILE').toUpperCase();
    var thumb;
    if (!m.src) {
      thumb = '<div class="muted small">' + esc(S.mediaUnavailable) + '</div>';
    } else if (kind === 'pdf') {
      thumb = '<div class="pdf-placeholder"><span class="pdf-icon">📄</span><span>PDF</span></div>';
    } else if (kind === 'video') {
      thumb = '<div class="pdf-placeholder"><span class="pdf-icon">🎬</span><span>' + esc(extLabel) + '</span></div>';
    } else if (kind === 'audio') {
      thumb = '<div class="pdf-placeholder"><span class="pdf-icon">🎵</span><span>' + esc(extLabel) + '</span></div>';
    } else if (kind === 'document') {
      thumb = '<div class="pdf-placeholder"><span class="pdf-icon">📎</span><span>' + esc(extLabel) + '</span></div>';
    } else {
      thumb = '<img class="media-thumb" src="' + esc(m.src) + '" alt="' + esc(m.title || m.id) + '" loading="lazy" decoding="async" data-fallback="' + esc(S.mediaUnavailable) + '"/>';
    }
    var subtitle = [m.album, m.date].filter(Boolean).join(' · ');
    return '<button type="button" class="media-card" data-media-id="' + esc(m.id) + '">' +
      '<div class="media-thumb-wrap">' + thumb + '</div>' +
      '<div class="media-body">' +
        '<div class="media-title">' + esc(m.title || m.album || m.id) + '</div>' +
        (subtitle ? '<div class="muted small">' + esc(subtitle) + '</div>' : '') +
        '<div>' + statusBadge(m.status) + '</div>' +
      '</div>' +
    '</button>';
  }

  function bindMediaCards(root) {
    root.querySelectorAll('[data-media-id]').forEach(function (el) {
      el.addEventListener('click', function () {
        openLightbox(el.getAttribute('data-media-id'));
      });
    });
  }

  function renderOverview() {
    setActiveNav('overview');
    var span = (DATA.stats.minYear != null || DATA.stats.maxYear != null)
      ? (DATA.stats.minYear != null ? DATA.stats.minYear : '?') + '–' + (DATA.stats.maxYear != null ? DATA.stats.maxYear : '?')
      : '—';
    var topSurnames = DATA.surnames.slice(0, 24);

    app.innerHTML =
      '<section class="hero">' +
        '<h1>' + esc(DATA.meta.title) + '</h1>' +
        '<div class="search-bar">' +
          '<input id="home-search" class="input grow" type="search" placeholder="' + esc(S.searchPlaceholder) + '" value="' + esc(state.search) + '"/>' +
          '<button id="home-search-btn" class="btn primary" type="button">' + esc(S.navPeople) + '</button>' +
        '</div>' +
      '</section>' +
      '<div class="stats-grid">' +
        '<a class="stat-card" href="#/people"><div class="stat-value">' + DATA.stats.individuals + '</div><div class="stat-label">' + esc(S.statsIndividuals) + '</div></a>' +
        '<a class="stat-card" href="#/families"><div class="stat-value">' + DATA.stats.families + '</div><div class="stat-label">' + esc(S.statsFamilies) + '</div></a>' +
        '<a class="stat-card" href="#/sources"><div class="stat-value">' + DATA.stats.sources + '</div><div class="stat-label">' + esc(S.statsSources) + '</div></a>' +
        '<a class="stat-card" href="#/media"><div class="stat-value">' + DATA.stats.media + '</div><div class="stat-label">' + esc(S.statsMedia) + '</div></a>' +
        '<div class="stat-card"><div class="stat-value">' + esc(span) + '</div><div class="stat-label">' + esc(S.statsSpan) + '</div></div>' +
      '</div>' +
      '<section class="card">' +
        '<h2>' + esc(S.surnamesTitle) + '</h2>' +
        '<div class="chips">' +
          topSurnames.map(function (item) {
            return '<button type="button" class="chip" data-surname="' + esc(item.surname) + '">' + esc(item.surname) + ' <span class="muted">(' + item.count + ')</span></button>';
          }).join('') +
        '</div>' +
      '</section>';

    var goSearch = function () {
      state.search = document.getElementById('home-search').value;
      location.hash = '#/people';
    };
    document.getElementById('home-search-btn').addEventListener('click', goSearch);
    document.getElementById('home-search').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') goSearch();
    });
    app.querySelectorAll('[data-surname]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.surname = btn.getAttribute('data-surname');
        state.search = '';
        location.hash = '#/people';
      });
    });
  }

  function renderPeople() {
    setActiveNav('people');
    var surnameOpts = '<option value="">' + esc(S.allSurnames) + '</option>' +
      DATA.surnames.map(function (item) {
        return '<option value="' + esc(item.surname) + '"' + (state.surname === item.surname ? ' selected' : '') + '>' + esc(item.surname) + ' (' + item.count + ')</option>';
      }).join('');

    app.innerHTML =
      '<div class="card">' +
        '<h2>' + esc(S.navPeople) + '</h2>' +
        '<div class="filters">' +
          '<input id="p-search" class="input grow" type="search" placeholder="' + esc(S.searchPlaceholder) + '" value="' + esc(state.search) + '"/>' +
          '<select id="p-surname" class="select">' + surnameOpts + '</select>' +
          '<select id="p-living" class="select">' +
            '<option value="all"' + (state.living === 'all' ? ' selected' : '') + '>' + esc(S.filterAll) + '</option>' +
            '<option value="living"' + (state.living === 'living' ? ' selected' : '') + '>' + esc(S.filterLiving) + '</option>' +
            '<option value="deceased"' + (state.living === 'deceased' ? ' selected' : '') + '>' + esc(S.filterDeceased) + '</option>' +
          '</select>' +
          '<select id="p-sex" class="select">' +
            '<option value="all"' + (state.sex === 'all' ? ' selected' : '') + '>' + esc(S.filterSexAll) + '</option>' +
            '<option value="M"' + (state.sex === 'M' ? ' selected' : '') + '>' + esc(S.filterMale) + '</option>' +
            '<option value="F"' + (state.sex === 'F' ? ' selected' : '') + '>' + esc(S.filterFemale) + '</option>' +
            '<option value="U"' + (state.sex === 'U' ? ' selected' : '') + '>' + esc(S.filterUnknownSex) + '</option>' +
          '</select>' +
          '<select id="p-sort" class="select">' +
            '<option value="name"' + (state.sort === 'name' ? ' selected' : '') + '>' + esc(S.sortNameAsc) + '</option>' +
            '<option value="birthAsc"' + (state.sort === 'birthAsc' ? ' selected' : '') + '>' + esc(S.sortBirthAsc) + '</option>' +
            '<option value="birthDesc"' + (state.sort === 'birthDesc' ? ' selected' : '') + '>' + esc(S.sortBirthDesc) + '</option>' +
          '</select>' +
          '<label class="filter-check"><input id="p-photo" type="checkbox"' + (state.hasPhoto ? ' checked' : '') + '/> ' + esc(S.filterHasPhoto) + '</label>' +
          '<label class="filter-check"><input id="p-name-only" type="checkbox"' + (state.nameOnly ? ' checked' : '') + '/> ' + esc(S.filterNameOnly) + '</label>' +
        '</div>' +
        '<div id="p-count" class="muted small" style="margin-bottom:10px;"></div>' +
        '<div id="p-grid" class="people-grid"></div>' +
      '</div>';

    var update = function () {
      var q = state.search.trim().toLowerCase();
      var nameRank = function (p) {
        if (!q) return 0;
        var nm = String(p.name || '').toLowerCase();
        if (nm.indexOf(q) === 0) return 0;
        if (nm.indexOf(q) !== -1) return 1;
        if ((p.alternateNames || []).some(function (a) { return String(a).toLowerCase().indexOf(q) !== -1; })) return 1;
        return 2;
      };
      var list = DATA.peopleOrder.map(function (id) { return DATA.people[id]; }).filter(function (p) {
        if (q) {
          if (state.nameOnly) {
            if (nameRank(p) === 2) return false;
          } else if (p.searchText.indexOf(q) === -1) {
            return false;
          }
        }
        if (state.surname && p.surname !== state.surname) return false;
        if (state.living === 'living' && !p.isLiving) return false;
        if (state.living === 'deceased' && p.isLiving) return false;
        if (state.sex !== 'all' && p.sex !== state.sex) return false;
        if (state.hasPhoto && (!p.mediaIds || p.mediaIds.length === 0)) return false;
        return true;
      });
      list.sort(function (a, b) {
        if (q) {
          var ra = nameRank(a), rb = nameRank(b);
          if (ra !== rb) return ra - rb;
        }
        if (state.sort === 'birthAsc') {
          var ay = a.birthYear != null ? a.birthYear : 99999;
          var by = b.birthYear != null ? b.birthYear : 99999;
          return ay - by || collator.compare(a.name, b.name);
        }
        if (state.sort === 'birthDesc') {
          var ay2 = a.birthYear != null ? a.birthYear : -99999;
          var by2 = b.birthYear != null ? b.birthYear : -99999;
          return by2 - ay2 || collator.compare(a.name, b.name);
        }
        return collator.compare(a.name, b.name);
      });
      document.getElementById('p-count').textContent = list.length + ' / ' + DATA.stats.individuals;
      var grid = document.getElementById('p-grid');
      if (list.length === 0) {
        grid.innerHTML = '<div class="muted">' + esc(S.searchNoResults) + '</div>';
        return;
      }
      grid.innerHTML = list.map(function (p) {
        return '<a class="person-tile sex-' + esc(p.sex) + '" href="#/person/' + encodeURIComponent(p.id) + '">' +
          avatarHtml(p, false) +
          '<div><div class="person-name">' + esc(p.name) + '</div><div class="person-years">' + esc(p.yearSpan) + '</div></div>' +
        '</a>';
      }).join('');
      bindImageFallbacks(grid);
    };

    document.getElementById('p-search').addEventListener('input', function (e) { state.search = e.target.value; update(); });
    document.getElementById('p-surname').addEventListener('change', function (e) { state.surname = e.target.value; update(); });
    document.getElementById('p-living').addEventListener('change', function (e) { state.living = e.target.value; update(); });
    document.getElementById('p-sex').addEventListener('change', function (e) { state.sex = e.target.value; update(); });
    document.getElementById('p-sort').addEventListener('change', function (e) { state.sort = e.target.value; update(); });
    document.getElementById('p-photo').addEventListener('change', function (e) { state.hasPhoto = e.target.checked; update(); });
    document.getElementById('p-name-only').addEventListener('change', function (e) { state.nameOnly = e.target.checked; update(); });
    update();
  }

  function renderPerson(personId) {
    setActiveNav('people');
    var p = DATA.people[personId];
    if (!p) {
      app.innerHTML = '<div class="card"><h2>' + esc(S.personNotFound) + '</h2><a class="btn" href="#/people">' + esc(S.backToPeople) + '</a></div>';
      return;
    }

    var parentsHtml = p.parents.map(function (par) {
      return par.id
        ? '<a class="mini-node" href="#/person/' + encodeURIComponent(par.id) + '"><span class="muted small">' + esc(par.role) + ':</span> ' + esc(par.name) + '</a>'
        : '<div class="mini-node muted"><span class="small">' + esc(par.role) + ':</span> ' + esc(par.name) + '</div>';
    }).join('');

    var childNodes = [];
    p.families.forEach(function (fam) {
      (fam.children || []).forEach(function (c) {
        childNodes.push('<a class="mini-node" href="#/person/' + encodeURIComponent(c.id) + '">' + esc(c.name) + (c.birthYear ? ' <span class="muted small">(' + c.birthYear + ')</span>' : '') + '</a>');
      });
    });

    var citeHtml = function (cites) {
      if (!cites || !cites.length) return '';
      return cites.map(function (n) { return '<a class="cite-chip" href="#/sources">[' + n + ']</a>'; }).join('');
    };

    var timelineHtml = p.facts.length
      ? '<ul class="timeline">' + p.facts.map(function (f) {
          return '<li><div class="timeline-label">' + esc(f.label) + '</div><div>' + esc(f.text) + citeHtml(f.citations) + '</div></li>';
        }).join('') + '</ul>'
      : '<div class="muted small">—</div>';

    var partnersHtml = p.families.length
      ? p.families.map(function (fam) {
          var badge = fam.isDivorced ? ' <span class="badge divorced">' + esc(S.divorcedBadge) + '</span>' : '';
          var spouseLink = fam.spouseId
            ? '<a href="#/person/' + encodeURIComponent(fam.spouseId) + '"><strong>' + esc(fam.spouseName) + '</strong></a>'
            : '<span class="muted">' + esc(S.unknownLabel) + '</span>';
          var childrenList = (fam.children || []).length
            ? '<div class="chips" style="margin-top:8px;">' + fam.children.map(function (c) {
                return '<a class="chip" href="#/person/' + encodeURIComponent(c.id) + '">' + esc(c.name) + '</a>';
              }).join('') + '</div>'
            : '';
          return '<div style="padding:10px 0;border-bottom:1px solid var(--surface-alt);">' +
            '<div><a class="muted small" href="#/family/' + encodeURIComponent(fam.familyId) + '">' + esc(fam.relationshipLabel) + '</a> ' + badge + ' · ' + spouseLink + (fam.marriageText ? ' <span class="muted small">(' + esc(fam.marriageText) + ')</span>' : '') + '</div>' +
            childrenList +
          '</div>';
        }).join('')
      : '<div class="muted small">—</div>';

    var siblingsHtml = p.siblings.length
      ? '<div class="chips">' + p.siblings.map(function (sib) {
          return '<a class="chip" href="#/person/' + encodeURIComponent(sib.id) + '">' + esc(sib.name) + ' <span class="muted small">' + esc(sib.yearSpan) + '</span></a>';
        }).join('') + '</div>'
      : '<div class="muted small">—</div>';

    var galleryMediaIds = (p.mediaIds || []).filter(function (mid) {
      var m = DATA.media[mid];
      if (!m) return false;
      if (m.isCutout) return false;
      return true;
    });
    var photosHtml = galleryMediaIds.length
      ? '<div class="media-grid">' + galleryMediaIds.map(function (mid) { return mediaCardHtml(DATA.media[mid]); }).join('') + '</div>'
      : '';

    var notesHtml = p.notes.length
      ? '<div class="card"><h3>' + esc(S.notesTitle) + '</h3>' + p.notes.map(function (n) { return '<div class="note-block">' + esc(n) + '</div>'; }).join('') + '</div>'
      : '';

    var linksHtml = p.websites.length
      ? '<div class="card"><h3>' + esc(S.linksTitle) + '</h3>' + p.websites.map(function (url) {
          return '<div style="margin-bottom:6px;word-break:break-all;"><a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(url) + '</a></div>';
        }).join('') + '</div>'
      : '';

    app.innerHTML =
      '<div style="margin-bottom:14px;"><a class="btn small" href="#/people">← ' + esc(S.backToPeople) + '</a></div>' +
      '<div class="card profile-header">' +
        avatarHtml(p, true) +
        '<div>' +
          '<h1>' + esc(p.name) + citeHtml(p.citations) + '</h1>' +
          '<div class="muted">' + esc(p.lifespan) + (p.isLiving ? ' · <span class="badge neutral">' + esc(S.livingLabel) + '</span>' : '') + '</div>' +
          (p.alternateNames.length ? '<div class="small muted" style="margin-top:6px;">' + esc(p.alternateNames.join(' · ')) + '</div>' : '') +
        '</div>' +
        '<div class="profile-actions">' +
          '<a class="btn small primary" href="#/charts/pedigree/' + encodeURIComponent(p.id) + '">' + esc(S.chartsShowInChart) + '</a>' +
        '</div>' +
      '</div>' +
      '<div class="card"><h3>' + esc(S.miniTreeTitle) + '</h3>' +
        '<div class="mini-tree">' +
          '<div class="mini-col">' + parentsHtml + '</div>' +
          '<div class="mini-col"><div class="mini-node current">' + esc(p.name) + '<div class="muted small">' + esc(p.yearSpan) + '</div></div></div>' +
          '<div class="mini-col">' + (childNodes.length ? childNodes.join('') : '<div class="mini-node muted small">—</div>') + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="two-col">' +
        '<div>' +
          '<div class="card"><h3>' + esc(S.timelineTitle) + '</h3>' + timelineHtml + '</div>' +
          notesHtml +
          (photosHtml ? '<div class="card"><h3>' + esc(S.photosTitle) + '</h3>' + photosHtml + '</div>' : '') +
        '</div>' +
        '<div>' +
          '<div class="card"><h3>' + esc(S.partnersTitle) + '</h3>' + partnersHtml + '</div>' +
          '<div class="card"><h3>' + esc(S.siblingsTitle) + '</h3>' + siblingsHtml + '</div>' +
          linksHtml +
        '</div>' +
      '</div>';

    bindImageFallbacks(app);
    bindMediaCards(app);
  }

  function childCountLabel(count) {
    return count + ' ' + (count === 1 ? S.childOne : S.childMany);
  }

  function relationshipBadge(status) {
    if (status === 'divorced') return '<span class="badge divorced">' + esc(S.relStatusDivorced) + '</span>';
    if (status === 'separated') return '<span class="badge divorced">' + esc(S.relStatusSeparated) + '</span>';
    if (status === 'married') return '<span class="badge cached">' + esc(S.relStatusMarried) + '</span>';
    if (status === 'engaged') return '<span class="badge remote">' + esc(S.relStatusEngaged) + '</span>';
    if (status === 'partners') return '<span class="badge neutral">' + esc(S.relStatusPartners) + '</span>';
    if (status === 'contract') return '<span class="badge neutral">' + esc(S.relStatusContract) + '</span>';
    return '';
  }

  function renderFamilies() {
    setActiveNav('families');
    app.innerHTML =
      '<div class="card"><h2>' + esc(S.navFamilies) + '</h2>' +
      '<div class="people-grid">' +
        DATA.familiesOrder.map(function (fid) {
          var f = DATA.families[fid];
          var badge = relationshipBadge(f.relationshipStatus);
          return '<a class="person-tile" href="#/family/' + encodeURIComponent(f.id) + '">' +
            '<div style="width:100%;display:flex;flex-direction:column;gap:6px;">' +
              '<div class="person-name">' + esc(f.title) + '</div>' +
              '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">' +
                '<span class="person-years">' + esc(childCountLabel(f.children.length)) + '</span>' +
                badge +
              '</div>' +
            '</div>' +
          '</a>';
        }).join('') +
      '</div></div>';
  }

  function renderFamily(familyId) {
    setActiveNav('families');
    var f = DATA.families[familyId];
    if (!f) {
      app.innerHTML = '<div class="card"><h2>' + esc(S.familyNotFound) + '</h2><a class="btn" href="#/families">' + esc(S.navFamilies) + '</a></div>';
      return;
    }
    var badge = relationshipBadge(f.relationshipStatus);
    var spouses = [];
    if (f.husbandId) spouses.push('<a class="chip" href="#/person/' + encodeURIComponent(f.husbandId) + '">' + esc(f.husbandName) + '</a>');
    if (f.wifeId) spouses.push('<a class="chip" href="#/person/' + encodeURIComponent(f.wifeId) + '">' + esc(f.wifeName) + '</a>');

    var photosHtml = f.mediaIds.length
      ? '<div class="card"><h3>' + esc(S.photosTitle) + '</h3><div class="media-grid">' + f.mediaIds.map(function (mid) { return mediaCardHtml(DATA.media[mid]); }).join('') + '</div></div>'
      : '';

    app.innerHTML =
      '<div style="margin-bottom:14px;"><a class="btn small" href="#/families">← ' + esc(S.navFamilies) + '</a></div>' +
      '<div class="card"><h2>' + esc(f.title) + '</h2>' +
        (badge ? '<div style="margin-bottom:10px;">' + badge + '</div>' : '') +
        '<div class="chips" style="margin-bottom:12px;">' + spouses.join('') + '</div>' +
        (f.events.length ? '<ul class="timeline">' + f.events.map(function (e) {
          return '<li><div class="timeline-label">' + esc(e.label) + '</div><div>' + esc(e.text) + '</div></li>';
        }).join('') + '</ul>' : '') +
      '</div>' +
      '<div class="card"><h3>' + esc(S.childrenTitle) + '</h3>' +
        (f.children.length ? '<div class="chips">' + f.children.map(function (c) {
          return '<a class="chip" href="#/person/' + encodeURIComponent(c.id) + '">' + esc(c.name) + ' <span class="muted small">' + esc(c.yearSpan) + '</span></a>';
        }).join('') + '</div>' : '<div class="muted small">—</div>') +
      '</div>' +
      (f.notes.length ? '<div class="card"><h3>' + esc(S.notesTitle) + '</h3>' + f.notes.map(function (n) { return '<div class="note-block">' + esc(n) + '</div>'; }).join('') + '</div>' : '') +
      photosHtml;

    bindImageFallbacks(app);
    bindMediaCards(app);
  }

  function renderSources() {
    setActiveNav('sources');
    if (!DATA.sources.length) {
      app.innerHTML = '<div class="card"><h2>' + esc(S.sourcesTitle) + '</h2><div class="muted">' + esc(S.noSources) + '</div></div>';
      return;
    }
    app.innerHTML =
      '<div class="card"><h2>' + esc(S.sourcesTitle) + '</h2>' +
      DATA.sources.map(function (src) {
        var meta = [src.author, src.publication, src.repository].filter(Boolean).join(' · ');
        var refs = [];
        src.referencedByPeople.forEach(function (r) {
          refs.push('<a class="chip" href="#/person/' + encodeURIComponent(r.id) + '">' + esc(r.name) + '</a>');
        });
        src.referencedByFamilies.forEach(function (r) {
          refs.push('<a class="chip" href="#/family/' + encodeURIComponent(r.id) + '">' + esc(r.label) + '</a>');
        });
        return '<div class="source-item">' +
          '<div><strong>[' + src.number + '] ' + esc(src.title) + '</strong></div>' +
          (meta ? '<div class="muted small">' + esc(meta) + '</div>' : '') +
          (src.text ? '<div class="note-block" style="margin-top:6px;">' + esc(src.text) + '</div>' : '') +
          (refs.length ? '<div style="margin-top:6px;"><span class="muted small">' + esc(S.referencedBy) + ':</span> <div class="chips" style="margin-top:4px;">' + refs.join('') + '</div></div>' : '') +
        '</div>';
      }).join('') +
      '</div>';
  }

  function renderMedia() {
    setActiveNav('media');
    if (!DATA.mediaOrder.length) {
      app.innerHTML = '<div class="card"><h2>' + esc(S.mediaTitle) + '</h2><div class="muted">' + esc(S.noMedia) + '</div></div>';
      return;
    }
    var albumOpts = '<option value="">' + esc(S.allAlbums) + '</option>' +
      DATA.albums.map(function (a) {
        return '<option value="' + esc(a) + '"' + (state.mediaAlbum === a ? ' selected' : '') + '>' + esc(a) + '</option>';
      }).join('');

    var peopleWithMedia = DATA.peopleOrder.map(function (id) { return DATA.people[id]; }).filter(function (p) { return p.mediaIds.length > 0; });
    var personOpts = '<option value="">' + esc(S.allPeople) + '</option>' +
      peopleWithMedia.map(function (p) {
        return '<option value="' + esc(p.id) + '"' + (state.mediaPerson === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>';
      }).join('');

    app.innerHTML =
      '<div class="card"><h2>' + esc(S.mediaTitle) + '</h2>' +
        '<div class="filters">' +
          '<select id="m-album" class="select">' + albumOpts + '</select>' +
          '<select id="m-person" class="select">' + personOpts + '</select>' +
          '<select id="m-status" class="select">' +
            '<option value="all"' + (state.mediaStatus === 'all' ? ' selected' : '') + '>' + esc(S.mediaStatusAll) + '</option>' +
            '<option value="cached"' + (state.mediaStatus === 'cached' ? ' selected' : '') + '>' + esc(S.mediaStatusCached) + '</option>' +
            '<option value="remote"' + (state.mediaStatus === 'remote' ? ' selected' : '') + '>' + esc(S.mediaStatusRemote) + '</option>' +
            '<option value="missing"' + (state.mediaStatus === 'missing' ? ' selected' : '') + '>' + esc(S.mediaStatusMissing) + '</option>' +
          '</select>' +
          '<label class="filter-check"><input id="m-cutouts" type="checkbox"' + (state.showCutouts ? ' checked' : '') + '/> ' + esc(S.filterShowCutouts) + '</label>' +
        '</div>' +
        '<div id="m-count" class="muted small" style="margin-bottom:10px;"></div>' +
        '<div id="m-grid" class="media-grid"></div>' +
      '</div>';

    var update = function () {
      var allItems = DATA.mediaOrder.map(function (id) { return DATA.media[id]; });
      var totalVisiblePool = state.showCutouts ? allItems : allItems.filter(function (m) { return !m.isCutout; });
      var list = totalVisiblePool.filter(function (m) {
        if (state.mediaAlbum && m.album !== state.mediaAlbum) return false;
        if (state.mediaStatus !== 'all' && m.status !== state.mediaStatus) return false;
        if (state.mediaPerson) {
          var hit = (m.taggedIndividuals || []).some(function (t) { return t.id === state.mediaPerson; });
          if (!hit) return false;
        }
        return true;
      });
      document.getElementById('m-count').textContent = list.length + ' / ' + totalVisiblePool.length + ' · ' + S.statsCached + ': ' + DATA.stats.cachedMedia + ' / ' + DATA.stats.media;
      var grid = document.getElementById('m-grid');
      if (!list.length) {
        grid.innerHTML = '<div class="muted">' + esc(S.noMedia) + '</div>';
        return;
      }
      grid.innerHTML = list.map(mediaCardHtml).join('');
      bindImageFallbacks(grid);
      bindMediaCards(grid);
    };

    document.getElementById('m-album').addEventListener('change', function (e) { state.mediaAlbum = e.target.value; update(); });
    document.getElementById('m-person').addEventListener('change', function (e) { state.mediaPerson = e.target.value; update(); });
    document.getElementById('m-status').addEventListener('change', function (e) { state.mediaStatus = e.target.value; update(); });
    document.getElementById('m-cutouts').addEventListener('change', function (e) { state.showCutouts = e.target.checked; update(); });
    update();
  }

${getSiteChartsJs()}

  function renderCharts(typeParam, personParam) {
    setActiveNav('charts');
    if (typeParam && ['pedigree', 'fan', 'descendants', 'bowtie'].indexOf(typeParam) !== -1) {
      state.chartType = typeParam;
    }
    if (personParam && DATA.people[personParam]) {
      state.chartRootId = personParam;
      state.chartFamilyId = '';
    }
    if (!state.chartRootId || !DATA.people[state.chartRootId]) {
      state.chartRootId = DATA.meta.rootId || DATA.peopleOrder[0] || '';
    }
    var rootPerson = DATA.people[state.chartRootId];
    if (!rootPerson) {
      app.innerHTML = '<div class="card"><h2>' + esc(S.chartsTitle) + '</h2><div class="muted">' + esc(S.chartsEmpty) + '</div></div>';
      return;
    }

    var typeList = [
      { type: 'pedigree', label: S.chartPedigree },
      { type: 'fan', label: S.chartFan },
      { type: 'descendants', label: S.chartDescendants },
      { type: 'bowtie', label: S.chartBowtie },
    ];
    var typeTabs = typeList.map(function (c) {
      return '<button type="button" class="btn small' + (c.type === state.chartType ? ' active' : '') + '" data-chart-type="' + esc(c.type) + '">' + esc(c.label) + '</button>';
    }).join('');

    var genOpts = [2, 3, 4, 5, 6, 7, 8].map(function (g) {
      return '<option value="' + g + '"' + (g === state.chartGenerations ? ' selected' : '') + '>' + g + '</option>';
    }).join('');

    var fams = rootPerson.families || [];
    var coupleHtml = '';
    if (state.chartType === 'bowtie' && fams.length > 1) {
      coupleHtml = '<label class="small muted">' + esc(S.chartsCoupleLabel) + ' <select id="c-family" class="select">' +
        fams.map(function (f) {
          var lbl = f.spouseName || f.familyId;
          return '<option value="' + esc(f.familyId) + '"' + (f.familyId === state.chartFamilyId ? ' selected' : '') + '>' + esc(lbl) + '</option>';
        }).join('') +
      '</select></label>';
    }

    var svgContent = '';
    if (state.chartType === 'pedigree') svgContent = buildDynamicPedigreeSvg(rootPerson.id, state.chartGenerations);
    else if (state.chartType === 'fan') svgContent = buildDynamicFanSvg(rootPerson.id, state.chartGenerations);
    else if (state.chartType === 'descendants') svgContent = buildDynamicDescendantsSvg(rootPerson.id, state.chartGenerations);
    else if (state.chartType === 'bowtie') svgContent = buildDynamicBowtieSvg(rootPerson.id, state.chartFamilyId, Math.min(state.chartGenerations, 5));

    // Optional link to pre-rendered Stage 3 print poster when available for this root+type
    var posterEntry = null;
    (DATA.chartSets || []).forEach(function (cs) {
      if (cs.rootId !== rootPerson.id) return;
      (cs.charts || []).forEach(function (ch) {
        if (ch.type === state.chartType) posterEntry = ch;
      });
    });

    app.innerHTML =
      '<div class="card">' +
        '<h2>' + esc(S.chartsTitle) + '</h2>' +
        '<div class="chart-toolbar">' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' +
            '<div class="picker-wrap">' +
              '<input id="c-picker" class="input" style="width:100%;" type="search" autocomplete="off" placeholder="' + esc(S.chartsSearchPlaceholder) + '" value="' + esc(rootPerson.name) + '"/>' +
              '<div id="c-picker-list" class="picker-dropdown hidden"></div>' +
            '</div>' +
            coupleHtml +
            typeTabs +
            '<label class="small muted">' + esc(S.chartsGenerationsLabel) + ' <select id="c-gen" class="select" style="padding:5px 8px;">' + genOpts + '</select></label>' +
          '</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
            '<button type="button" class="btn small" id="z-out">' + esc(S.chartsZoomOut) + '</button>' +
            '<button type="button" class="btn small" id="z-reset">' + esc(S.chartsZoomReset) + '</button>' +
            '<button type="button" class="btn small" id="z-in">' + esc(S.chartsZoomIn) + '</button>' +
            '<button type="button" class="btn small" id="c-download">' + esc(S.chartsDownloadSvg) + '</button>' +
            (posterEntry ? '<a class="btn small" href="' + esc(posterEntry.file) + '" target="_blank" rel="noopener">' + esc(S.chartsOpenSvg) + '</a>' : '') +
            '<button type="button" class="btn small" id="c-print">' + esc(S.chartsPrint) + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="muted small" style="margin-bottom:8px;">' + esc(S.chartsHint) + '</div>' +
        '<div id="c-viewport" class="chart-viewport"><div id="c-canvas" class="chart-canvas">' +
          (svgContent || '<div style="padding:24px;" class="muted">' + esc(S.chartsNoFamily) + '</div>') +
        '</div></div>' +
      '</div>';

    // Searchable focal-person picker
    var picker = document.getElementById('c-picker');
    var pickerList = document.getElementById('c-picker-list');
    var showPickerMatches = function (query) {
      var q = String(query || '').trim().toLowerCase();
      var matches = DATA.peopleOrder.map(function (id) { return DATA.people[id]; }).filter(function (item) {
        return !q || item.name.toLowerCase().indexOf(q) !== -1 || item.yearSpan.toLowerCase().indexOf(q) !== -1;
      }).slice(0, 30);
      if (!matches.length) {
        pickerList.innerHTML = '<div class="picker-item muted">' + esc(S.searchNoResults) + '</div>';
      } else {
        pickerList.innerHTML = matches.map(function (item) {
          return '<button type="button" class="picker-item" data-pick-id="' + esc(item.id) + '"><strong>' + esc(item.name) + '</strong> <span class="muted small">' + esc(item.yearSpan) + '</span></button>';
        }).join('');
        pickerList.querySelectorAll('[data-pick-id]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var newId = btn.getAttribute('data-pick-id');
            state.chartRootId = newId;
            state.chartFamilyId = '';
            location.hash = '#/charts/' + encodeURIComponent(state.chartType) + '/' + encodeURIComponent(newId);
          });
        });
      }
      pickerList.classList.remove('hidden');
    };
    picker.addEventListener('focus', function () { picker.select(); showPickerMatches(''); });
    picker.addEventListener('input', function () { showPickerMatches(picker.value); });
    document.addEventListener('click', function onDocClick(ev) {
      if (!pickerList || !pickerList.isConnected) { document.removeEventListener('click', onDocClick); return; }
      if (ev.target !== picker && !pickerList.contains(ev.target)) {
        pickerList.classList.add('hidden');
      }
    });

    app.querySelectorAll('[data-chart-type]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.chartType = btn.getAttribute('data-chart-type');
        location.hash = '#/charts/' + encodeURIComponent(state.chartType) + '/' + encodeURIComponent(rootPerson.id);
      });
    });
    var genSel = document.getElementById('c-gen');
    if (genSel) {
      genSel.addEventListener('change', function (e) {
        state.chartGenerations = Number(e.target.value) || 4;
        renderCharts(state.chartType, rootPerson.id);
      });
    }
    var famSel = document.getElementById('c-family');
    if (famSel) {
      famSel.addEventListener('change', function (e) {
        state.chartFamilyId = e.target.value;
        renderCharts(state.chartType, rootPerson.id);
      });
    }

    var viewport = document.getElementById('c-viewport');
    var canvas = document.getElementById('c-canvas');
    var scale = 1, tx = 0, ty = 0;
    var dragging = false, moved = false, startX = 0, startY = 0;

    var applyTransform = function () {
      canvas.style.transform = 'translate(' + tx + 'px, ' + ty + 'px) scale(' + scale + ')';
    };
    var fitToView = function () {
      var svgEl = canvas.querySelector('svg');
      if (!svgEl) return;
      var vb = svgEl.viewBox && svgEl.viewBox.baseVal;
      var w = (vb && vb.width) || svgEl.getBoundingClientRect().width || 800;
      var h = (vb && vb.height) || svgEl.getBoundingClientRect().height || 600;
      var vw = viewport.clientWidth || 800;
      var vh = viewport.clientHeight || 500;
      scale = Math.max(0.12, Math.min(1, Math.min((vw - 24) / w, (vh - 24) / h)));
      tx = Math.max(12, (vw - w * scale) / 2);
      ty = Math.max(12, (vh - h * scale) / 2);
      applyTransform();
    };
    requestAnimationFrame(fitToView);

    document.getElementById('z-in').addEventListener('click', function () { scale = Math.min(4, scale * 1.25); applyTransform(); });
    document.getElementById('z-out').addEventListener('click', function () { scale = Math.max(0.1, scale / 1.25); applyTransform(); });
    document.getElementById('z-reset').addEventListener('click', fitToView);
    document.getElementById('c-print').addEventListener('click', function () { window.print(); });
    document.getElementById('c-download').addEventListener('click', function () {
      if (!svgContent) return;
      var blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = state.chartType + '-' + rootPerson.id + '.svg';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    });

    viewport.addEventListener('wheel', function (e) {
      e.preventDefault();
      var factor = e.deltaY < 0 ? 1.12 : 0.89;
      scale = Math.max(0.1, Math.min(4, scale * factor));
      applyTransform();
    }, { passive: false });

    viewport.addEventListener('mousedown', function (e) {
      dragging = true; moved = false;
      startX = e.clientX - tx; startY = e.clientY - ty;
      viewport.classList.add('dragging');
    });
    window.addEventListener('mousemove', function (e) {
      if (!dragging) return;
      var nx = e.clientX - startX;
      var ny = e.clientY - startY;
      if (Math.abs(nx - tx) > 3 || Math.abs(ny - ty) > 3) moved = true;
      tx = nx; ty = ny;
      applyTransform();
    });
    window.addEventListener('mouseup', function () {
      dragging = false;
      viewport.classList.remove('dragging');
    });

    var findPersonId = function (target) {
      var el = target;
      while (el && el !== canvas) {
        var pid = el.getAttribute && (el.getAttribute('data-person-id') || (el.classList && el.classList.contains('person-card') ? el.getAttribute('data-id') : null));
        if (pid && DATA.people[pid]) return pid;
        el = el.parentNode;
      }
      return null;
    };

    var clickTimer = null;
    canvas.addEventListener('click', function (e) {
      if (moved) return;
      var pid = findPersonId(e.target);
      if (!pid) return;
      if (clickTimer) clearTimeout(clickTimer);
      clickTimer = setTimeout(function () {
        clickTimer = null;
        location.hash = '#/person/' + encodeURIComponent(pid);
      }, 220);
    });
    canvas.addEventListener('dblclick', function (e) {
      if (clickTimer) { clearTimeout(clickTimer); clickTimer = null; }
      var pid = findPersonId(e.target);
      if (!pid) return;
      state.chartRootId = pid;
      state.chartFamilyId = '';
      location.hash = '#/charts/' + encodeURIComponent(state.chartType) + '/' + encodeURIComponent(pid);
    });
  }

  function route() {
    var hash = (location.hash || '#/').replace(/^#/, '');
    var parts = hash.split('/').filter(Boolean);
    if (parts.length === 0) { renderOverview(); return; }
    if (parts[0] === 'people') { renderPeople(); return; }
    if (parts[0] === 'person' && parts[1]) { renderPerson(decodeURIComponent(parts[1])); return; }
    if (parts[0] === 'families') { renderFamilies(); return; }
    if (parts[0] === 'family' && parts[1]) { renderFamily(decodeURIComponent(parts[1])); return; }
    if (parts[0] === 'sources') { renderSources(); return; }
    if (parts[0] === 'media') { renderMedia(); return; }
    if (parts[0] === 'charts') {
      renderCharts(parts[1] ? decodeURIComponent(parts[1]) : null, parts[2] ? decodeURIComponent(parts[2]) : null);
      return;
    }
    renderOverview();
  }

  window.addEventListener('hashchange', route);
  route();
})();
`;
}

