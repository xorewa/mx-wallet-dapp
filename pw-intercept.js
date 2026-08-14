// Headed interceptor: captures the real broadcast destination when you Issue a token.
// Drives a visible Chrome window; logs every POST to an api/gateway + the request body chainID.
const { chromium } = require('./node_modules/.pnpm/playwright-core@1.49.0/node_modules/playwright-core');

(async () => {
  const browser = await chromium.launch({
    headless: false, // visible so you can unlock + sign
    executablePath: '/usr/bin/google-chrome',
    args: ['--no-sandbox', '--ignore-certificate-errors', '--start-maximized']
  });
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: null });
  const page = await context.newPage();

  // Log every request that looks like a transaction broadcast or api call.
  page.on('request', (req) => {
    const url = req.url();
    const method = req.method();
    if (method === 'POST') {
      const body = req.postData() || '';
      // Try to surface chainID + destination host for any tx-like POST.
      const isTx = /transaction|send|broadcast/i.test(url) || /"chainID"|"chainId"|"sender"|"signature"/.test(body);
      if (isTx) {
        let chainId = '';
        try { const j = JSON.parse(body); chainId = j.chainID || j.chainId || (Array.isArray(j) && j[0] && (j[0].chainID||j[0].chainId)) || ''; } catch {}
        console.log(`\n>>> TX-POST ${method} ${url}`);
        if (chainId) console.log(`    chainID: ${chainId}`);
        console.log(`    body(head): ${body.slice(0, 200)}`);
      }
    }
  });

  // Also log responses for transaction endpoints to see txHash + status.
  page.on('response', async (res) => {
    const url = res.url();
    if (/transaction/i.test(url) && res.request().method() === 'POST') {
      let body = '';
      try { body = (await res.text()).slice(0, 200); } catch {}
      console.log(`<<< TX-RESP ${res.status()} ${url}\n    ${body}`);
    }
  });

  await page.goto('https://localhost:3000', { waitUntil: 'domcontentloaded', timeout: 60000 });
  console.log('\n=== READY ===');
  console.log('In the browser: switch to LDevnet, unlock, Issue a token, sign it.');
  console.log('Watch this terminal for ">>> TX-POST" — that shows the REAL broadcast destination + chainID.');
  console.log('Leave this running; close the browser window (or Ctrl+C) when done.\n');

  // Keep alive until the browser is closed by the user.
  await new Promise(() => {});
})();
