/**
 * Theme-aware zero-dependency CSS for Stage 5 Slide Decks.
 * Reuses Stage 3 CHART_THEMES (classic, modern, mono) and provides clean
 * landscape Print-to-PDF pagination (`@page { size: landscape; margin: 0; }`).
 */

import { ChartThemeName } from '../charts/layout.js';
import { getTheme } from '../charts/theme.js';

export function buildSlideDeckCss(themeName: ChartThemeName): string {
  const t = getTheme(themeName);
  const darkChrome = themeName === 'mono' ? '#111111' : themeName === 'modern' ? '#0f172a' : '#2c2219';

  return `
:root {
  --bg: ${t.background};
  --card: ${t.cardFill};
  --border: ${t.cardStroke};
  --text: ${t.textPrimary};
  --text-secondary: ${t.textSecondary};
  --text-muted: ${t.textMuted};
  --accent: ${t.headerAccent};
  --male: ${t.maleAccent};
  --female: ${t.femaleAccent};
  --badge-bg: ${t.badgeFill};
  --badge-text: ${t.badgeText};
  --shadow: ${t.cardShadow};
  --font-sans: ${t.fontFamily};
  --font-serif: ${t.serifFamily};
  --chrome-bg: ${darkChrome};
}

* { box-sizing: border-box; }

html, body {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  background: var(--chrome-bg);
  color: var(--text);
  font-family: var(--font-sans);
  overflow: hidden;
  -webkit-font-smoothing: antialiased;
}

.deck-stage {
  position: relative;
  width: 100vw;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px 24px 68px;
}

.slide {
  display: none;
  position: relative;
  width: min(100%, calc((100vh - 88px) * 16 / 9));
  aspect-ratio: 16 / 9;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 10px;
  box-shadow: 0 22px 60px rgba(0, 0, 0, 0.35);
  padding: 3.4% 4.5% 3.8%;
  overflow: hidden;
  flex-direction: column;
}

.slide.active {
  display: flex;
  animation: slideIn 0.2s ease-out;
}

@keyframes slideIn {
  from { opacity: 0.35; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}

.slide-accent-bar {
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 5px;
  background: linear-gradient(90deg, var(--male) 0%, var(--accent) 50%, var(--female) 100%);
}

.slide-eyebrow {
  font-size: clamp(10px, 1vw, 13px);
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--accent);
  margin-bottom: 6px;
}

.slide-title {
  font-family: var(--font-serif);
  font-size: clamp(20px, 2.5vw, 34px);
  font-weight: 700;
  line-height: 1.15;
  color: var(--text);
  margin: 0 0 6px;
}

.slide-subtitle {
  font-size: clamp(12px, 1.15vw, 16px);
  color: var(--text-secondary);
  margin: 0 0 14px;
}

.slide-body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 14px;
  overflow: hidden;
}

.slide-footer {
  margin-top: auto;
  padding-top: 10px;
  border-top: 1px solid var(--border);
  display: flex;
  justify-content: space-between;
  font-size: clamp(10px, 0.85vw, 12px);
  color: var(--text-muted);
}

/* Title Slide */
.slide-title-layout {
  align-items: center;
  text-align: center;
  justify-content: center;
  gap: 16px;
  height: 100%;
}

.slide-title-layout .slide-title {
  font-size: clamp(28px, 4vw, 52px);
  max-width: 88%;
}

.slide-title-layout .slide-subtitle {
  font-family: var(--font-serif);
  font-size: clamp(15px, 1.6vw, 22px);
  margin: 0;
}

.title-rule {
  width: 78px;
  height: 3px;
  background: var(--accent);
  border-radius: 2px;
}

.title-portraits {
  display: flex;
  justify-content: center;
  gap: 18px;
}

.title-portrait {
  width: clamp(74px, 8.5vw, 118px);
  height: clamp(74px, 8.5vw, 118px);
  border-radius: 50%;
  object-fit: cover;
  border: 3px solid var(--card);
  box-shadow: 0 0 0 2px var(--accent), 0 8px 20px var(--shadow);
}

.badge-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}

.badge {
  display: inline-block;
  padding: 5px 12px;
  border-radius: 999px;
  background: var(--badge-bg);
  color: var(--badge-text);
  border: 1px solid var(--border);
  font-size: clamp(11px, 0.95vw, 13px);
  font-weight: 600;
}

.badge.divorced {
  border-style: dashed;
  border-color: var(--female);
  color: var(--female);
}

.slide-score-badge {
  position: absolute;
  top: 4.6%;
  right: 4.5%;
  padding: 6px 14px;
  border-radius: 999px;
  background: var(--accent);
  color: #ffffff;
  font-size: clamp(11px, 0.95vw, 13.5px);
  font-weight: 700;
  letter-spacing: 0.02em;
  box-shadow: 0 4px 12px var(--shadow);
  z-index: 3;
}

.score-legend {
  margin: 0;
  padding: 6px 12px;
  border-radius: 6px;
  background: var(--badge-bg);
  color: var(--badge-text);
  border: 1px solid var(--border);
  font-size: clamp(10px, 0.8vw, 11.5px);
  text-align: center;
}

/* Stats Slide */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

.stat-card {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 14px 16px;
  text-align: center;
}

.stat-value {
  font-family: var(--font-serif);
  font-size: clamp(20px, 2.5vw, 34px);
  font-weight: 700;
  color: var(--accent);
  line-height: 1.1;
}

.stat-label {
  margin-top: 4px;
  font-size: clamp(11px, 0.95vw, 13px);
  color: var(--text-secondary);
}

.surnames-box {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 12px 16px;
}

.surnames-box h3 {
  margin: 0 0 8px;
  font-size: clamp(12px, 1vw, 14px);
  color: var(--text-secondary);
}

/* Chart Slide */
.chart-frame {
  flex: 1;
  min-height: 0;
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.chart-frame svg {
  width: 100%;
  height: 100%;
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

/* Generation & Person Cards */
.cards-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: repeat(2, minmax(0, 1fr));
  gap: 12px;
  flex: 1;
  min-height: 0;
  height: 100%;
}

.cards-grid.few-cards {
  grid-template-rows: minmax(0, 1fr);
}

.person-card {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 10px 13px;
  display: flex;
  gap: 11px;
  min-height: 0;
  min-width: 0;
  overflow: hidden;
}

.person-card.spotlight {
  flex: 1;
  padding: 20px 24px;
  gap: 22px;
  align-items: flex-start;
}

.person-avatar {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid var(--border);
  flex-shrink: 0;
}

.person-card.spotlight .person-avatar {
  width: clamp(92px, 10vw, 138px);
  height: clamp(92px, 10vw, 138px);
}

.person-info {
  flex: 1;
  min-width: 0;
}

.person-header {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex-wrap: wrap;
}

.ahn-badge {
  font-size: 11px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--badge-bg);
  color: var(--badge-text);
}

.person-name {
  font-family: var(--font-serif);
  font-size: clamp(14px, 1.3vw, 18px);
  font-weight: 700;
  color: var(--text);
}

.person-card.spotlight .person-name {
  font-size: clamp(20px, 2vw, 28px);
}

.person-span {
  font-size: clamp(11px, 0.95vw, 13px);
  color: var(--text-muted);
  margin: 2px 0 6px;
}

.fact-list {
  margin: 3px 0 0;
  padding: 0;
  list-style: none;
  font-size: clamp(10px, 0.86vw, 12.2px);
  color: var(--text-secondary);
  line-height: 1.32;
}

.fact-list li {
  margin-bottom: 2px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.person-card.spotlight .fact-list {
  font-size: clamp(12px, 1vw, 14px);
  line-height: 1.45;
}

.person-card.spotlight .fact-list li {
  display: block;
  margin-bottom: 5px;
}

.fact-list strong {
  color: var(--text);
}

.person-note {
  margin: 8px 0 0;
  font-size: clamp(11px, 0.92vw, 13px);
  line-height: 1.45;
  color: var(--text-secondary);
  font-style: italic;
}

.person-links {
  margin-top: 8px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 11px;
}

.person-links a {
  color: var(--male);
  text-decoration: underline;
}

/* Timeline Slide */
.slide-body.couple-combined {
  display: grid;
  grid-template-rows: minmax(0, 1.12fr) minmax(0, 0.88fr);
  gap: 12px;
  justify-content: stretch;
}

.couple-partners-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  min-height: 0;
}

.timeline-split {
  display: grid;
  grid-template-columns: 1.3fr 1fr;
  gap: 14px;
  flex: 1;
  min-height: 0;
}

.panel-box {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 14px 16px;
  overflow: hidden;
}

.panel-box h3 {
  margin: 0 0 10px;
  font-family: var(--font-serif);
  font-size: clamp(14px, 1.25vw, 17px);
  color: var(--accent);
}

.timeline-list {
  list-style: none;
  margin: 0;
  padding: 0;
  font-size: clamp(11.5px, 1vw, 14px);
  line-height: 1.45;
}

.timeline-list li {
  padding: 5px 0;
  border-bottom: 1px solid var(--badge-bg);
}

.timeline-list li:last-child {
  border-bottom: none;
}

/* Gallery Slide */
.gallery-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  grid-template-rows: repeat(2, minmax(0, 1fr));
  gap: 12px;
  flex: 1;
  min-height: 0;
}

.photo-card {
  margin: 0;
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 8px;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.photo-frame {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--badge-bg);
  border-radius: 4px;
  overflow: hidden;
  position: relative;
}

.photo-frame img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.photo-fallback {
  display: none;
  font-size: 12px;
  color: var(--text-muted);
  padding: 12px;
  text-align: center;
}

.photo-frame.broken img { display: none; }
.photo-frame.broken .photo-fallback { display: block; }

.photo-caption {
  margin-top: 6px;
  font-size: clamp(10.5px, 0.85vw, 12px);
  color: var(--text-secondary);
  line-height: 1.3;
}

.photo-caption strong {
  color: var(--text);
}

.photo-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 3px;
}

.photo-tag-chip {
  display: inline-block;
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--badge-bg);
  color: var(--badge-text);
  border: 1px solid var(--border);
  font-size: clamp(9.5px, 0.78vw, 11px);
  font-weight: 600;
}

/* Sources Slide */
.sources-list {
  column-count: 2;
  column-gap: 28px;
  margin: 0;
  padding-left: 22px;
  font-size: clamp(11px, 0.92vw, 13px);
  line-height: 1.45;
  color: var(--text-secondary);
}

.sources-list li {
  margin-bottom: 6px;
  break-inside: avoid;
}

/* Colophon Slide */
.colophon-table {
  width: min(640px, 100%);
  margin: 0 auto;
  border-collapse: collapse;
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 8px;
  overflow: hidden;
  font-size: clamp(12px, 1.05vw, 15px);
}

.colophon-table th,
.colophon-table td {
  padding: 10px 16px;
  border-bottom: 1px solid var(--badge-bg);
  text-align: left;
}

.colophon-table th {
  width: 38%;
  color: var(--text-muted);
  font-weight: 600;
}

.colophon-note {
  text-align: center;
  font-family: var(--font-serif);
  color: var(--text-muted);
  font-size: clamp(12px, 1vw, 14px);
  margin-top: 10px;
}

/* Progress bar & toolbar */
.progress-track {
  position: fixed;
  left: 0; right: 0; bottom: 52px;
  height: 3px;
  background: rgba(255, 255, 255, 0.14);
  z-index: 30;
}

.progress-fill {
  height: 100%;
  width: 0;
  background: linear-gradient(90deg, var(--male), var(--female));
  transition: width 0.2s ease;
}

.toolbar {
  position: fixed;
  left: 0; right: 0; bottom: 0;
  height: 52px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  background: rgba(0, 0, 0, 0.42);
  color: #f8fafc;
  font-size: 13px;
  z-index: 30;
}

.toolbar-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.toolbar button {
  appearance: none;
  border: 1px solid rgba(255, 255, 255, 0.24);
  background: rgba(255, 255, 255, 0.1);
  color: #f8fafc;
  border-radius: 6px;
  padding: 6px 12px;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}

.toolbar button:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.22);
}

.toolbar button:disabled {
  opacity: 0.4;
  cursor: default;
}

.toolbar-hint {
  color: rgba(248, 250, 252, 0.72);
  font-size: 12px;
}

/* Overview Modal */
.overview-overlay {
  display: none;
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.92);
  z-index: 50;
  padding: 28px;
  overflow-y: auto;
  color: #f8fafc;
}

.overview-overlay.open {
  display: block;
}

.overview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
}

.overview-header h2 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 22px;
}

.overview-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 12px;
}

.overview-tile {
  text-align: left;
  background: var(--card);
  color: var(--text);
  border: 2px solid var(--border);
  border-radius: 8px;
  padding: 12px 14px;
  cursor: pointer;
}

.overview-tile.current {
  border-color: var(--male);
  box-shadow: 0 0 0 2px var(--male);
}

.overview-tile small {
  display: block;
  color: var(--text-muted);
  font-size: 11px;
  margin-bottom: 4px;
}

.overview-tile strong {
  display: block;
  font-family: var(--font-serif);
  font-size: 14px;
}

@media (max-width: 900px) {
  .stats-grid { grid-template-columns: repeat(2, 1fr); }
  .timeline-split { grid-template-columns: 1fr; }
  .toolbar-hint { display: none; }
}

/* Clean Landscape Print-to-PDF */
@page {
  size: landscape;
  margin: 0;
}

@media print {
  html, body {
    width: auto;
    height: auto;
    overflow: visible;
    background: #ffffff;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .deck-stage {
    display: block;
    width: auto;
    height: auto;
    padding: 0;
  }

  .slide,
  .slide.active {
    display: flex !important;
    width: 100vw;
    height: 100vh;
    aspect-ratio: auto;
    border: none;
    border-radius: 0;
    box-shadow: none;
    animation: none;
    break-after: page;
    page-break-after: always;
    break-inside: avoid;
  }

  .slide:last-child {
    break-after: auto;
    page-break-after: auto;
  }

  .toolbar,
  .progress-track,
  .overview-overlay {
    display: none !important;
  }
}
`;
}
