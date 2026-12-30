import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '../../utils/expect';
import Ajv from 'ajv';
import { getEndpoint } from '../../utils/ApiClient';
import { ApiWorld } from './hooks';

/**
 * Shared steps for every API feature. Every {string} that names a value is a KEY in the scenario's test data
 * (testdata/api/<feature>.json), never the value itself. Example: the response status code should be "expectedStatusCode"
 *
 * Request-shaping test data keys (all optional):
 *   pathParams  values for {placeholders} in the endpoint path     queryParams  query string
 *   body        JSON request body                                  headers      extra request headers
 */

/** Reads a dot path such as "items.0.name" from a parsed JSON body. "." means the whole body. */
function getByPath(obj: any, dotPath: string): any {
  if (dotPath === '.') return obj;
  return dotPath.split('.').reduce((acc, part) => (acc == null ? undefined : acc[part]), obj);
}

async function sendRequest(world: ApiWorld, endpointKey: string): Promise<void> {
  const data = world.testData;
  const endpoint = getEndpoint(endpointKey, data.pathParams ?? {});
  const headers: Record<string, string> = { ...(data.headers ?? {}) };
  if (world.authToken) headers.Authorization = `Bearer ${world.authToken}`;

  const options: { headers: Record<string, string>; params?: any; data?: unknown } = { headers };
  if (data.queryParams) options.params = data.queryParams;
  if (data.body !== undefined) {
    options.data = data.body;
    headers['Content-Type'] = endpoint.contentType ?? 'application/json';
  }

  world.lastRequest = { method: endpoint.method, url: endpoint.path, body: data.body };
  world.response = undefined;
  const started = Date.now();
  world.response = await world.api.fetch(endpoint.path, { method: endpoint.method, ...options });
  world.responseTimeMs = Date.now() - started;
  console.log(`${endpoint.method} ${endpoint.path} -> ${world.response.status()} (${world.responseTimeMs} ms)`);
}

async function responseBody(world: ApiWorld): Promise<any> {
  if (!world.response) throw new Error('No response yet. A "When User sends a request ..." step must run first.');
  return world.response.json();
}

// ── Setup ───────────────────────────────────────────────────────────────────

Given('User has a configured API client', async function (this: ApiWorld) {
  // The client itself is created in the Before hook (steps/api/hooks.ts). This step documents it in the feature.
  expect(this.api, 'API client was not created by the Before hook').toBeDefined();
});

Given(
  'User is logged in with {string} and {string}',
  async function (this: ApiWorld, userKey: string, passKey: string) {
    const endpoint = getEndpoint('login');
    const body = { username: this.getData(userKey), password: this.getData(passKey) };
    const response = await this.api.fetch(endpoint.path, {
      method: endpoint.method,
      data: body,
      headers: { 'Content-Type': 'application/json' },
    });
    expect(response.status(), 'Login should succeed before the scenario starts').toBe(200);
    this.authToken = (await response.json()).token;
    expect(this.authToken, 'Login response should carry a token').toBeTruthy();
  },
);

// ── Request ─────────────────────────────────────────────────────────────────

When(
  'User sends a request to the {string} endpoint using test data',
  async function (this: ApiWorld, endpointKey: string) {
    await sendRequest(this, endpointKey);
  },
);

// ── Response assertions ─────────────────────────────────────────────────────

Then('the response status code should be {string}', async function (this: ApiWorld, statusKey: string) {
  expect(this.response, 'No response was received').toBeDefined();
  expect(this.response!.status()).toBe(this.getData(statusKey));
});

Then('the response time should be below {string} ms', async function (this: ApiWorld, maxKey: string) {
  expect(this.responseTimeMs).toBeLessThan(this.getData(maxKey));
});

Then(
  'the response header {string} should contain {string}',
  async function (this: ApiWorld, header: string, valueKey: string) {
    const actual = this.response!.headers()[header.toLowerCase()]; // Playwright lowercases header names
    expect(actual, `Response has no "${header}" header`).toBeDefined();
    expect(actual).toContain(this.getData(valueKey));
  },
);

Then(
  'the response body field {string} should equal {string}',
  async function (this: ApiWorld, fieldPath: string, valueKey: string) {
    expect(getByPath(await responseBody(this), fieldPath), `Body field "${fieldPath}"`).toEqual(this.getData(valueKey));
  },
);

Then('the response body field {string} should be present', async function (this: ApiWorld, fieldPath: string) {
  expect(getByPath(await responseBody(this), fieldPath), `Body field "${fieldPath}"`).toBeDefined();
});

Then(
  'the response body field {string} should have {string} entries',
  async function (this: ApiWorld, fieldPath: string, countKey: string) {
    const list = getByPath(await responseBody(this), fieldPath);
    expect(Array.isArray(list), `Body field "${fieldPath}" should be an array`).toBeTruthy();
    expect(list).toHaveLength(this.getData(countKey));
  },
);

Then('the response body should match the JSON schema {string}', async function (this: ApiWorld, schemaKey: string) {
  const validate = new Ajv({ allErrors: true, strict: false }).compile(this.getData(schemaKey));
  const body = await responseBody(this);
  expect(validate(body), `Schema errors: ${JSON.stringify(validate.errors)}`).toBe(true);
});
