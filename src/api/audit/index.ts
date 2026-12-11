/**
 * Audit log API 客户端
 * GET /api/v1/audit-logs
 */

import { get } from "../client";
import type { RequestConfig } from "../client/types";

export type AuditResult = "success" | "denied" | "error" | (string & {});

export interface AuditLog {
  logId: string;
  actorUserId: string;
  actorUsername?: string;
  actorIp: string;
  action: string;
  resourceType: string;
  resourceId: string;
  scopeType: string;
  scopeId: string;
  result: AuditResult;
  reason: string;
  createdAt?: string;
}

export interface AuditLogListResponse {
  list: AuditLog[];
  total: number;
  pageNum: number;
  pageSize: number;
}

export interface ListAuditLogsParams {
  pageNum?: number;
  pageSize?: number;
  action?: string;
  actorUserId?: string;
}

export const listAuditLogs = async (
  params: ListAuditLogsParams = {},
  config?: RequestConfig,
): Promise<AuditLogListResponse> => {
  const search = new URLSearchParams();
  if (params.pageNum) search.append("pageNum", String(params.pageNum));
  if (params.pageSize) search.append("pageSize", String(params.pageSize));
  if (params.action) search.append("action", params.action);
  if (params.actorUserId) search.append("actorUserId", params.actorUserId);
  const qs = search.toString();
  const res = await get<AuditLogListResponse>(
    `/audit-logs${qs ? `?${qs}` : ""}`,
    config,
  );
  return {
    list: Array.isArray(res?.list) ? res.list : [],
    total: Number(res?.total ?? 0),
    pageNum: Number(res?.pageNum ?? params.pageNum ?? 1),
    pageSize: Number(res?.pageSize ?? params.pageSize ?? 20),
  };
};

/** 审计结果到界面严重程度的映射：denied 视为严重，error 视为警告 */
export function auditSeverity(
  result: AuditResult,
): "info" | "warning" | "critical" {
  if (result === "denied") return "critical";
  if (result === "error") return "warning";
  return "info";
}

export default { listAuditLogs };
