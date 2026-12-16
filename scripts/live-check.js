#!/usr/bin/env node

const targetArg = process.argv[2] || 'https://zigvin.vercel.app';
let baseUrl;

try {
  const parsed = new URL(targetArg);
  baseUrl = `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
} catch {
  console.error(`Invalid URL: ${targetArg}`);
  console.error('Usage: node scripts/live-check.js https://zigvin.vercel.app');
  process.exit(1);
}

const CHECKS = [
  {
    path: '/api/health',
    validate: (res, data) => res.status === 200 && data && data.ok === true
  },
  {
    path: '/api/config/public',
    validate: (res, data) =>
      res.status === 200 &&
      data &&
      data.success === true &&
      Array.isArray(data.enabledPaymentMethods)
  },
  {
    path: '/api/delivery/regions',
    validate: (res, data) =>
      res.status === 200 &&
      data &&
      data.success === true &&
      Array.isArray(data.regions) &&
      data.regions.length > 0
  },
  {
    path: '/api/catalog/stock?ids=zgv-001',
    validate: (res, data) =>
      res.status === 200 &&
      data &&
      data.success === true &&
      Array.isArray(data.items) &&
      data.items.length === 1
  }
];

async function run() {
  console.log(`Checking live endpoints against: ${baseUrl}`);
  let failures = 0;

  for (const check of CHECKS) {
    const url = `${baseUrl}${check.path}`;
    try {
      const res = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' }
      });
      const text = await res.text();
      let data = null;
      try {
        data = JSON.parse(text);
      } catch {
        data = null;
      }

      const vercelId = res.headers.get('x-vercel-id');
      const serverHeader = res.headers.get('server') || '';
      const viaVercel = Boolean(vercelId || serverHeader.toLowerCase().includes('vercel'));
      const rewriteLabel = viaVercel ? 'Vercel rewrite: yes' : 'Vercel rewrite: no';

      if (check.validate(res, data)) {
        console.log(`PASS ${check.path} (status ${res.status}, ${rewriteLabel})`);
      } else {
        failures++;
        console.error(`FAIL ${check.path} (status ${res.status}, ${rewriteLabel})`);
      }
    } catch (err) {
      failures++;
      console.error(`FAIL ${check.path} -> ${err.message}`);
    }
  }

  if (failures > 0) {
    console.error(`${failures} live check(s) failed.`);
    process.exit(1);
  }
  console.log(`All ${CHECKS.length} live checks passed.`);
}

run();
