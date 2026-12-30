import {
  Before,
  After,
  Status,
  BeforeAll,
  setWorldConstructor,
  setDefaultTimeout,
  World,
  IWorldOptions,
} from '@cucumber/cucumber';
import * as path from 'path';
import { APIRequestContext, APIResponse } from '@playwright/test';
import { config } from '../../utils/config';
import { createApiContext } from '../../utils/ApiClient';
import { loadApiTestData } from '../../utils/apiTestData';

/**
 * World for API scenarios (no browser). Loaded only by the "api" cucumber profile (see cucumber.js),
 * so it never clashes with the UI world in steps/hooks.ts.
 */
export class ApiWorld extends World {
  api!: APIRequestContext;
  testData: Record<string, any> = {};
  response?: APIResponse;
  responseTimeMs = 0;
  /** Bearer token of the logged-in user, if a login step ran. */
  authToken?: string;
  /** Values captured while the scenario runs (for example an id returned by a create call). */
  store: Record<string, unknown> = {};
  lastRequest?: { method: string; url: string; body?: unknown };

  constructor(options: IWorldOptions) {
    super(options);
  }

  /** Reads one key from this scenario's test data; a missing key is a clear error, not "undefined". */
  getData(key: string): any {
    if (!(key in this.testData)) {
      throw new Error(
        `Key "${key}" is not in the test data of this scenario. Keys present: ${Object.keys(this.testData).join(', ')}`,
      );
    }
    return this.testData[key];
  }
}
setWorldConstructor(ApiWorld);
setDefaultTimeout(config.timeouts.test);

BeforeAll(() => {
  console.log(`Running API tests on ENV=${config.env} API=${config.apiBaseUrl}`);
});

Before(async function (this: ApiWorld, { pickle }) {
  const featureName = path.basename(pickle.uri, '.feature');
  this.testData = loadApiTestData(featureName, pickle.name);
  this.api = await createApiContext();
});

After(async function (this: ApiWorld, { result }) {
  // On a failure, attach what was sent and what came back, so the report shows the cause.
  if (result?.status === Status.FAILED && this.lastRequest) {
    const body = this.response ? await this.response.text().catch(() => '') : '(no response)';
    const status = this.response ? this.response.status() : '-';
    await this.attach(
      `${this.lastRequest.method} ${this.lastRequest.url}\nrequest body: ${JSON.stringify(this.lastRequest.body ?? null)}\n` +
        `response status: ${status}\nresponse body: ${body}`,
      'text/plain',
    );
  }
  await this.api.dispose();
});
