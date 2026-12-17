import { Types } from 'mongoose';
import { AuditLog, Notification, NotificationType } from '../models';

export async function recordAuditLog(params: {
  actorId: string | Types.ObjectId;
  actorRole: string;
  action: string;
  targetType: string;
  targetId?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
}): Promise<void> {
  await AuditLog.create({
    actorId: params.actorId,
    actorRole: params.actorRole,
    action: params.action,
    targetType: params.targetType,
    targetId: params.targetId,
    details: params.details,
    ipAddress: params.ipAddress,
  });
}

export async function createNotification(params: {
  userId: string | Types.ObjectId;
  title: string;
  message: string;
  type?: NotificationType;
  link?: string;
}): Promise<void> {
  await Notification.create({
    userId: params.userId,
    title: params.title,
    message: params.message,
    type: params.type || 'SYSTEM',
    link: params.link,
  });
}
