// Builds public/app.js: pulls the PORTFOLIO letter shapes out of Anton, then bundles src/main.js
import * as opentype from 'opentype.js';
import {readFileSync, writeFileSync} from 'node:fs';
import {build} from 'esbuild';
const b = readFileSync('Anton.ttf');
const font = (opentype.parse ?? opentype.default.parse)(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
const k = 1000 / font.unitsPerEm, r = n => Math.round(n * k), glyphs = {};
for (const ch of new Set('PORTFOLIO')) {
  const g = font.charToGlyph(ch);
  glyphs[ch] = {ha: r(g.advanceWidth), o: g.path.commands.map(c => c.type === 'M' ? `m ${r(c.x)} ${r(c.y)}` : c.type === 'L' ? `l ${r(c.x)} ${r(c.y)}` :
    c.type === 'Q' ? `q ${r(c.x)} ${r(c.y)} ${r(c.x1)} ${r(c.y1)}` : c.type === 'C' ? `b ${r(c.x)} ${r(c.y)} ${r(c.x1)} ${r(c.y1)} ${r(c.x2)} ${r(c.y2)}` : '').join(' ').trim()};
}
writeFileSync('src/glyphs.json', JSON.stringify({glyphs, resolution: 1000, boundingBox: {yMin: 0, yMax: 1000}, underlineThickness: 0, familyName: 'Anton'}));
await build({entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: 'public/app.js', logLevel: 'info'});
