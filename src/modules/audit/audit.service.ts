import type { RequestInfo } from "../../lib/client-info.js";
import { logger } from "../../lib/logger.js";
import { type AuditFilter, AuditRepository } from "./audit.repository.js";

export interface AuditEvent extends Partial<RequestInfo> {
  action: string;
  userId?: number | null;
  metadata?: Record<string, unknown>;
}

export const AuditService = {
  /** Never throws: a failed audit write must not undo or fail the action that already happened. */
  async record({ action, userId = null, ip, requestId, metadata }: AuditEvent): Promise<void> {
    try {
      await AuditRepository.create({
        action,
        userId,
        ip: ip ?? null,
        requestId: requestId ?? null,
        metadata: metadata ? JSON.stringify(metadata) : null,
      });
    } catch (err) {
      logger.error({ err, action, userId, requestId }, "Failed to write audit log");
    }
  },

  async list(filter: AuditFilter, page: number, pageSize: number) {
    const [data, total] = await Promise.all([
      AuditRepository.list(filter, page, pageSize),
      AuditRepository.count(filter),
    ]);
    return { data, pagination: { page, pageSize, total } };
  },
};
