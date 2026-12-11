/**
 * Workspace secret API 客户端（只读取元数据，不读取密钥值）
 * GET /api/v1/secrets
 */

import { get } from "../client";
import type { RequestConfig } from "../client/types";

export interface SecretMeta {
  secretId: string;
  name: string;
  secretType: string;
  description: string;
  scope: string;
  scopeId: string;
  isEnabled: number;
  createdBy: string;
}

export interface SecretListResponse {
  list: SecretMeta[];
  total: number;
  pageNum: number;
  pageSize: number;
}

export interface ListSecretsParams {
  pageNum?: number;
  pageSize?: number;
  secretType?: string;
  scope?: string;
}

const metaFields = [
  "secretId",
  "name",
  "secretType",
  "description",
  "scope",
  "scopeId",
  "isEnabled",
  "createdBy",
] as const;

/** 只保留元数据字段，避免任何多余字段（例如意外返回的值）停留在内存或状态里 */
function toMeta(row: unknown): SecretMeta | null {
  if (!row || typeof row !== "object") return null;
  const src = row as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const key of metaFields) out[key] = src[key];
  if (typeof out.secretId !== "string" || typeof out.name !== "string")
    return null;
  return {
    secretId: out.secretId,
    name: out.name,
    secretType: String(out.secretType ?? ""),
    description: String(out.description ?? ""),
    scope: String(out.scope ?? ""),
    scopeId: String(out.scopeId ?? ""),
    isEnabled: Number(out.isEnabled ?? 0),
    createdBy: String(out.createdBy ?? ""),
  };
}

export const listSecrets = async (
  params: ListSecretsParams = {},
  config?: RequestConfig,
): Promise<SecretListResponse> => {
  const search = new URLSearchParams();
  if (params.pageNum) search.append("pageNum", String(params.pageNum));
  if (params.pageSize) search.append("pageSize", String(params.pageSize));
  if (params.secretType) search.append("secretType", params.secretType);
  if (params.scope) search.append("scope", params.scope);
  const qs = search.toString();
  const res = await get<{
    list?: unknown[];
    total?: number;
    pageNum?: number;
    pageSize?: number;
  }>(`/secrets${qs ? `?${qs}` : ""}`, { redactErrors: true, ...config });
  const list = (Array.isArray(res?.list) ? res.list : [])
    .map(toMeta)
    .filter((s): s is SecretMeta => s !== null);
  return {
    list,
    total: Number(res?.total ?? list.length),
    pageNum: Number(res?.pageNum ?? params.pageNum ?? 1),
    pageSize: Number(res?.pageSize ?? params.pageSize ?? 20),
  };
};

export default { listSecrets };
