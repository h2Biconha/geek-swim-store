import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {sizeCharts,getSizeChart} from '../data/size-charts.ts';
for(const chart of Object.values(sizeCharts)){
 assert.ok(existsSync(`public/size-charts/${chart.key}.webp`),chart.key);
 assert.equal(new Set(chart.rows.map(r=>r.size)).size,chart.rows.length);
 for(const row of chart.rows){assert.equal(row.values.length,chart.columns.length);assert.ok(row.values.every(n=>Number.isFinite(n)&&n>0));}
}
assert.deepEqual(getSizeChart({id:'new',slug:'camiseta-babylook-kawaii-heat-rosa'}).rows[1],{size:'M',values:[47,65,18]});
assert.deepEqual(getSizeChart({id:'new',slug:'camiseta-oversized-summer-break-laranja'}).rows[3],{size:'GG',values:[61.5,78,22]});
assert.equal(getSizeChart({id:'gs-001',slug:'any'}).key,'camiseta_oversized_boxy');
assert.equal(getSizeChart({id:'gs-003',slug:'any'}).key,'camiseta_heavy_oversized');
assert.equal(getSizeChart({id:'unknown',slug:'any'}),undefined);
console.log('PASS: 12 gabaritos, estrutura das tabelas, medidas Babylook/Oversized e correspondência específica por produto.');
