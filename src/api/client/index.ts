import axios from "axios";
import type { AxiosResponse } from "axios";
import { toast } from "@/lib/toast";
import { ENV } from "@/constants/env";
import { isDev } from "@/lib/is";
import authStore from "@/store/auth";
import { ApiError, extractRequestId } from "@/lib/api-error";
import type {
  ApiClientErrorResponse,
  ApiClientResponse,
  RequestConfig,
} from "./types";

/**
 * 规范化 baseURL
 *
 * 支持两种使用模式：
 * 1. 直接请求后端：设置完整 URL（如 https://localhost:8080/api/v1/）
 *    或域名+路径（如 localhost:8080/api/v1/，会自动添加 https://）
 * 2. 通过代理请求：设置相对路径（如 /api/v1），请求会发送到当前域名，由 Nginx/Vercel 代理到后端
 *
 * @param url 环境变量 VITE_API_CLIENT_URL 的值
 * @returns 规范化后的 baseURL
 */
function normalizeBaseURL(url: string | undefined): string {
  if (!url) {
    return "/api/v1";
  }

  // 如果已经包含协议（http:// 或 https://），说明是完整 URL，直接返回
  // 模式：直接请求后端
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }

  // 如果是相对路径（以 / 开头），说明要通过代理，直接返回
  // 模式：通过代理请求
  if (url.startsWith("/")) {
    return url;
  }

  // 否则是域名+路径格式（如 localhost:8080/api/v1/），自动添加 https:// 协议
  // 模式：直接请求后端
  return `https://${url}`;
}

export const client = axios.create({
  baseURL: normalizeBaseURL(ENV.API_CLIENT_URL),
  timeout: 60000,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true, // 支持 cookie 认证，用于 OAuth2 登录后后端设置 cookie 的情况
});

let hasLoggedClientBaseUrl = false;

// 请求拦截器 - 添加 Token
client.interceptors.request.use(
  async (config) => {
    const state = authStore.getState();
    const token = state.accessToken;
    if (!hasLoggedClientBaseUrl) {
      hasLoggedClientBaseUrl = true;
    }

    // 后端支持 Authorization header 和 cookie 二选一
    // 如果有 token，使用 Authorization header
    // 如果没有 token，不添加 Authorization header，让后端从 cookie 中读取
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // 如果没有 token，不添加 Authorization header
    // cookie 会自动通过 withCredentials: true 发送到后端

    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

const AUTH_REFRESH_PATH = "/users/refresh";
/** 后端在访问令牌过期时返回的业务码 */
const TOKEN_EXPIRED_CODE = 4407;
let pendingRefresh: Promise<string> | null = null;

/**
 * 用保存的 refresh token 换新的访问令牌。并发请求共用同一次刷新，
 * 刷新成功后写回 authStore（包括轮换后的新 refresh token）。
 */
function refreshAccessToken(
  adapter?: RequestConfig["adapter"],
): Promise<string> {
  if (pendingRefresh) return pendingRefresh;
  const refreshToken = authStore.getState().refreshToken;
  if (!refreshToken) return Promise.reject(new Error("No refresh token"));
  const config: RequestConfig = {
    url: AUTH_REFRESH_PATH,
    method: "post",
    data: { refreshToken },
    silence: true,
    skipAuthRefresh: true,
    adapter,
  };
  pendingRefresh = client
    .request<unknown, { accessToken?: string; refreshToken?: string }>(config)
    .then((tokens) => {
      if (!tokens?.accessToken || !tokens.refreshToken) {
        throw new Error("Token refresh failed");
      }
      authStore.setTokens({
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      });
      return tokens.accessToken;
    })
    .finally(() => {
      pendingRefresh = null;
    });
  return pendingRefresh;
}

function canRefresh(config?: RequestConfig): config is RequestConfig {
  return (
    !!config &&
    !config.skipAuthRefresh &&
    !config.authRetried &&
    !(config.url || "").includes(AUTH_REFRESH_PATH) &&
    !!authStore.getState().refreshToken
  );
}

function expireSession() {
  import("@/lib/auth").then(({ clearLocalAuth }) => {
    clearLocalAuth();
    window.location.href = "/login";
  });
}

/** 访问令牌过期时刷新一次并重放原请求；刷新失败则清理登录态 */
async function retryWithFreshToken(config: RequestConfig) {
  try {
    await refreshAccessToken(config.adapter);
  } catch {
    expireSession();
    throw new ApiError({
      message: "Session expired, please login again",
      code: TOKEN_EXPIRED_CODE,
      status: 401,
    });
  }
  // 请求拦截器会带上刚写入 authStore 的新令牌
  return client.request({ ...config, authRetried: true } as RequestConfig);
}

// 响应拦截器
client.interceptors.response.use(
  (response) => {
    // Downloads need the bytes and response headers, not the JSON envelope.
    // Only explicit blob requests use this branch; regular API behavior stays intact.
    if (response.config.responseType === "blob") return response;
    const data: ApiClientResponse | ApiClientErrorResponse = response.data;

    if (data.code === 200) {
      // 仅使用 detail 字段
      const apiResponse = data as ApiClientResponse;
      return apiResponse.detail;
    }
    const config = response.config as RequestConfig;
    if (data.code === TOKEN_EXPIRED_CODE && canRefresh(config)) {
      return retryWithFreshToken(config);
    }
    const sensitive = !!(config.sensitive || config.redactErrors);
    const redactedMessage = config.sensitive
      ? "Storage request failed"
      : "Scoped request failed";
    if (isDev() && !sensitive) {
      const pathname = window.location.pathname || "";
      const isPublicRoute =
        pathname === "/login" ||
        pathname === "/register" ||
        pathname.startsWith("/auth/callback");
      const errMsg = (data as ApiClientErrorResponse).errMsg || "";
      const suppress =
        isPublicRoute &&
        (data.code === 4405 ||
          errMsg.includes("Token cannot be empty") ||
          errMsg.includes("Invalid token"));
      if (!suppress) {
        console.warn("[RESPONSE ERROR]", data);
      }
    }

    const errResponse = data as ApiClientErrorResponse;
    const requestId = extractRequestId(response.headers);
    const apiError = new ApiError({
      message: sensitive
        ? redactedMessage
        : errResponse.errMsg || "Request failed",
      code: errResponse.code,
      status: response.status,
      requestId,
      path: sensitive ? undefined : errResponse.path,
    });

    // Token 相关错误，自动登出并跳转
    if (
      data.code === 4401 ||
      data.code === 4403 ||
      data.code === 4406 ||
      data.code === TOKEN_EXPIRED_CODE
    ) {
      // 使用动态导入避免循环依赖
      expireSession();
      return Promise.reject(
        new ApiError({
          message: "Session expired, please login again",
          code: data.code,
          status: response.status,
          requestId,
          path: sensitive ? undefined : errResponse.path,
        }),
      );
    }

    if (!sensitive && !(response.config as RequestConfig).silence) {
      toast.error(errResponse.errMsg);
    }

    return Promise.reject(apiError);
  },
  async (error) => {
    // Axios also returns JSON error bodies as Blob for binary requests. Decode
    // bounded error responses so 403/404/410 messages remain actionable in the UI.
    const body = error.response?.data;
    if (body instanceof Blob && body.size <= 1024 * 1024) {
      try {
        error.response.data = JSON.parse(await body.text());
      } catch {
        // A non-JSON transport failure still exposes its status and request ID.
      }
    }
    const requestConfig = error.config as RequestConfig | undefined;
    const responseConfig = error.response?.config as RequestConfig | undefined;
    const storageSensitive = !!(
      requestConfig?.sensitive || responseConfig?.sensitive
    );
    const sensitive =
      storageSensitive ||
      !!(requestConfig?.redactErrors || responseConfig?.redactErrors);
    const redactedMessage = storageSensitive
      ? "Storage request failed"
      : "Scoped request failed";
    const requestId = extractRequestId(error.response?.headers);
    const status = error.response?.status as number | undefined;

    const errorCode = (
      error.response?.data as ApiClientErrorResponse | undefined
    )?.code;
    if (
      status === 401 &&
      errorCode === TOKEN_EXPIRED_CODE &&
      canRefresh(requestConfig)
    ) {
      return retryWithFreshToken(requestConfig);
    }

    // 处理网络错误或其他 axios 错误
    if (status === 401) {
      expireSession();
    }

    const message =
      (error.response?.data as ApiClientErrorResponse | undefined)?.errMsg ||
      error.message ||
      "Network error";

    const apiError = new ApiError({
      message: sensitive ? redactedMessage : message,
      status,
      requestId,
      path: sensitive
        ? undefined
        : (error.response?.data as ApiClientErrorResponse | undefined)?.path,
      cause: sensitive ? undefined : error,
    });

    return Promise.reject(apiError);
  },
);

/**
 * 请求去重工具
 * 确保相同的请求在同一时间只执行一次
 */

// 存储正在进行的请求
const pendingRequests = new Map<string, Promise<any>>();

/**
 * 生成请求的唯一标识
 * @param url 请求 URL
 * @param params 请求参数（可选）
 * @returns 唯一标识字符串
 */
export function generateRequestKey(url: string, params?: any): string {
  if (!params) {
    return url;
  }

  // 将参数序列化为字符串
  const paramsStr =
    typeof params === "object"
      ? JSON.stringify(params, Object.keys(params).sort())
      : String(params);

  return `${url}?${paramsStr}`;
}

/**
 * 创建带去重功能的请求函数
 * @param key 请求的唯一标识（通常是 URL + 参数）
 * @param requestFn 实际的请求函数
 * @returns Promise
 */
export function dedupeRequest<T>(
  key: string,
  requestFn: () => Promise<T>,
): Promise<T> {
  // 如果已经有相同的请求正在进行，直接返回该 Promise
  const pendingRequest = pendingRequests.get(key);
  if (pendingRequest) {
    return pendingRequest as Promise<T>;
  }

  // 创建新的请求
  const requestPromise = requestFn()
    .then((data) => {
      // 请求完成后，从 Map 中移除
      pendingRequests.delete(key);
      return data;
    })
    .catch((error) => {
      // 请求失败后，也要从 Map 中移除
      pendingRequests.delete(key);
      throw error;
    });

  // 将请求保存到 Map 中
  pendingRequests.set(key, requestPromise);
  return requestPromise;
}

export function get<T = unknown>(url: string, config?: RequestConfig) {
  return client.get<unknown, T>(url, config);
}

/** A session-aware binary request. Callers must validate the download response. */
export function getBlob(url: string, config?: RequestConfig) {
  return client.get<Blob, AxiosResponse<Blob>>(url, {
    ...config,
    responseType: "blob",
  });
}

export function post<T = unknown, D = unknown>(
  url: string,
  data?: D,
  config?: RequestConfig,
) {
  return client.post<unknown, T>(url, data, config);
}

export function put<T = unknown, D = unknown>(
  url: string,
  data?: D,
  config?: RequestConfig,
) {
  return client.put<unknown, T>(url, data, config);
}

export function del<T = unknown>(url: string, config?: RequestConfig) {
  return client.delete<unknown, T>(url, config);
}

export function patch<T = unknown, D = unknown>(
  url: string,
  data?: D,
  config?: RequestConfig,
) {
  return client.patch<unknown, T>(url, data, config);
}
