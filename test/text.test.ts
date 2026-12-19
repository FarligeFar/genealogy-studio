/**
 * ============================================================================
 * IEEE 829 Test Specification — Shared: Text Sanitization & URL Decoding
 * ============================================================================
 *
 * 1. Test Suite Identifier: TS-SHARED-TEXT
 * 2. Test Items: `src/text.ts` (`cleanNoteText`, `decodeFormUrl`)
 *
 * 3. Purpose & Features to be Tested:
 *    Verify the shared, stage-agnostic text utilities reused by Stage 1
 *    ingestion and Stages 2–5 renderers cleanly strip embedded HTML tags,
 *    decode named/numeric/double-encoded HTML entities, remove leaked inline
 *    CSS fragments, and decode form-encoded URLs.
 *
 * 4. Input / Preconditions:
 *    Synthetic strings in memory containing HTML, entities, CSS fragments, and
 *    percent-encoded URLs.
 *
 * 5. Test Cases:
 *    - TC-TXT-01: Strips HTML tags, decodes entities, and strips broken CSS.
 *    - TC-TXT-02: Decodes `application/x-www-form-urlencoded` strings and
 *      falls back safely on malformed percent sequences.
 *    - TC-TXT-03: Strips leaked `!important` margin and `data-path-to-node`
 *      HTML/CSS fragments from pasted rich-text notes.
 *    - TC-TXT-04: Escapes HTML (`&#39;`) and XML/SVG (`&apos;`) special chars.
 *
 * 6. Pass/Fail Criteria:
 *    All assertions pass with zero uncaught exceptions.
 * ============================================================================
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { cleanNoteText, decodeFormUrl, escapeHtml, escapeXml } from '../src/text.js';

describe('TS-SHARED-TEXT: Shared Text Sanitization & URL Decoding', () => {
  it('TC-TXT-01: strips HTML tags, decodes entities, and removes leaked inline CSS', () => {
    const rawNote =
      '<p>257. KAREN, f&oslash;dt i Svenstrup.<br />G&aring;rdmand, 6 B&oslash;rn &amp; Sl&aelig;gt &#230;.</p>';
    assert.equal(cleanNoteText(rawNote), '257. KAREN, født i Svenstrup.\nGårdmand, 6 Børn & Slægt æ.');

    const cssNote = `Biografi fra Tree
mal; letter-spacing: 0.3px; orphans: 2; display: inline !important;">- Forfatter ukendt
"border: 0px; margin: 0px; font-family: 'Helvetica Neue', sans-serif;">Anders blev født 1895.
izing: border-box; color: #333333; font-family: Arial; letter-s`;
    assert.equal(
      cleanNoteText(cssNote),
      'Biografi fra Tree\n- Forfatter ukendt\nAnders blev født 1895.'
    );
  });

  it('TC-TXT-02: decodes form-encoded URLs and tolerates malformed percent escapes', () => {
    assert.equal(
      decodeFormUrl('LinkedIn%3A+https%3A%2F%2Fwww.linkedin.com%2Fin%2Fexample%2F'),
      'LinkedIn: https://www.linkedin.com/in/example/'
    );
    assert.equal(decodeFormUrl('100% broken'), '100% broken');
  });

  it('TC-TXT-03: strips leaked !important margin and data-* attribute fragments', () => {
    const raw = `>0px !important;">; margin-left: 0px !important; margin-right: 0px !important;" data-path-to-node="2,2,1,1,0">Orla Hoppe deler 236,2 cM.
l>margin-right: 0px !important;" data-path-to-node="3">Da Per Munk Nielsen således deler DNA.`;
    assert.equal(
      cleanNoteText(raw),
      'Orla Hoppe deler 236,2 cM.\nDa Per Munk Nielsen således deler DNA.'
    );
  });

  it('TC-TXT-04: escapes HTML and XML/SVG special characters consistently', () => {
    const raw = `<a title="O'Brien & Co">1 < 2</a>`;
    assert.equal(escapeHtml(raw), '&lt;a title=&quot;O&#39;Brien &amp; Co&quot;&gt;1 &lt; 2&lt;/a&gt;');
    assert.equal(escapeXml(raw), '&lt;a title=&quot;O&apos;Brien &amp; Co&quot;&gt;1 &lt; 2&lt;/a&gt;');
  });
});
