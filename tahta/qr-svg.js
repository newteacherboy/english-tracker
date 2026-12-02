/* Minimal zero-dependency QR Code (Byte mode, ECC Level M, Versions 1–10) SVG generator.
   Standard ISO/IEC 18004 encoding for crisp, classroom-scannable SVG output. */
(function (root) {
  'use strict';

  // GF(256) with primitive polynomial 0x11d
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  }
  const gfMul = (a, b) => (a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]]);

  function rsGenerator(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsRemainder(data, ecLen) {
    const gen = rsGenerator(ecLen);
    const rem = new Uint8Array(ecLen);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ rem[0];
      rem.copyWithin(0, 1);
      rem[ecLen - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < ecLen; j++) {
          rem[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return rem;
  }

  // Version table for ECC Level M: [version, totalDataBytes, ecPerBlock, [[numBlocks, dataBytesPerBlock], ...], alignmentCenters]
  const VERSIONS_M = [
    null,
    { v: 1, cap: 16, ec: 10, blocks: [[1, 16]], align: [] },
    { v: 2, cap: 28, ec: 16, blocks: [[1, 28]], align: [6, 18] },
    { v: 3, cap: 44, ec: 26, blocks: [[1, 44]], align: [6, 22] },
    { v: 4, cap: 64, ec: 18, blocks: [[2, 32]], align: [6, 26] },
    { v: 5, cap: 86, ec: 24, blocks: [[2, 43]], align: [6, 30] },
    { v: 6, cap: 108, ec: 16, blocks: [[4, 27]], align: [6, 34] },
    { v: 7, cap: 124, ec: 18, blocks: [[4, 31]], align: [6, 22, 38] },
    { v: 8, cap: 154, ec: 22, blocks: [[2, 38], [2, 39]], align: [6, 24, 42] },
    { v: 9, cap: 182, ec: 22, blocks: [[3, 36], [2, 37]], align: [6, 26, 46] },
    { v: 10, cap: 216, ec: 26, blocks: [[4, 43], [1, 44]], align: [6, 28, 50] },
  ];

  // Precomputed 15-bit format info for Level M (00) with mask 0..7 (BCH + XOR 0x5412)
  const FORMAT_BITS_M = [
    0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0,
  ];

  // Precomputed 18-bit version info for versions 7..10
  const VERSION_BITS = {
    7: 0x07c94,
    8: 0x085bc,
    9: 0x09a99,
    10: 0x0a4d3,
  };

  function encodeBytes(text) {
    const bytes = typeof TextEncoder !== 'undefined'
      ? Array.from(new TextEncoder().encode(String(text)))
      : Array.from(unescape(encodeURIComponent(String(text))), c => c.charCodeAt(0));

    let spec = null;
    for (let v = 1; v < VERSIONS_M.length; v++) {
      const overhead = v <= 9 ? 2 : 3; // 4-bit mode + 8/16-bit len + 4-bit terminator
      if (bytes.length + overhead <= VERSIONS_M[v].cap) {
        spec = VERSIONS_M[v];
        break;
      }
    }
    if (!spec) throw new Error('QR payload too long');

    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };

    // Byte mode indicator (0100)
    pushBits(0b0100, 4);
    pushBits(bytes.length, spec.v <= 9 ? 8 : 16);
    for (const b of bytes) pushBits(b, 8);

    const totalBits = spec.cap * 8;
    const term = Math.min(4, totalBits - bits.length);
    for (let i = 0; i < term; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataBytes = [];
    for (let i = 0; i < bits.length; i += 8) {
      let val = 0;
      for (let j = 0; j < 8; j++) val = (val << 1) | bits[i + j];
      dataBytes.push(val);
    }
    let padToggle = 0;
    while (dataBytes.length < spec.cap) {
      dataBytes.push(padToggle === 0 ? 0xec : 0x11);
      padToggle ^= 1;
    }

    // Split into RS blocks & interleave
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (const [count, size] of spec.blocks) {
      for (let i = 0; i < count; i++) {
        const chunk = dataBytes.slice(offset, offset + size);
        offset += size;
        dataBlocks.push(chunk);
        ecBlocks.push(Array.from(rsRemainder(chunk, spec.ec)));
      }
    }

    const codewords = [];
    const maxDataLen = Math.max(...dataBlocks.map(b => b.length));
    for (let i = 0; i < maxDataLen; i++) {
      for (const blk of dataBlocks) if (i < blk.length) codewords.push(blk[i]);
    }
    for (let i = 0; i < spec.ec; i++) {
      for (const blk of ecBlocks) codewords.push(blk[i]);
    }

    return { spec, codewords };
  }

  function buildMatrix(text) {
    const { spec, codewords } = encodeBytes(text);
    const size = spec.v * 4 + 17;
    const mod = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    const setFunc = (r, c, val) => {
      if (r < 0 || c < 0 || r >= size || c >= size) return;
      mod[r][c] = val ? 1 : 0;
      isFunc[r][c] = 1;
    };

    const drawFinder = (top, left) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = top + dr;
          const c = left + dc;
          if (r < 0 || c < 0 || r >= size || c >= size) continue;
          const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const inCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setFunc(r, c, inOuter && (onBorder || inCenter));
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    // Alignment patterns
    const centers = spec.align;
    for (let i = 0; i < centers.length; i++) {
      for (let j = 0; j < centers.length; j++) {
        const cr = centers[i];
        const cc = centers[j];
        if ((cr === 6 && cc === 6) || (cr === 6 && cc === size - 7) || (cr === size - 7 && cc === 6)) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dist = Math.max(Math.abs(dr), Math.abs(dc));
            setFunc(cr + dr, cc + dc, dist === 2 || dist === 0);
          }
        }
      }
    }

    // Reserve format areas + dark module
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        setFunc(8, i, 0);
        setFunc(i, 8, 0);
      }
    }
    for (let i = 0; i < 8; i++) {
      setFunc(8, size - 1 - i, 0);
      setFunc(size - 1 - i, 8, 0);
    }
    setFunc(size - 8, 8, 1);

    // Version info for v >= 7
    if (spec.v >= 7) {
      const vbits = VERSION_BITS[spec.v];
      for (let i = 0; i < 18; i++) {
        const bit = (vbits >>> i) & 1;
        const r = Math.floor(i / 3);
        const c = size - 11 + (i % 3);
        setFunc(r, c, bit);
        setFunc(c, r, bit);
      }
    }

    // Place data bits in zigzag columns
    let bitIdx = 0;
    const totalDataBits = codewords.length * 8;
    let upward = true;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        const r = upward ? size - 1 - vert : vert;
        for (let lr = 0; lr < 2; lr++) {
          const c = right - lr;
          if (!isFunc[r][c]) {
            let bit = 0;
            if (bitIdx < totalDataBits) {
              bit = (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
            }
            mod[r][c] = bit;
            bitIdx++;
          }
        }
      }
      upward = !upward;
    }

    // Mask evaluation (0..7)
    const maskCond = [
      (r, c) => (r + c) % 2 === 0,
      (r) => r % 2 === 0,
      (_, c) => c % 3 === 0,
      (r, c) => (r + c) % 3 === 0,
      (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
      (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
      (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
      (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
    ];

    function applyFormat(grid, mask) {
      const bits = FORMAT_BITS_M[mask];
      for (let i = 0; i <= 5; i++) grid[8][i] = (bits >>> (14 - i)) & 1;
      grid[8][7] = (bits >>> 8) & 1;
      grid[8][8] = (bits >>> 7) & 1;
      grid[7][8] = (bits >>> 6) & 1;
      for (let i = 0; i <= 5; i++) grid[5 - i][8] = (bits >>> (5 - i)) & 1;

      for (let i = 0; i < 8; i++) grid[8][size - 1 - i] = (bits >>> i) & 1;
      for (let i = 0; i < 7; i++) grid[size - 1 - i][8] = (bits >>> (14 - i)) & 1;
      grid[size - 8][8] = 1;
    }

    function penalty(grid) {
      let score = 0;
      for (let r = 0; r < size; r++) {
        let run = 1;
        for (let c = 1; c < size; c++) {
          if (grid[r][c] === grid[r][c - 1]) run++;
          else { if (run >= 5) score += 3 + (run - 5); run = 1; }
        }
        if (run >= 5) score += 3 + (run - 5);
      }
      for (let c = 0; c < size; c++) {
        let run = 1;
        for (let r = 1; r < size; r++) {
          if (grid[r][c] === grid[r - 1][c]) run++;
          else { if (run >= 5) score += 3 + (run - 5); run = 1; }
        }
        if (run >= 5) score += 3 + (run - 5);
      }
      for (let r = 0; r < size - 1; r++) {
        for (let c = 0; c < size - 1; c++) {
          const v = grid[r][c];
          if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) score += 3;
        }
      }
      let dark = 0;
      for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (grid[r][c]) dark++;
      const pct = (dark * 100) / (size * size);
      score += Math.floor(Math.abs(pct - 50) / 5) * 10;
      return score;
    }

    let bestGrid = null;
    let bestScore = Infinity;
    for (let m = 0; m < 8; m++) {
      const grid = mod.map((row, r) => {
        const out = new Uint8Array(row);
        for (let c = 0; c < size; c++) {
          if (!isFunc[r][c] && maskCond[m](r, c)) out[c] ^= 1;
        }
        return out;
      });
      applyFormat(grid, m);
      const s = penalty(grid);
      if (s < bestScore) {
        bestScore = s;
        bestGrid = grid;
      }
    }

    return { size, grid: bestGrid, version: spec.v };
  }

  function toSvg(text, options) {
    const opts = options || {};
    const margin = Number.isInteger(opts.margin) ? opts.margin : 4;
    const fg = opts.fg || '#102a36';
    const bg = opts.bg || '#ffffff';
    const { size, grid } = buildMatrix(text);
    const total = size + margin * 2;
    let path = '';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c]) {
          path += `M${c + margin},${r + margin}h1v1h-1z`;
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges" role="img" aria-label="Akıllı Tahta QR Kodu"><rect width="${total}" height="${total}" fill="${bg}"/><path d="${path}" fill="${fg}"/></svg>`;
  }

  const api = { buildMatrix, toSvg };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.DMQrSvg = api;
})(typeof window !== 'undefined' ? window : globalThis);
