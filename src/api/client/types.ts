import type { AxiosRequestConfig } from "axios";

/**
 * API Request Config
 */
export type RequestConfig = AxiosRequestConfig & {
  silence?: boolean;
  /** Never retain or expose response diagnostics or request bodies for secrets. */
  sensitive?: boolean;
  /** Suppress untrusted error payloads for scoped resource APIs. */
  redactErrors?: boolean;
  /** Do not try to refresh an expired access token for this request. */
  skipAuthRefresh?: boolean;
  /** Internal: the request was already retried after a token refresh. */
  authRetried?: boolean;
};

export interface ApiClientResponse<T = any> {
  code: number;
  msg: string;
  detail: T;
  timestamp?: number;
}

export interface ApiClientErrorResponse {
  code: number;
  errMsg: string;
  path: string;
  timestamp?: number;
}
