/* eslint-disable */
/* tslint:disable */
const {
  getChromeExecutablePath
} = require('./puppeteer/get-chrome-executable-path');

const isLinux = process.platform === 'linux';
const isHeadless = process.env.HEADLESS !== 'false';
const chromePath = process.env.CHROME_PATH;

const args = [
  '--disable-gpu',
  '--disable-dev-shm-usage',
  '--no-sandbox',
  '--disable-setuid-sandbox',
  '--start-maximized', // Required to start in full screen
  '--disable-web-security', // Required for iframe to work
  '--ignore-certificate-errors', // Required for HTTPS to work
];

if (process.env.JEST_PPTR_OFFLINE === '1') {
  args.push('--proxy-server=http://127.0.0.1:1', '--proxy-bypass-list=localhost;127.0.0.1');
}

const shouldRemoveExecutablePath = !isHeadless && !isLinux && !chromePath;

const config = {
  launch: {
    slowMo: 0,
    headless: isHeadless,
    dumpio: false, // Enable to see machine logs
    product: 'chrome',
    defaultViewport: isHeadless ? { width: 1600, height: 800 } : null,
    args,
    ...(shouldRemoveExecutablePath
      ? {}
      : { executablePath: getChromeExecutablePath() }),
    devtools: false // Enable to see browser console
  },
  // Vite's localhost resolution can select IPv6 on hosted runners while
  // jest-dev-server probes IPv4 by default. Bind and probe the same loopback.
  server: {
    command: 'pnpm run preview --host 127.0.0.1',
    host: '127.0.0.1',
    port: 3005,
    launchTimeout: 60000,
    usedPortAction: 'error',
    debug: true
  },
  exitOnPageError: false,
  browserContext: 'incognito',
  browserPerWorker: true
};

module.exports = config;
