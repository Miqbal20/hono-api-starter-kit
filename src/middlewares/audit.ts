import { createMiddleware } from "hono/factory";
import { requestInfo } from "../lib/client-info.js";
import type { AppEnv } from "../lib/router.js";
import { AuditService } from "../modules/audit/audit.service.js";

/** Records a successful administrative action. Place after `protect()`. */
export const audit = (action: string) =>
  createMiddleware<AppEnv>(async (c, next) => {
    await next();
    if (!c.res.ok) return;

    const params = c.req.param();
    await AuditService.record({
      action,
      userId: c.var.user.id,
      metadata: { path: c.req.path, ...params },
      ...requestInfo(c),
    });
  });
