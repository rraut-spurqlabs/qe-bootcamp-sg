import { request, APIRequestContext } from '@playwright/test';
import { config } from './config';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface Endpoint {
  method: HttpMethod;
  /** Relative path, NO leading slash (see the note on the base URL below). Use {name} for path parameters. */
  path: string;
  contentType?: string;
}

/**
 * Registry of the API endpoints, keyed by name. Steps look an endpoint up by key
 * ("the 'wishlistAdd' endpoint") instead of hard-coding a URL. Keep the paths in line with api-doc/*.yaml.
 * New endpoints from the API agents go here.
 */
export const ENDPOINTS: Record<string, Endpoint> = {
  health: { method: 'GET', path: 'health' },
  login: { method: 'POST', path: 'auth/login', contentType: 'application/json' },
  productList: { method: 'GET', path: 'products' },
  productGet: { method: 'GET', path: 'products/{id}' },
  wishlistGet: { method: 'GET', path: 'wishlist/{sessionId}' },
  wishlistAdd: { method: 'POST', path: 'wishlist/{sessionId}/add', contentType: 'application/json' },
  wishlistRemove: { method: 'POST', path: 'wishlist/{sessionId}/remove', contentType: 'application/json' },
  orderList: { method: 'GET', path: 'orders' },
  orderGet: { method: 'GET', path: 'orders/{orderId}' },
  cartCheckout: { method: 'POST', path: 'cart/{sessionId}/checkout', contentType: 'application/json' },
};

/**
 * NOTE on the base URL: Playwright keeps a path prefix such as "/api" only when the base URL ends with "/"
 * and the request paths are relative (no leading "/"). That is why endpoint paths above have no leading slash
 * and the base URL is normalised below.
 */
export function apiBaseUrl(): string {
  const url = config.apiBaseUrl;
  if (!url || url.includes('REPLACE_ME')) {
    throw new Error(
      `No API base URL for ENV=${config.env}. Set "apiBaseUrl" in config/${config.env}.json or run with API_BASE_URL=<url>.`,
    );
  }
  return url.replace(/\/?$/, '/');
}

/** Looks an endpoint up by key and fills in its {placeholders}. */
export function getEndpoint(key: string, pathParams: Record<string, unknown> = {}): Endpoint {
  const endpoint = ENDPOINTS[key];
  if (!endpoint) {
    throw new Error(
      `Endpoint "${key}" is not registered in utils/ApiClient.ts. Known keys: ${Object.keys(ENDPOINTS).join(', ')}`,
    );
  }
  let resolved = endpoint.path;
  for (const [name, value] of Object.entries(pathParams)) {
    resolved = resolved.replace(`{${name}}`, encodeURIComponent(String(value)));
  }
  const missing = resolved.match(/\{\w+\}/g);
  if (missing) {
    throw new Error(
      `Endpoint "${key}" still has unresolved path parameters ${missing.join(', ')}. Add them to "pathParams" in the test data.`,
    );
  }
  return { ...endpoint, path: resolved };
}

/** One request context per scenario, so a token or header set in one scenario never leaks into another. */
export async function createApiContext(): Promise<APIRequestContext> {
  return request.newContext({
    baseURL: apiBaseUrl(),
    timeout: config.timeouts.action,
    extraHTTPHeaders: { Accept: 'application/json' },
  });
}
