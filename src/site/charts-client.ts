/**
 * Zero-dependency client-side SVG generators for the Stage 4 interactive Charts view.
 * Injected verbatim into `app.js` so dynamic charts work offline over `file://`.
 */

export function getSiteChartsJs(): string {
  return `  function getChartColors() {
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
`;
}
