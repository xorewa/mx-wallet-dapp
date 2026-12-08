/**
 * Issue: "Error: Port 3005 is already in use"
 * Fix: killall node
 *
 * Issue: Tests fail, but pass individual
 * Fix: Uncomment maxWorkers from jest-puppeteer.config.js
 *
 * https://github.com/argos-ci/jest-puppeteer#globaljestpuppeteerresetpage
 */

jest.setTimeout(120000);
jest.retryTimes(
  process.env.JEST_PPTR_RETRY_TIMES
    ? Number(process.env.JEST_PPTR_RETRY_TIMES)
    : 10
);

// Keep callbacks in the browser during offline qualification. No signed
// payload is transmitted to the external callback application.
if (process.env.JEST_PPTR_OFFLINE === '1') {
  beforeEach(async () => {
    await page.setRequestInterception(true);
    page.on('request', async (request) => {
      const url = new URL(request.url());
      if (
        request.isNavigationRequest() &&
        url.origin === 'https://devnet.xexchange.com'
      ) {
        await request.respond({
          status: 200,
          contentType: 'text/html',
          body: '<html><body>Offline callback fixture</body></html>'
        });
      } else {
        await request.continue();
      }
    });
  });
}
