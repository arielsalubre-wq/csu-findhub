'use strict';

/**
 * Lightweight performance check for NFR-001 (search results within 3 seconds).
 * Runs the real HTTP server against a temporary seeded database.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../src/app');

async function main() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'findhub-perf-'));
  const app = createApp({
    dbPath: path.join(tmp, 'perf.db'),
    uploadsDir: path.join(tmp, 'uploads'),
    publicDir: path.join(__dirname, '..', 'public'),
    seed: true,
  });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${app.server.address().port}`;

  const queries = [
    '/api/items',
    '/api/items?q=backpack',
    '/api/items?type=found&category=Phone',
    '/api/items?location=Library&from=2026-10-01&to=2026-12-31',
    '/api/items?status=open&page=1&pageSize=9',
  ];

  const timings = [];
  for (let round = 0; round < 10; round += 1) {
    for (const query of queries) {
      const start = process.hrtime.bigint();
      const res = await fetch(base + query);
      await res.json();
      const ms = Number(process.hrtime.bigint() - start) / 1e6;
      timings.push(ms);
    }
  }

  timings.sort((a, b) => a - b);
  const avg = timings.reduce((a, b) => a + b, 0) / timings.length;
  const p95 = timings[Math.floor(timings.length * 0.95) - 1];
  console.log(`Requests: ${timings.length}`);
  console.log(`Average:  ${avg.toFixed(2)} ms`);
  console.log(`Median:   ${timings[Math.floor(timings.length / 2)].toFixed(2)} ms`);
  console.log(`p95:      ${p95.toFixed(2)} ms`);
  console.log(`Max:      ${timings[timings.length - 1].toFixed(2)} ms`);
  console.log(`NFR-001 target 3000 ms -> ${timings[timings.length - 1] < 3000 ? 'PASS' : 'FAIL'}`);

  await new Promise((resolve) => app.server.close(resolve));
  app.db.close();
  fs.rmSync(tmp, { recursive: true, force: true });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
