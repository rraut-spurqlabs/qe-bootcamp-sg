# API agents: values for this framework

This framework (TypeScript, Cucumber, Playwright `request`) is the target of the SpurQuality API agents
(`qa_setup_api`, `qa_discover_api`, `qa_generate_test_api`, `qa_automate_api`, `qa_execute_api`, `qa_heal_api`).
Run `qa_setup` once from the Claude Code terminal first, then `qa_setup_api`, and give it these values.

| `qa_setup_api` asks    | Answer for this framework                                                    |
| ---------------------- | ---------------------------------------------------------------------------- |
| Test approach          | **Cucumber** (switch to Postman any time, see the Day 7 lab)                 |
| Framework              | `cucumber-playwright-js` (it generates TypeScript, see below)                |
| Environment base URL   | `http://localhost:5000/api` (same value as `apiBaseUrl` in `config/qa.json`) |
| Auth                   | Bearer token (`POST /api/auth/login`, field `token`)                         |
| Spec location          | `api-doc/wishlist.openapi.yaml`, `api-doc/order-history.openapi.yaml`        |
| Feature folder         | `features/api`                                                               |
| Step definition folder | `steps/api`                                                                  |
| Test data folder       | `testdata/api`                                                               |
| API client file        | `utils/ApiClient.ts`                                                         |
| Step file pattern      | `*.steps.ts`                                                                 |
| Tag prefix             | `@api`                                                                       |
| Runner command         | `npx cucumber-js --profile api --tags "{tag}"`                               |
| Results file           | `cucumber-report/api/cucumber.json` (results folder `cucumber-report/api`)   |

The suggested defaults of the agent use a `src/` layout (`src/features/api`, `src/utils/ApiClient.ts`). This framework is
flat, so change those values when `qa_setup_api` shows them.

## What the agents will find and reuse

- `utils/ApiClient.ts`: the endpoint registry. `qa_automate_api` adds the endpoints of new test cases here, keyed by name.
- `steps/api/common.steps.ts`: the shared steps. The agents reuse them instead of writing new steps for the same thing.
  Every `{string}` that names a value is a **key in the scenario's test data**, never the value itself.
- `testdata/api/<feature>.json`: `{ "scenarios": [ { "scenarioName": "...", "testData": { ... } } ] }`.
  Optional request keys: `pathParams`, `queryParams`, `body`, `headers`. Strings may use `{{uuid}}` or `{{timestamp}}`.
- Scenario titles are copied exactly from the agent output (`Automated - <TC-ID>: ...`) and each scenario carries its
  test case id as a tag, so `qa_execute_api` can run one case alone.

## Shared steps

| Step                                                                   | What it does                                          |
| ---------------------------------------------------------------------- | ----------------------------------------------------- |
| `User has a configured API client`                                     | Background step (the client is made in the hook)      |
| `User is logged in with "<userKey>" and "<passwordKey>"`               | Logs in, keeps the bearer token for the scenario      |
| `User sends a request to the "<endpointKey>" endpoint using test data` | Sends the request built from the scenario's test data |
| `the response status code should be "<key>"`                           | Compares with the status in test data                 |
| `the response time should be below "<key>" ms`                         | Compares with the limit in test data                  |
| `the response header "<name>" should contain "<key>"`                  | Header check                                          |
| `the response body field "<path>" should equal "<key>"`                | Dot path, for example `items.0.id`                    |
| `the response body field "<path>" should be present`                   | Field exists                                          |
| `the response body field "<path>" should have "<key>" entries`         | Array length                                          |
| `the response body should match the JSON schema "<key>"`               | Validates with Ajv against a schema held in test data |

If a generated scenario needs a step that is not here, the agent lists it under `steps_without_definition`. Add the step to
`steps/api/common.steps.ts` (or a new `steps/api/<module>.steps.ts`).
