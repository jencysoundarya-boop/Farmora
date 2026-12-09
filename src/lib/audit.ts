import { prisma } from "./prisma";

export async function logAudit(params: {
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  details?: Record<string, unknown>;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        detailsJson: JSON.stringify(params.details ?? {}),
      },
    });
  } catch (err) {
    console.error("Failed to write audit log:", err);
  }
}
