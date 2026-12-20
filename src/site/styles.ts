/**
 * Zero-dependency theme-aware CSS for the Stage 4 interactive static website.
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
