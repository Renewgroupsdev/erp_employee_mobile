// Makes docs/test-barcodes.html: Code 128 barcodes of the mock data, to scan from a screen or a print-out.
// Run: node docs/gen-test-barcodes.js
const fs = require('fs');
const path = require('path');

const PATTERNS = ['212222','222122','222221','121223','121322','131222','122213','122312','132212','221213','221312','231212','112232','122132','122231','113222','123122','123221','223211','221132','221231','213212','223112','312131','311222','321122','321221','312212','322112','322211','212123','212321','232121','111323','131123','131321','112313','132113','132311','211313','231113','231311','112133','112331','132131','113123','113321','133121','313121','211331','231131','213113','213311','213131','311123','311321','331121','312113','312311','332111','314111','221411','431111','111224','111422','121124','121421','141122','141221','112214','112412','122114','122411','142112','142211','241211','221114','413111','241112','134111','111242','121142','121241','114212','124112','124211','411212','421112','421211','212141','214121','412121','111143','111341','131141','114113','114311','411113','411311','113141','114131','311141','411131','211412','211214','211232','2331112'];

const bars = text => {
  const codes = [104, ...[...text].map(ch => ch.charCodeAt(0) - 32)]; // start B + data
  const sum = codes.reduce((s, c, i) => s + c * (i === 0 ? 1 : i), 0);
  codes.push(sum % 103, 106); // checksum + stop
  return codes.map(c => PATTERNS[c]).join('');
};

const svg = text => {
  const unit = 2, quiet = 10 * unit;
  let x = quiet, rects = '';
  [...bars(text)].forEach((w, i) => {
    const width = Number(w) * unit;
    if (i % 2 === 0) rects += `<rect x="${x}" y="0" width="${width}" height="90"/>`;
    x += width;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${x + quiet} 90" width="100%" preserveAspectRatio="xMidYMid meet" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><g fill="#000">${rects}</g></svg>`;
};

const groups = [
  ['Product codes (Purchase Request scan, Inward scan, Transfer scan)', [['PRD-0001', 'Syringe'], ['PRD-0002', 'PRP Kit'], ['PRD-0003', 'Minoxidil 5% Solution'], ['PRD-0004', 'Dermaroller 0.5 mm'], ['PRD-0005', 'Vitamin C Serum'], ['PRD-0006', 'Surgical Gloves (box)']]],
  ['Batch numbers of open purchase orders (Inward scan)', [['B-2026-0003-01', 'PO-2026-0003 · Syringe'], ['B-2026-0002-01', 'Stock batch · PRP Kit (Central)'], ['B-2026-0001-01', 'Stock batch · Syringe (Bengaluru, 3)']]],
  ['Stock batches (Transfer scan)', [['B-2026-0003-01', 'Syringe · Central Store (5)'], ['B-2026-0004-01', 'Minoxidil · Central Store (20)'], ['B-2026-0005-01', 'Syringe · Renew Madurai (6)']]],
];

const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Test barcodes</title>
<style>body{font-family:system-ui,sans-serif;margin:24px;background:#f3f6fb;color:#111}h1{font-size:20px}h2{font-size:15px;margin:28px 0 10px;color:#0b4f8a}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px}.card{background:#fff;border-radius:12px;padding:14px;box-shadow:0 1px 4px #0002;break-inside:avoid}
.code{font:700 15px ui-monospace,monospace;margin-top:6px;text-align:center}.name{font-size:12px;color:#555;text-align:center}</style>
<h1>Test barcodes (Code 128)</h1><p>Open on a computer screen (zoom to fit) or print, then scan from the app.</p>
${groups.map(([t, list]) => `<h2>${t}</h2><div class="grid">${list.map(([c, n]) => `<div class="card">${svg(c)}<div class="code">${c}</div><div class="name">${n}</div></div>`).join('')}</div>`).join('')}`;

fs.writeFileSync(path.join(__dirname, 'test-barcodes.html'), html);
console.log('docs/test-barcodes.html written');
