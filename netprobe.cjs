const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    executablePath: '/usr/bin/google-chrome',
    args: ['--ignore-certificate-errors', '--no-sandbox']
  });
  const page = await browser.newPage();
  const acctReqs = [];
  page.on('request', r => {
    const u = r.url();
    if (/accounts|dapp\/config|network\/config/.test(u) && !/localhost:3000/.test(u)) {
      acctReqs.push(u);
    }
  });
  page.on('pageerror', e => console.log('[pageerror]', (e.message||'').slice(0,200)));

  // Read redux + sdk store from window if exposed
  await page.goto('https://localhost:3000/unlock', { waitUntil: 'domcontentloaded' });
  await new Promise(r => setTimeout(r, 3000));

  // expose stores: the wallet redux store and sdk-dapp getState
  const storeInfo = await page.evaluate(() => {
    // try to find redux store on window (dev builds sometimes expose it)
    const keys = Object.keys(window).filter(k => /store|redux|__REDUX/i.test(k));
    return { reduxKeys: keys, hasStore: !!window.store };
  });
  console.log('[stores]', JSON.stringify(storeInfo));

  // login not possible headless (no keystore interaction); instead just switch network
  // and capture which apiAddress the account fetch would use. But we need to be logged in.
  // Instead: directly probe the sdk-dapp store via its module if reachable.
  // Switch network to ldevnet
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('[data-testid]')].find(e => e.getAttribute('data-testid')==='activeNetwork');
    if (b) b.click();
  });
  await new Promise(r => setTimeout(r, 800));
  await page.evaluate(() => {
    const o = [...document.querySelectorAll('li,option,[role=option],button,div')].find(x => (x.textContent||'').trim()==='LDevnet');
    if (o) o.click();
  });
  await new Promise(r => setTimeout(r, 3000));

  console.log('[account/config requests after switch]');
  acctReqs.forEach(u => console.log('  ', u.slice(0,110)));

  // dump localStorage redux activeNetwork
  const ls = await page.evaluate(() => {
    const raw = localStorage.getItem('persist:root');
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      const net = parsed.network ? JSON.parse(parsed.network) : null;
      return net ? { activeNetwork: net.activeNetwork, defaultNetwork: net.defaultNetwork } : Object.keys(parsed);
    } catch (e) { return 'parse-err: ' + e.message; }
  });
  console.log('[redux network slice]', JSON.stringify(ls, null, 1));

  // Read the sdk-dapp persisted store (separate zustand persist, key 'sdk-dapp-store')
  const sdkPersist = await page.evaluate(() => {
    const raw = localStorage.getItem('sdk-dapp-store');
    if (!raw) return 'NO sdk-dapp-store in localStorage';
    try {
      const p = JSON.parse(raw);
      const s = p.state || p;
      return {
        network_apiAddress: s.network?.network?.apiAddress,
        network_chainId: s.network?.network?.chainId,
        network_id: s.network?.network?.id,
        account_balance: s.account?.account?.balance,
        account_address: s.account?.account?.address
      };
    } catch (e) { return 'parse-err: ' + e.message; }
  });
  console.log('[sdk-dapp persisted store]', JSON.stringify(sdkPersist, null, 1));

  // Probe sdk-dapp's OWN store (separate from redux) via the built module
  const sdkState = await page.evaluate(async () => {
    try {
      const mod = await import('/@fs' + '/home/magnus/Desktop/Desk/WIP/1. Team/Dir/RWA/NewArc/ocelot/mx-wallet-dapp/node_modules/@multiversx/sdk-dapp/out/store/store.js'.replace(/ /g,'%20'));
      const st = mod.getState ? mod.getState() : null;
      return st ? { apiAddress: st.network?.network?.apiAddress, chainId: st.network?.network?.chainId, balance: st.account?.account?.balance, address: st.account?.account?.address } : 'no getState';
    } catch (e) { return 'import-err: ' + e.message; }
  });
  console.log('[sdk-dapp store state]', JSON.stringify(sdkState, null, 1));

  await browser.close();
})().catch(e => { console.error('SCRIPT ERROR', e.message); process.exit(1); });
