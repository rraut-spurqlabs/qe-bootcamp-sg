import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';

/**
 * Loads testdata/api/<featureName>.json and returns the data of one scenario.
 *
 * Two file shapes are accepted (the API agents write the first one):
 *   { "scenarios": [ { "scenarioName": "...", "testData": { ... } } ] }
 *   { "<scenario name>": { ... } }                       (same shape as the UI test data)
 *
 * Placeholders in any string value are filled in for every scenario, so test data stays unique per run:
 *   {{uuid}}       a new UUID                  {{timestamp}}  milliseconds since 1970
 */
export function loadApiTestData(featureName: string, scenarioName: string): Record<string, any> {
  const file = path.resolve(__dirname, '..', 'testdata', 'api', `${featureName}.json`);
  if (!fs.existsSync(file)) {
    throw new Error(`No API test data file: ${file}`);
  }
  const all = JSON.parse(fs.readFileSync(file, 'utf-8'));

  let data: Record<string, any> | undefined;
  if (Array.isArray(all.scenarios)) {
    data = all.scenarios.find((s: any) => s.scenarioName === scenarioName)?.testData;
  } else {
    data = all[scenarioName];
  }
  if (!data) {
    throw new Error(`No test data for scenario "${scenarioName}" in ${file}`);
  }
  return fillPlaceholders(data);
}

function fillPlaceholders<T>(value: T, run = { uuid: randomUUID(), timestamp: String(Date.now()) }): T {
  if (typeof value === 'string') {
    return value.replace(/\{\{uuid\}\}/g, run.uuid).replace(/\{\{timestamp\}\}/g, run.timestamp) as unknown as T;
  }
  if (Array.isArray(value)) return value.map((v) => fillPlaceholders(v, run)) as unknown as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fillPlaceholders(v, run)])) as T;
  }
  return value;
}
