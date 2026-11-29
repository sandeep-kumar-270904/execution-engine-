import crypto from "crypto";
import type { ZodType } from "zod";
import { requireAuthSession } from "@/server/auth/context";
import { getBackendRepository } from "@/server/db";
import type { ICrudStore, ListQuery } from "@/server/db/types";
import { AppError, created, handleApiError, ok } from "@/server/http/response";
import { BulkIdsActionSchema } from "@/server/validation/schemas";

export function parseListQuery(req: Request): ListQuery {
  const { searchParams } = new URL(req.url);
  return {
    search: searchParams.get("search") ?? undefined,
    includeArchived: searchParams.get("includeArchived") === "true",
    status: searchParams.get("status") ?? undefined,
    lifeAreaId: searchParams.get("lifeAreaId") ?? undefined,
    kind: searchParams.get("kind") ?? undefined,
    dateFrom: searchParams.get("dateFrom") ?? undefined,
    dateTo: searchParams.get("dateTo") ?? undefined,
  };
}

export function createResourceHandlers<
  T extends { id: string; ownerId: string; archivedAt?: string },
  TCreate extends Record<string, unknown>,
  TUpdate extends Record<string, unknown>,
>(opts: {
  getStore: () => ICrudStore<T>;
  createSchema: ZodType<TCreate>;
  updateSchema: ZodType<TUpdate>;
  targetType: string;
  buildEntity: (input: TCreate, now: string) => Omit<T, "ownerId">;
  beforeCreate?: (ownerId: string, entity: Omit<T, "ownerId">) => Promise<void>;
  beforeUpdate?: (ownerId: string, id: string, patch: TUpdate) => Promise<void>;
  afterCreate?: (ownerId: string, record: T) => Promise<void>;
  afterUpdate?: (ownerId: string, record: T) => Promise<void>;
  afterRemove?: (ownerId: string, id: string) => Promise<void>;
}) {
  return {
    async list(req: Request) {
      try {
        const session = await requireAuthSession(req);
        const query = parseListQuery(req);
        const items = await opts.getStore().list(session.userId, query);
        return ok({ items, total: items.length });
      } catch (err) {
        return handleApiError(err);
      }
    },

    async create(req: Request) {
      try {
        const session = await requireAuthSession(req);
        const body = await req.json();
        const parsed = opts.createSchema.parse(body);
        const now = new Date().toISOString();
        const entity = opts.buildEntity(parsed, now);
        if (opts.beforeCreate) await opts.beforeCreate(session.userId, entity);
        const record = await opts.getStore().create(session.userId, entity);
        if (opts.afterCreate) await opts.afterCreate(session.userId, record);

        await getBackendRepository().recordAuditEvent({
          ownerId: session.userId,
          actor: "user",
          safetyTier: "low_write",
          actionName: `${opts.targetType}.create`,
          targetType: opts.targetType,
          targetId: record.id,
          outcome: "completed",
        });

        return created(record);
      } catch (err) {
        return handleApiError(err);
      }
    },

    async getById(req: Request, id: string) {
      try {
        const session = await requireAuthSession(req);
        const record = await opts.getStore().getById(session.userId, id);
        if (!record) throw new AppError(404, "NOT_FOUND", `${opts.targetType} not found.`);
        return ok(record);
      } catch (err) {
        return handleApiError(err);
      }
    },

    async update(req: Request, id: string) {
      try {
        const session = await requireAuthSession(req);
        const body = await req.json();

        if (body && typeof body === "object" && "lifecycleAction" in body) {
          const action = (body as { lifecycleAction: string }).lifecycleAction;
          if (action === "archive") {
            const archived = await opts.getStore().archive(session.userId, id);
            if (!archived) throw new AppError(404, "NOT_FOUND", `${opts.targetType} not found.`);
            if (opts.afterUpdate) await opts.afterUpdate(session.userId, archived);
            return ok(archived);
          }
          if (action === "restore") {
            const restored = await opts.getStore().restore(session.userId, id);
            if (!restored) throw new AppError(404, "NOT_FOUND", `${opts.targetType} not found.`);
            if (opts.afterUpdate) await opts.afterUpdate(session.userId, restored);
            return ok(restored);
          }
        }

        const parsed = opts.updateSchema.parse(body);
        if (opts.beforeUpdate) await opts.beforeUpdate(session.userId, id, parsed);
        const updated = await opts.getStore().update(session.userId, id, {
          ...parsed,
          updatedAt: new Date().toISOString(),
        } as unknown as Partial<T>);
        if (!updated) throw new AppError(404, "NOT_FOUND", `${opts.targetType} not found.`);
        if (opts.afterUpdate) await opts.afterUpdate(session.userId, updated);

        await getBackendRepository().recordAuditEvent({
          ownerId: session.userId,
          actor: "user",
          safetyTier: "low_write",
          actionName: `${opts.targetType}.update`,
          targetType: opts.targetType,
          targetId: id,
          outcome: "completed",
        });

        return ok(updated);
      } catch (err) {
        return handleApiError(err);
      }
    },

    async remove(req: Request, id: string) {
      try {
        const session = await requireAuthSession(req);
        const removed = await opts.getStore().remove(session.userId, id);
        if (!removed) throw new AppError(404, "NOT_FOUND", `${opts.targetType} not found.`);
        if (opts.afterRemove) await opts.afterRemove(session.userId, id);

        await getBackendRepository().recordAuditEvent({
          ownerId: session.userId,
          actor: "user",
          safetyTier: "confirm_external",
          actionName: `${opts.targetType}.delete`,
          targetType: opts.targetType,
          targetId: id,
          outcome: "completed",
        });

        return ok({ deleted: true, id });
      } catch (err) {
        return handleApiError(err);
      }
    },

    async bulk(req: Request) {
      try {
        const session = await requireAuthSession(req);
        const body = await req.json();
        const { ids, action, plannedDate } = BulkIdsActionSchema.parse(body);
        const store = opts.getStore();
        let affected = 0;

        for (const id of ids) {
          if (action === "archive") {
            const res = await store.archive(session.userId, id);
            if (res) {
              affected += 1;
              if (opts.afterUpdate) await opts.afterUpdate(session.userId, res);
            }
          } else if (action === "restore") {
            const res = await store.restore(session.userId, id);
            if (res) {
              affected += 1;
              if (opts.afterUpdate) await opts.afterUpdate(session.userId, res);
            }
          } else if (action === "delete") {
            const okDel = await store.remove(session.userId, id);
            if (okDel) {
              affected += 1;
              if (opts.afterRemove) await opts.afterRemove(session.userId, id);
            }
          } else if (action === "complete") {
            const res = await store.update(session.userId, id, { status: "completed" } as unknown as Partial<T>);
            if (res) {
              affected += 1;
              if (opts.afterUpdate) await opts.afterUpdate(session.userId, res);
            }
          } else if (action === "reschedule" && plannedDate) {
            const res = await store.update(session.userId, id, { plannedDate } as unknown as Partial<T>);
            if (res) {
              affected += 1;
              if (opts.afterUpdate) await opts.afterUpdate(session.userId, res);
            }
          }
        }

        await getBackendRepository().recordAuditEvent({
          ownerId: session.userId,
          actor: "user",
          safetyTier: "confirm_important",
          actionName: `${opts.targetType}.bulk.${action}`,
          targetType: opts.targetType,
          outcome: "completed",
        });

        return ok({ action, requested: ids.length, affected });
      } catch (err) {
        return handleApiError(err);
      }
    },
  };
}

export function newId(): string {
  return crypto.randomUUID();
}
