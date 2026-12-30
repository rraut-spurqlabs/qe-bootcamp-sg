require('tsx/cjs'); // allow loading the TypeScript config below
const { config } = require('./utils/config');

const common = {
  requireModule: ['tsx/cjs'],
  retry: config.retries,
  parallel: config.workers > 1 ? config.workers : 0,
};

module.exports = {
  // UI scenarios (browser):  npx cucumber-js
  default: {
    ...common,
    paths: ['features/*.feature'],
    require: ['steps/*.ts'],
    format: [
      'progress',
      'html:cucumber-report/report.html',
      'json:cucumber-report/cucumber.json',
      // raw event stream, used by utils/flakyReport.ts
      'message:cucumber-report/messages.ndjson',
    ],
  },
  // API scenarios (no browser):  npx cucumber-js --profile api
  api: {
    ...common,
    paths: ['features/api/**/*.feature'],
    require: ['steps/api/**/*.ts'],
    format: [
      'progress',
      'html:cucumber-report/api/report.html',
      'json:cucumber-report/api/cucumber.json',
      'message:cucumber-report/api/messages.ndjson',
    ],
  },
};
