const config = require('./jest-puppeteer.config');
delete config.server;
module.exports = config;
