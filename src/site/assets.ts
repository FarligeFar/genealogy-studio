/**
 * Zero-dependency CSS and vanilla JS assets for the Stage 4 interactive static website.
 * Designed to work seamlessly over both `file://` and static HTTP hosting.
 */

export function getSiteCss(): string {
  return `:root {
  --bg: #faf6ee;
  --surface: #fffdf8;
  --surface-alt: #f3ece0;
  --border: #d4c4ac;
  --text: #2c2219;
  --text-muted: #6e5a47;
  --accent: #6b4c35;
  --accent-soft: #ede3d1;
  --male: #4a6b82;
  --female: #9b5a5a;
  --unknown: #7c6b5a;
  --ok: #2f6f44;
  --ok-bg: #e6f4ea;
  --warn: #8c5a14;
  --warn-bg: #fdf1da;
  --bad: #962f2f;
  --bad-bg: #fbe9e9;
  --radius: 10px;
  --shadow: 0 2px 10px rgba(44, 34, 25, 0.06);
  --font: 'Segoe UI', system-ui, -apple-system, Arial, sans-serif;
  --serif: Georgia, 'Times New Roman', serif;
}

body[data-theme="modern"] {
  --bg: #f8fafc;
  --surface: #ffffff;
  --surface-alt: #f1f5f9;
  --border: #cbd5e1;
  --text: #0f172a;
  --text-muted: #475569;
  --accent: #1e3a5f;
  --accent-soft: #e2e8f0;
  --male: #2563eb;
  --female: #be185d;
  --unknown: #64748b;
  --serif: 'Segoe UI', system-ui, -apple-system, Arial, sans-serif;
}

body[data-theme="mono"] {
  --bg: #ffffff;
  --surface: #ffffff;
  --surface-alt: #f4f4f5;
  --border: #27272a;
  --text: #111111;
  --text-muted: #52525b;
  --accent: #111111;
  --accent-soft: #e4e4e7;
  --male: #111111;
  --female: #111111;
  --unknown: #52525b;
  --shadow: none;
}

* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: var(--bg); color: var(--text); font-family: var(--font); line-height: 1.5; }
a { color: var(--accent); text-decoration: none; }
a:hover { text-decoration: underline; }

.topbar {
  position: sticky; top: 0; z-index: 40;
  background: var(--surface); border-bottom: 1px solid var(--border);
  box-shadow: var(--shadow);
}
.topbar-inner {
  max-width: 1240px; margin: 0 auto; padding: 12px 20px;
  display: flex; flex-wrap: wrap; gap: 14px; align-items: center; justify-content: space-between;
}
.brand { font-family: var(--serif); font-size: 1.25rem; font-weight: 700; color: var(--accent); }
.brand:hover { text-decoration: none; }
.nav { display: flex; flex-wrap: wrap; gap: 6px; }
.nav a {
  padding: 6px 12px; border-radius: 6px; font-size: 0.92rem; font-weight: 500;
  color: var(--text-muted); border: 1px solid transparent;
}
.nav a:hover { background: var(--surface-alt); text-decoration: none; color: var(--text); }
.nav a.active { background: var(--accent-soft); color: var(--accent); border-color: var(--border); font-weight: 600; }

.container { max-width: 1240px; margin: 0 auto; padding: 24px 20px 64px; min-height: 70vh; }

.hero {
  background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius);
  padding: 28px; box-shadow: var(--shadow); margin-bottom: 22px;
}
.hero h1 { font-family: var(--serif); margin: 0 0 8px; font-size: 2rem; color: var(--accent); }
.hero-meta { color: var(--text-muted); font-size: 0.92rem; margin-bottom: 18px; }
.search-bar {
  display: flex; flex-wrap: wrap; gap: 10px; align-items: center;
}
.input, .select {
  padding: 9px 12px; border: 1px solid var(--border); border-radius: 7px;
  background: var(--surface); color: var(--text); font-size: 0.95rem; font-family: inherit;
}
.input.grow { flex: 1 1 260px; }
.btn {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 8px 14px; border-radius: 7px; border: 1px solid var(--border);
  background: var(--surface); color: var(--text); font-size: 0.9rem; font-weight: 600;
  cursor: pointer; font-family: inherit; text-decoration: none;
}
.btn:hover { background: var(--surface-alt); text-decoration: none; }
.btn.primary { background: var(--accent); color: #fff; border-color: var(--accent); }
.btn.primary:hover { opacity: 0.92; }
.btn.small { padding: 5px 10px; font-size: 0.82rem; }
.btn.active { background: var(--accent-soft); color: var(--accent); border-color: var(--accent); }

.stats-grid {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 14px; margin-bottom: 22px;
}
.stat-card {
  background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius);
  padding: 16px; box-shadow: var(--shadow); display: block; color: inherit;
}
a.stat-card:hover { background: var(--surface-alt); border-color: var(--accent); text-decoration: none; }
.stat-value { font-size: 1.65rem; font-weight: 700; color: var(--accent); line-height: 1.2; }
.stat-label { font-size: 0.82rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.04em; margin-top: 4px; }

.card {
  background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius);
  padding: 20px; box-shadow: var(--shadow); margin-bottom: 18px;
}
.card h2, .card h3 { font-family: var(--serif); margin: 0 0 12px; color: var(--accent); }

.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.chip {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 4px 10px; border-radius: 999px; font-size: 0.85rem;
  background: var(--surface-alt); border: 1px solid var(--border); color: var(--text);
  cursor: pointer; text-decoration: none;
}
.chip:hover { background: var(--accent-soft); text-decoration: none; }
.badge {
  display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 0.74rem;
  font-weight: 600; vertical-align: middle; border: 1px solid transparent;
}
.badge.cached { background: var(--ok-bg); color: var(--ok); border-color: #b7dfc1; }
.badge.remote { background: var(--warn-bg); color: var(--warn); border-color: #ebd09c; }
.badge.missing { background: var(--bad-bg); color: var(--bad); border-color: #e6b8b8; }
.badge.divorced { background: var(--bad-bg); color: var(--bad); }
.badge.neutral { background: var(--accent-soft); color: var(--text-muted); }

.filters {
  display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-bottom: 14px;
}
.filter-check { display: inline-flex; align-items: center; gap: 6px; font-size: 0.9rem; color: var(--text); cursor: pointer; }
.muted { color: var(--text-muted); }
.small { font-size: 0.85rem; }

.people-grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px;
}
.person-tile {
  display: flex; gap: 12px; align-items: center;
  background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius);
  padding: 12px; color: var(--text); box-shadow: var(--shadow);
  border-left: 4px solid var(--unknown);
}
.person-tile.sex-M { border-left-color: var(--male); }
.person-tile.sex-F { border-left-color: var(--female); }
.person-tile:hover { background: var(--surface-alt); text-decoration: none; }
.avatar {
  width: 52px; height: 52px; border-radius: 50%; object-fit: cover; flex: 0 0 52px;
  border: 1px solid var(--border); background: var(--surface-alt);
}
.avatar-lg {
  width: 112px; height: 112px; border-radius: 12px; object-fit: cover; flex: 0 0 112px;
  border: 1px solid var(--border); background: var(--surface-alt);
}
.avatar-fallback {
  display: inline-flex; align-items: center; justify-content: center;
  font-weight: 700; color: var(--accent); background: var(--accent-soft);
}
.person-name { font-weight: 600; font-size: 0.98rem; }
.person-years { color: var(--text-muted); font-size: 0.85rem; }

.profile-header { display: flex; flex-wrap: wrap; gap: 20px; align-items: center; }
.profile-header h1 { font-family: var(--serif); margin: 0 0 6px; font-size: 1.9rem; color: var(--accent); }
.two-col { display: grid; grid-template-columns: 2fr 1fr; gap: 18px; }
@media (max-width: 860px) { .two-col { grid-template-columns: 1fr; } }

.timeline { list-style: none; padding: 0; margin: 0; }
.timeline li {
  display: grid; grid-template-columns: 130px 1fr; gap: 12px;
  padding: 10px 0; border-bottom: 1px solid var(--surface-alt);
}
.timeline li:last-child { border-bottom: none; }
.timeline-label { font-weight: 600; color: var(--text-muted); font-size: 0.9rem; }
@media (max-width: 560px) { .timeline li { grid-template-columns: 1fr; gap: 2px; } }

.note-block {
  background: var(--surface-alt); border-left: 3px solid var(--accent);
  padding: 12px 14px; border-radius: 0 6px 6px 0; margin-bottom: 10px; white-space: pre-wrap;
}

.mini-tree {
  display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; align-items: center;
}
@media (max-width: 680px) { .mini-tree { grid-template-columns: 1fr; } }
.mini-col { display: flex; flex-direction: column; gap: 8px; }
.mini-node {
  display: block; padding: 8px 10px; border-radius: 7px; border: 1px solid var(--border);
  background: var(--surface-alt); color: var(--text); font-size: 0.86rem;
}
.mini-node.current { background: var(--accent-soft); border-color: var(--accent); font-weight: 700; }
.mini-node:hover { text-decoration: none; border-color: var(--accent); }

.media-grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 14px;
}
.media-card {
  background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius);
  overflow: hidden; cursor: pointer; display: flex; flex-direction: column;
  text-align: left; padding: 0; font-family: inherit; color: var(--text);
  box-shadow: var(--shadow);
}
.media-card:hover { border-color: var(--accent); }
.media-thumb-wrap {
  aspect-ratio: 4 / 3; background: var(--surface-alt); display: flex;
  align-items: center; justify-content: center; overflow: hidden;
}
.media-thumb { width: 100%; height: 100%; object-fit: cover; display: block; }
.media-body { padding: 10px 12px; display: flex; flex-direction: column; gap: 4px; }
.media-title { font-weight: 600; font-size: 0.9rem; line-height: 1.3; }

.lightbox {
  position: fixed; inset: 0; z-index: 100; background: rgba(15, 12, 10, 0.78);
  display: flex; align-items: center; justify-content: center; padding: 20px;
}
.lightbox.hidden { display: none; }
.lightbox-panel {
  background: var(--surface); color: var(--text); border-radius: var(--radius);
  max-width: 1040px; width: 100%; max-height: 92vh; overflow: hidden;
  display: grid; grid-template-columns: 1.35fr 1fr; border: 1px solid var(--border);
}
@media (max-width: 820px) { .lightbox-panel { grid-template-columns: 1fr; max-height: 95vh; overflow-y: auto; } }
.lightbox-stage {
  background: #181410; display: flex; align-items: center; justify-content: center;
  padding: 16px; min-height: 280px;
}
.lightbox-stage img { max-width: 100%; max-height: 82vh; object-fit: contain; border-radius: 4px; }
.lightbox-stage video { max-width: 100%; max-height: 80vh; border-radius: 4px; background: #000; }
.lightbox-stage audio { width: 90%; max-width: 480px; }
.lightbox-stage .pdf-frame { width: 100%; height: 76vh; border: none; border-radius: 4px; background: #fff; }
.pdf-placeholder {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 6px; width: 100%; height: 100%; color: var(--accent); font-weight: 700;
  background: var(--accent-soft); letter-spacing: 0.06em; font-size: 0.9rem;
}
.pdf-placeholder .pdf-icon { font-size: 2rem; line-height: 1; }
.lightbox-meta { padding: 18px 20px; overflow-y: auto; max-height: 92vh; }
.lightbox-meta dl { margin: 12px 0; display: grid; grid-template-columns: 96px 1fr; gap: 6px 10px; font-size: 0.9rem; }
.lightbox-meta dt { color: var(--text-muted); font-weight: 600; }
.lightbox-meta dd { margin: 0; word-break: break-word; }

.chart-toolbar {
  display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between;
  margin-bottom: 12px;
}
.chart-viewport {
  position: relative; width: 100%; height: 68vh; min-height: 420px;
  border: 1px solid var(--border); border-radius: var(--radius);
  background: var(--surface); overflow: hidden; cursor: grab;
  user-select: none;
}
.chart-viewport.dragging { cursor: grabbing; }
.chart-canvas { transform-origin: 0 0; display: inline-block; }
.chart-canvas svg { display: block; max-width: none; height: auto; }
.chart-canvas [data-person-id], .chart-canvas .person-card[data-id] { cursor: pointer; transition: filter 0.12s ease; }
.chart-canvas [data-person-id]:hover, .chart-canvas .person-card[data-id]:hover { filter: brightness(0.94); }
.chart-canvas .person-card[data-id]:hover rect:first-of-type { stroke: var(--accent); stroke-width: 2.2; }
.picker-wrap { position: relative; min-width: 230px; }
.picker-dropdown {
  position: absolute; top: 100%; left: 0; right: 0; z-index: 60; margin-top: 4px;
  background: var(--surface); border: 1px solid var(--border); border-radius: 7px;
  box-shadow: var(--shadow); max-height: 280px; overflow-y: auto;
}
.picker-item {
  display: block; width: 100%; text-align: left; border: none; background: transparent;
  padding: 7px 10px; font-family: inherit; font-size: 0.88rem; color: var(--text); cursor: pointer;
}
.picker-item:hover { background: var(--accent-soft); }
.profile-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-left: auto; }

.source-item { padding: 12px 0; border-bottom: 1px solid var(--surface-alt); }
.source-item:last-child { border-bottom: none; }
.cite-chip { font-size: 0.75rem; color: var(--accent); background: var(--accent-soft); padding: 1px 5px; border-radius: 4px; margin-left: 3px; }

.footer {
  border-top: 1px solid var(--border); background: var(--surface);
  color: var(--text-muted); font-size: 0.85rem; padding: 16px 20px; text-align: center;
}
.hidden { display: none !important; }
`;
}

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

  function getChartColors() {
    var cs = getComputedStyle(document.body);
    var v = function (k, fb) { return (cs.getPropertyValue(k) || fb).trim(); };
    return {
      bg: v('--surface', '#fffdf8'),
      card: v('--surface', '#fffdf8'),
      stroke: v('--border', '#c9b79c'),
      text: v('--text', '#2c2219'),
      muted: v('--text-muted', '#6e5a47'),
      accent: v('--accent', '#6b4c35'),
      soft: v('--accent-soft', '#ede3d1'),
      male: v('--male', '#4a6b82'),
      female: v('--female', '#9b5a5a'),
      unknown: v('--unknown', '#8a7661'),
      pat: ['#dce6ec', '#c9d9e2', '#e4ecf0', '#bfd1dc', '#d4e1e8', '#b5cad7'],
      mat: ['#eedcdc', '#e5caca', '#f3e6e6', '#dec0c0', '#ead8d8', '#d7b5b5'],
      neutral: ['#f2e8d5', '#e9dcc3', '#f5efe2', '#e4d6ba', '#efe6d5', '#dfd0b2'],
    };
  }

  function wrapLines(text, maxChars, maxLines) {
    var clean = String(text || '').trim().replace(/\\s+/g, ' ');
    if (!clean) return [''];
    var words = clean.split(' ');
    var lines = [];
    var cur = '';
    for (var i = 0; i < words.length; i++) {
      var cand = cur ? cur + ' ' + words[i] : words[i];
      if (cand.length <= maxChars) { cur = cand; }
      else {
        if (cur) lines.push(cur);
        cur = words[i];
        if (lines.length === maxLines - 1) {
          var rest = [cur].concat(words.slice(i + 1)).join(' ');
          if (rest.length > maxChars) rest = rest.slice(0, maxChars - 1).trim() + '…';
          lines.push(rest);
          return lines;
        }
      }
    }
    if (cur) lines.push(cur);
    return lines.slice(0, maxLines);
  }

  function sexColor(p, C) {
    if (!p) return C.unknown;
    if (p.sex === 'M') return C.male;
    if (p.sex === 'F') return C.female;
    return C.unknown;
  }

  function getParentIds(personId) {
    var res = { fatherId: null, motherId: null };
    var p = DATA.people[personId];
    if (!p) return res;
    (p.parents || []).forEach(function (par) {
      if (!par.id || !DATA.people[par.id]) return;
      var parObj = DATA.people[par.id];
      if (!res.fatherId && parObj.sex === 'M') res.fatherId = par.id;
      else if (!res.motherId && parObj.sex === 'F') res.motherId = par.id;
      else if (!res.fatherId) res.fatherId = par.id;
      else if (!res.motherId) res.motherId = par.id;
    });
    return res;
  }

  function buildAncestorTree(rootId, maxGen, visited) {
    var seen = visited || {};
    var build = function (id, gen, slot, branch) {
      if (!id || !DATA.people[id] || gen > maxGen || seen[id]) return null;
      seen[id] = true;
      var par = getParentIds(id);
      var node = {
        id: id,
        person: DATA.people[id],
        gen: gen,
        slot: slot,
        ahn: Math.pow(2, gen - 1) + slot,
        branch: branch,
        father: null,
        mother: null,
      };
      if (gen < maxGen) {
        var fBranch = gen === 1 ? 'paternal' : branch;
        var mBranch = gen === 1 ? 'maternal' : branch;
        node.father = build(par.fatherId, gen + 1, slot * 2, fBranch);
        node.mother = build(par.motherId, gen + 1, slot * 2 + 1, mBranch);
      }
      return node;
    };
    return build(rootId, 1, 0, 'root');
  }

  function svgCard(p, x, y, w, h, C, ahn, clipSeq) {
    var accent = sexColor(p, C);
    var showPhoto = Boolean(p.portraitSrc && h >= 44 && w >= 120);
    var clipMarkup = '';
    var imgMarkup = '';
    var textX = x + 11;
    if (showPhoto) {
      var imgSize = Math.min(h - 12, 36);
      var rad = imgSize / 2;
      var cx = x + 9 + rad;
      var cy = y + h / 2;
      var clipId = 'dc-' + (clipSeq != null ? clipSeq : p.id) + '-' + Math.round(x) + '-' + Math.round(y);
      clipMarkup = '<clipPath id="' + esc(clipId) + '"><circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + rad.toFixed(1) + '"/></clipPath>';
      imgMarkup = '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (rad + 1).toFixed(1) + '" fill="' + C.soft + '" stroke="' + C.stroke + '" stroke-width="1"/>' +
        '<image href="' + esc(p.portraitSrc) + '" x="' + (cx - rad).toFixed(1) + '" y="' + (cy - rad).toFixed(1) + '" width="' + imgSize.toFixed(1) + '" height="' + imgSize.toFixed(1) + '" preserveAspectRatio="xMidYMid slice" clip-path="url(#' + esc(clipId) + ')"/>';
      textX = x + 9 + imgSize + 7;
    }
    var badgeW = ahn ? 34 : 0;
    var availW = Math.max(40, (x + w) - textX - (badgeW ? badgeW + 6 : 8));
    var badge = ahn ? '<rect x="' + (x + w - 34) + '" y="' + (y + 5) + '" width="28" height="14" rx="4" fill="' + C.soft + '"/><text x="' + (x + w - 20) + '" y="' + (y + 15) + '" text-anchor="middle" font-size="9" font-weight="600" fill="' + C.accent + '">' + ahn + '</text>' : '';
    var maxChars = Math.max(9, Math.floor(availW / 6.2));
    var lines = wrapLines(p.name, maxChars, 2);
    var nameMarkup = '<text x="' + textX.toFixed(1) + '" y="' + (y + 20) + '" font-size="11" font-weight="600" fill="' + C.text + '">' +
      lines.map(function (ln, i) { return i === 0 ? esc(ln) : '<tspan x="' + textX.toFixed(1) + '" dy="13">' + esc(ln) + '</tspan>'; }).join('') +
      '</text>';
    var years = String(p.yearSpan || '');
    return '<g class="person-card" data-person-id="' + esc(p.id) + '">' +
      clipMarkup +
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="7" fill="' + C.card + '" stroke="' + C.stroke + '" stroke-width="1.2"/>' +
      '<rect x="' + x + '" y="' + (y + 6) + '" width="4" height="' + (h - 12) + '" rx="2" fill="' + accent + '"/>' +
      imgMarkup +
      nameMarkup +
      '<text x="' + textX.toFixed(1) + '" y="' + (y + h - 9) + '" font-size="9.5" fill="' + C.muted + '">' + esc(years) + '</text>' +
      badge +
    '</g>';
  }

  function buildDynamicPedigreeSvg(rootId, maxGen) {
    var C = getChartColors();
    var root = buildAncestorTree(rootId, maxGen);
    if (!root) return '';
    var cardW = 190, cardH = 56, colGap = 48, rowGap = 12, padX = 28, padTop = 64, padBot = 28;
    var leaves = Math.pow(2, maxGen - 1);
    var totalH = Math.max(260, leaves * (cardH + rowGap) - rowGap);
    var width = padX * 2 + maxGen * cardW + (maxGen - 1) * colGap;
    var height = padTop + totalH + padBot;
    var links = [], cards = [], headers = [];

    for (var g = 1; g <= maxGen; g++) {
      var gx = padX + (g - 1) * (cardW + colGap);
      headers.push('<text x="' + (gx + cardW / 2) + '" y="36" text-anchor="middle" font-size="11" font-weight="600" fill="' + C.muted + '">Gen ' + g + '</text>');
    }
    var pos = function (node) {
      var count = Math.pow(2, node.gen - 1);
      var slotH = totalH / count;
      var x = padX + (node.gen - 1) * (cardW + colGap);
      var y = padTop + node.slot * slotH + (slotH - cardH) / 2;
      return { x: x, y: y, cy: y + cardH / 2 };
    };
    var walk = function (node) {
      if (!node) return;
      var p = pos(node);
      cards.push(svgCard(node.person, p.x, p.y, cardW, cardH, C, node.ahn));
      [node.father, node.mother].forEach(function (child) {
        if (!child) return;
        var cp = pos(child);
        var mx = p.x + cardW + colGap / 2;
        links.push('<path d="M ' + (p.x + cardW) + ' ' + p.cy + ' H ' + mx + ' V ' + cp.cy + ' H ' + cp.x + '" fill="none" stroke="' + C.muted + '" stroke-width="1.3"/>');
        walk(child);
      });
    };
    walk(root);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + ' ' + height + '" width="' + width + '" height="' + height + '" style="background:' + C.bg + ';font-family:var(--font);">' +
      headers.join('') + links.join('') + cards.join('') + '</svg>';
  }

  function polar(cx, cy, r, deg) {
    var rad = (deg * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  function wedgePath(cx, cy, rIn, rOut, a0, a1) {
    var p0 = polar(cx, cy, rOut, a0), p1 = polar(cx, cy, rOut, a1);
    var p2 = polar(cx, cy, rIn, a1), p3 = polar(cx, cy, rIn, a0);
    var large = (a1 - a0) > 180 ? 1 : 0;
    return 'M ' + p0.x.toFixed(1) + ' ' + p0.y.toFixed(1) +
      ' A ' + rOut + ' ' + rOut + ' 0 ' + large + ' 1 ' + p1.x.toFixed(1) + ' ' + p1.y.toFixed(1) +
      ' L ' + p2.x.toFixed(1) + ' ' + p2.y.toFixed(1) +
      ' A ' + rIn + ' ' + rIn + ' 0 ' + large + ' 0 ' + p3.x.toFixed(1) + ' ' + p3.y.toFixed(1) + ' Z';
  }

  function buildDynamicFanSvg(rootId, maxGen) {
    var C = getChartColors();
    var root = buildAncestorTree(rootId, maxGen);
    if (!root) return '';
    var innerR = 92, ringW = maxGen >= 6 ? 72 : 88;
    var outerR = innerR + Math.max(1, maxGen - 1) * ringW;
    var pad = 42, width = (outerR + pad) * 2, height = outerR + pad + 56;
    var cx = width / 2, cy = outerR + pad;
    var byKey = {};
    var collect = function (n) {
      if (!n) return;
      byKey[n.gen + ':' + n.slot] = n;
      collect(n.father); collect(n.mother);
    };
    collect(root);

    var wedges = [], labels = [];
    for (var g = 2; g <= maxGen; g++) {
      var slots = Math.pow(2, g - 1);
      var rIn = innerR + (g - 2) * ringW, rOut = rIn + ringW;
      var step = 180 / slots;
      for (var s = 0; s < slots; s++) {
        var a0 = 180 + s * step, a1 = a0 + step, midA = (a0 + a1) / 2, midR = (rIn + rOut) / 2;
        var node = byKey[g + ':' + s];
        var fill = node
          ? (node.branch === 'paternal' ? C.pat[(g - 2) % C.pat.length] : C.mat[(g - 2) % C.mat.length])
          : C.neutral[(g - 2) % C.neutral.length];
        var d = wedgePath(cx, cy, rIn, rOut, a0, a1);
        var attr = node ? ' data-person-id="' + esc(node.id) + '"' : '';
        wedges.push('<path d="' + d + '"' + attr + ' fill="' + fill + '" fill-opacity="' + (node ? '1' : '0.4') + '" stroke="' + C.stroke + '" stroke-width="1"/>');
        if (!node) continue;
        var lp = polar(cx, cy, midR, midA);
        var isRad = g >= 5;
        var rot = isRad ? (midA < 270 ? midA - 180 : midA) : midA + 90;
        var span = isRad ? ringW - 14 : ((step * Math.PI) / 180) * midR - 14;
        var fs = g <= 2 ? 11.5 : g === 3 ? 10 : g === 4 ? 9 : 8;
        var mc = Math.max(7, Math.floor(span / (fs * 0.54)));
        var ls = wrapLines(node.person.name, mc, 2);
        var nm = '<text x="0" y="-4" text-anchor="middle" font-size="' + fs + '" font-weight="600" fill="' + C.text + '">' +
          ls.map(function (ln, i) { return i === 0 ? esc(ln) : '<tspan x="0" dy="' + (fs * 1.15).toFixed(1) + '">' + esc(ln) + '</tspan>'; }).join('') +
          '</text>';
        labels.push('<g data-person-id="' + esc(node.id) + '" transform="translate(' + lp.x.toFixed(1) + ',' + lp.y.toFixed(1) + ') rotate(' + rot.toFixed(1) + ')">' + nm + '</g>');
      }
    }
    var semi = 'M ' + (cx - innerR) + ' ' + cy + ' A ' + innerR + ' ' + innerR + ' 0 0 1 ' + (cx + innerR) + ' ' + cy + ' Z';
    wedges.push('<path d="' + semi + '" data-person-id="' + esc(root.id) + '" fill="' + C.card + '" stroke="' + C.accent + '" stroke-width="1.8"/>');
    var rootPhoto = '';
    if (root.person.portraitSrc) {
      var pRad = 24, pCx = cx, pCy = cy - innerR + 34;
      rootPhoto = '<clipPath id="dc-fan-root"><circle cx="' + pCx + '" cy="' + pCy + '" r="' + pRad + '"/></clipPath>' +
        '<circle cx="' + pCx + '" cy="' + pCy + '" r="' + (pRad + 1.5) + '" fill="' + C.soft + '" stroke="' + C.stroke + '" stroke-width="1.2"/>' +
        '<image href="' + esc(root.person.portraitSrc) + '" x="' + (pCx - pRad) + '" y="' + (pCy - pRad) + '" width="' + (pRad * 2) + '" height="' + (pRad * 2) + '" preserveAspectRatio="xMidYMid slice" clip-path="url(#dc-fan-root)"/>';
    }
    var rl = wrapLines(root.person.name, 22, 2);
    var rootTextY = root.person.portraitSrc ? cy - 28 : cy - 44;
    var rootYearY = root.person.portraitSrc ? cy - 4 : cy - 14;
    labels.push('<g data-person-id="' + esc(root.id) + '">' + rootPhoto +
      '<text x="' + cx + '" y="' + rootTextY + '" text-anchor="middle" font-size="11.5" font-weight="700" fill="' + C.text + '">' +
      rl.map(function (ln, i) { return i === 0 ? esc(ln) : '<tspan x="' + cx + '" dy="13">' + esc(ln) + '</tspan>'; }).join('') +
      '</text><text x="' + cx + '" y="' + rootYearY + '" text-anchor="middle" font-size="9.5" fill="' + C.muted + '">' + esc(root.person.yearSpan) + '</text></g>');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + ' ' + height + '" width="' + width + '" height="' + height + '" style="background:' + C.bg + ';font-family:var(--font);">' +
      wedges.join('') + labels.join('') + '</svg>';
  }

  function buildDynamicDescendantsSvg(rootId, maxGen) {
    var C = getChartColors();
    var p0 = DATA.people[rootId];
    if (!p0) return '';
    var visited = {};
    var cardW = 172, cardH = 60, gapX = 16, pairGap = 18, pad = 36;
    var railStep = 11, baseDropGap = 52;

    var buildNode = function (id, gen) {
      if (!id || !DATA.people[id] || gen > maxGen || visited[id]) return null;
      visited[id] = true;
      var p = DATA.people[id];
      var unions = [];
      if (gen < maxGen) {
        (p.families || []).forEach(function (fam) {
          var kids = [];
          (fam.children || []).forEach(function (c) {
            var kn = buildNode(c.id, gen + 1);
            if (kn) kids.push(kn);
          });
          unions.push({ familyId: fam.familyId, spouse: fam.spouseId ? DATA.people[fam.spouseId] : null, isDivorced: Boolean(fam.isDivorced), children: kids });
        });
      }
      return { id: id, person: p, gen: gen, unions: unions, w: 0, ownW: 0, extraTop: 0, busH: 0 };
    };

    var root = buildNode(rootId, 1);
    var measure = function (n) {
      var spouseCount = n.unions.filter(function (u) { return Boolean(u.spouse); }).length;
      n.extraTop = spouseCount > 1 ? 14 + (spouseCount - 1) * railStep : 0;
      n.busH = 0;

      // Measure every child subtree and group width per union
      n.unions.forEach(function (u) {
        var kw = 0;
        u.children.forEach(function (c, i) {
          measure(c);
          kw += c.w + (i > 0 ? gapX : 0);
        });
        u.kidsW = kw;
      });

      if (spouseCount > 1) {
        // Multi-partner mode: each union owns its own horizontal column so children sit straight under their mother
        var totalColW = cardW; // blood descendant column on the left
        n.unions.forEach(function (u) {
          var colW = Math.max(u.spouse ? cardW : 0, u.kidsW);
          if (colW === 0) return;
          u.colW = colW;
          totalColW += pairGap + colW;
        });
        n.ownW = totalColW;
        n.w = totalColW;
        n.multiCol = true;
      } else {
        // Single-union (or 0-partner) mode: compact centered layout
        n.multiCol = false;
        n.ownW = cardW + spouseCount * (cardW + pairGap);
        var kidsW = 0;
        var allKids = [];
        n.unions.forEach(function (u) { u.children.forEach(function (c) { allKids.push(c); }); });
        allKids.forEach(function (c, i) {
          kidsW += c.w + (i > 0 ? gapX : 0);
        });
        n.w = Math.max(n.ownW, kidsW);
      }
    };
    measure(root);

    // Track max row clearance per generation so siblings align on clean horizontal bands
    var maxExtraTopByGen = {};
    var collectGenMetrics = function (n) {
      if ((maxExtraTopByGen[n.gen] || 0) < n.extraTop) maxExtraTopByGen[n.gen] = n.extraTop;
      n.unions.forEach(function (u) { u.children.forEach(collectGenMetrics); });
    };
    collectGenMetrics(root);

    var cards = [], links = [];
    var maxX = 0, maxY = 0;
    var clipSeq = 0;

    var drawUnionChildren = function (u, anchorX, anchorY, busY, startLeftX, nextBandTopY, childCardTopY) {
      if (!u.children.length) return;
      var centers = [];
      var cx = startLeftX;
      u.children.forEach(function (c) {
        var bloodCenter = place(c, cx, nextBandTopY);
        centers.push(bloodCenter);
        cx += c.w + gapX;
      });
      if (u.children.length === 1 && Math.abs(centers[0] - anchorX) < 2) {
        links.push('<line x1="' + anchorX.toFixed(1) + '" y1="' + anchorY.toFixed(1) + '" x2="' + anchorX.toFixed(1) + '" y2="' + childCardTopY + '" stroke="' + C.muted + '" stroke-width="1.4"/>');
        return;
      }
      var spanMin = Math.min(anchorX, Math.min.apply(null, centers));
      var spanMax = Math.max(anchorX, Math.max.apply(null, centers));
      links.push('<line x1="' + anchorX.toFixed(1) + '" y1="' + anchorY.toFixed(1) + '" x2="' + anchorX.toFixed(1) + '" y2="' + busY + '" stroke="' + C.muted + '" stroke-width="1.4"/>');
      if (spanMax - spanMin > 1) {
        links.push('<line x1="' + spanMin.toFixed(1) + '" y1="' + busY + '" x2="' + spanMax.toFixed(1) + '" y2="' + busY + '" stroke="' + C.muted + '" stroke-width="1.4"/>');
      }
      centers.forEach(function (ccx) {
        links.push('<line x1="' + ccx.toFixed(1) + '" y1="' + busY + '" x2="' + ccx.toFixed(1) + '" y2="' + childCardTopY + '" stroke="' + C.muted + '" stroke-width="1.4"/>');
      });
    };

    var place = function (n, leftX, bandTopY) {
      var genExtraTop = maxExtraTopByGen[n.gen] || 0;
      var topY = bandTopY + genExtraTop;
      var busY = topY + cardH + 18;
      var nextBandTopY = topY + cardH + baseDropGap;
      var nextGenExtraTop = maxExtraTopByGen[n.gen + 1] || 0;
      var childCardTopY = nextBandTopY + nextGenExtraTop;

      if (n.multiCol) {
        // Blood descendant on the left; each partner column centered directly over her own children
        var bloodX = leftX;
        var bloodCX = bloodX + cardW / 2;
        cards.push(svgCard(n.person, bloodX, topY, cardW, cardH, C, null, clipSeq++));
        if (bloodX + cardW > maxX) maxX = bloodX + cardW;
        if (topY + cardH > maxY) maxY = topY + cardH;

        var colLeft = bloodX + cardW + pairGap;
        var partnerIdx = 0;
        n.unions.forEach(function (u) {
          var colW = u.colW || 0;
          if (colW === 0) return;
          var dash = u.isDivorced ? ' stroke-dasharray="4 4"' : '';
          var colCenter = colLeft + colW / 2;
          var anchorX = colCenter;
          var anchorY = topY + cardH;

          if (u.spouse) {
            var pX = colCenter - cardW / 2;
            cards.push(svgCard(u.spouse, pX, topY, cardW, cardH, C, null, clipSeq++));
            if (pX + cardW > maxX) maxX = pX + cardW;
            if (partnerIdx === 0 && Math.abs(pX - (bloodX + cardW) - pairGap) < 2) {
              var midY = topY + cardH / 2;
              links.push('<line x1="' + (bloodX + cardW) + '" y1="' + midY + '" x2="' + pX + '" y2="' + midY + '" stroke="' + C.muted + '" stroke-width="1.6"' + dash + '/>');
            } else {
              var railY = topY - 10 - (partnerIdx - (partnerIdx === 0 ? 0 : 1)) * railStep;
              var attachX = bloodCX + Math.min(cardW * 0.38, partnerIdx * 8);
              links.push('<path d="M ' + attachX.toFixed(1) + ' ' + topY + ' V ' + railY + ' H ' + colCenter.toFixed(1) + ' V ' + topY + '" fill="none" stroke="' + C.muted + '" stroke-width="1.4"' + dash + '/>');
            }
            partnerIdx += 1;
          }

          if (u.children.length > 0) {
            var kidsLeft = colCenter - u.kidsW / 2;
            drawUnionChildren(u, anchorX, anchorY, busY, kidsLeft, nextBandTopY, childCardTopY);
          }
          colLeft += colW + pairGap;
        });
        return bloodCX;
      }

      // Single-union / 0-partner compact centered layout
      var startX = leftX + (n.w - n.ownW) / 2;
      var bloodCXSingle = startX + cardW / 2;
      cards.push(svgCard(n.person, startX, topY, cardW, cardH, C, null, clipSeq++));
      if (startX + n.ownW > maxX) maxX = startX + n.ownW;
      if (topY + cardH > maxY) maxY = topY + cardH;

      var anchorXSingle = bloodCXSingle;
      var anchorYSingle = topY + cardH;
      var u0 = n.unions[0];
      if (u0 && u0.spouse) {
        var spX = startX + cardW + pairGap;
        cards.push(svgCard(u0.spouse, spX, topY, cardW, cardH, C, null, clipSeq++));
        var dash0 = u0.isDivorced ? ' stroke-dasharray="4 4"' : '';
        var midYSingle = topY + cardH / 2;
        links.push('<line x1="' + (startX + cardW) + '" y1="' + midYSingle + '" x2="' + spX + '" y2="' + midYSingle + '" stroke="' + C.muted + '" stroke-width="1.6"' + dash0 + '/>');
        anchorXSingle = (startX + cardW + spX) / 2;
        anchorYSingle = midYSingle;
      }
      var allKids = [];
      n.unions.forEach(function (u) { u.children.forEach(function (c) { allKids.push(c); }); });
      if (allKids.length > 0) {
        var totalKW = 0;
        allKids.forEach(function (c, i) { totalKW += c.w + (i > 0 ? gapX : 0); });
        drawUnionChildren({ children: allKids }, anchorXSingle, anchorYSingle, busY, leftX + (n.w - totalKW) / 2, nextBandTopY, childCardTopY);
      }
      return bloodCXSingle;
    };

    place(root, pad, pad);
    var width = Math.max(460, maxX + pad);
    var height = Math.max(240, maxY + pad + 34);
    var legY = height - 16;
    var legX = width / 2;
    var legend = '<g font-size="10.5" fill="' + C.muted + '">' +
      '<line x1="' + (legX - 150) + '" y1="' + (legY - 3) + '" x2="' + (legX - 122) + '" y2="' + (legY - 3) + '" stroke="' + C.muted + '" stroke-width="1.5"/>' +
      '<text x="' + (legX - 116) + '" y="' + legY + '">' + esc(S.legendUnion || 'Union / Married') + '</text>' +
      '<line x1="' + (legX + 10) + '" y1="' + (legY - 3) + '" x2="' + (legX + 38) + '" y2="' + (legY - 3) + '" stroke="' + C.muted + '" stroke-width="1.5" stroke-dasharray="4 4"/>' +
      '<text x="' + (legX + 44) + '" y="' + legY + '">' + esc(S.legendDivorced || 'Divorced / Separated') + '</text>' +
    '</g>';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + ' ' + height + '" width="' + width + '" height="' + height + '" style="background:' + C.bg + ';font-family:var(--font);">' +
      links.join('') + cards.join('') + legend + '</svg>';
  }

  function buildDynamicBowtieSvg(rootId, familyId, maxGen) {
    var C = getChartColors();
    var p = DATA.people[rootId];
    if (!p) return '';
    var famRef = (p.families || []).find(function (f) { return f.familyId === familyId; }) || (p.families && p.families[0]);
    if (!famRef || !DATA.families[famRef.familyId]) return '';
    var fam = DATA.families[famRef.familyId];
    var leftId = fam.husbandId || rootId;
    var rightId = fam.wifeId || (famRef.spouseId || null);
    var leftTree = buildAncestorTree(leftId, maxGen, {});
    var rightTree = rightId ? buildAncestorTree(rightId, maxGen, {}) : null;

    var cardW = 162, cardH = 50, colGap = 28, rowGap = 10, centerGap = 54, pad = 28;
    var wingLeaves = Math.pow(2, maxGen - 1);
    var wingH = Math.max(180, wingLeaves * (cardH + rowGap) - rowGap);
    var wingW = maxGen * cardW + (maxGen - 1) * colGap;
    var centerX = pad + wingW + centerGap / 2;
    var kids = (fam.children || []).filter(function (c) { return DATA.people[c.id]; });
    var kidsRowY = pad + wingH + 34;
    var height = kidsRowY + (kids.length ? cardH + pad : pad);
    var width = pad * 2 + wingW * 2 + centerGap;

    var links = [], cards = [];
    var drawWing = function (root, dir) {
      if (!root) return;
      var pos = function (n) {
        var count = Math.pow(2, n.gen - 1);
        var slotH = wingH / count;
        var y = pad + n.slot * slotH + (slotH - cardH) / 2;
        var x = dir === -1
          ? centerX - centerGap / 2 - (n.gen - 1) * (cardW + colGap) - cardW
          : centerX + centerGap / 2 + (n.gen - 1) * (cardW + colGap);
        return { x: x, y: y, cy: y + cardH / 2 };
      };
      var walk = function (n) {
        if (!n) return;
        var pt = pos(n);
        cards.push(svgCard(n.person, pt.x, pt.y, cardW, cardH, C));
        [n.father, n.mother].forEach(function (ch) {
          if (!ch) return;
          var cp = pos(ch);
          var sx = dir === -1 ? pt.x : pt.x + cardW;
          var ex = dir === -1 ? cp.x + cardW : cp.x;
          var mx = (sx + ex) / 2;
          links.push('<path d="M ' + sx + ' ' + pt.cy + ' H ' + mx + ' V ' + cp.cy + ' H ' + ex + '" fill="none" stroke="' + C.muted + '" stroke-width="1.3"/>');
          walk(ch);
        });
      };
      walk(root);
    };
    drawWing(leftTree, -1);
    drawWing(rightTree, 1);

    if (leftTree && rightTree) {
      var dash = fam.isDivorced ? ' stroke-dasharray="4 4"' : '';
      var cy = pad + wingH / 2;
      links.push('<line x1="' + (centerX - centerGap / 2) + '" y1="' + cy + '" x2="' + (centerX + centerGap / 2) + '" y2="' + cy + '" stroke="' + C.muted + '" stroke-width="1.8"' + dash + '/>');
    }
    if (kids.length > 0) {
      var totalKW = kids.length * cardW + (kids.length - 1) * 14;
      var kx = centerX - totalKW / 2;
      var busY = kidsRowY - 16;
      var cyTop = pad + wingH / 2;
      links.push('<line x1="' + centerX + '" y1="' + cyTop + '" x2="' + centerX + '" y2="' + busY + '" stroke="' + C.muted + '" stroke-width="1.4"/>');
      if (kids.length > 1) {
        links.push('<line x1="' + (kx + cardW / 2) + '" y1="' + busY + '" x2="' + (kx + totalKW - cardW / 2) + '" y2="' + busY + '" stroke="' + C.muted + '" stroke-width="1.3"/>');
      }
      kids.forEach(function (c) {
        var cp = DATA.people[c.id];
        cards.push(svgCard(cp, kx, kidsRowY, cardW, cardH, C));
        links.push('<line x1="' + (kx + cardW / 2) + '" y1="' + busY + '" x2="' + (kx + cardW / 2) + '" y2="' + kidsRowY + '" stroke="' + C.muted + '" stroke-width="1.3"/>');
        kx += cardW + 14;
      });
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + ' ' + height + '" width="' + width + '" height="' + height + '" style="background:' + C.bg + ';font-family:var(--font);">' +
      links.join('') + cards.join('') + '</svg>';
  }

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
