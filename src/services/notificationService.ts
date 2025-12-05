import prisma from '../prismaClient';
import { Notification } from '@prisma/client';

/**
 * Create notification record for an attempt. The worker will pick it up asynchronously.
 * payloadObj will be serialized into JSON and included in the notification.payload
 */
export async function createNotificationForAttempt(attemptId: number, userEmail: string, payloadObj: any): Promise<Notification> {
  const notif = await prisma.notification.create({
    data: {
      attemptId,
      userEmail,
      payload: JSON.stringify(payloadObj),
      status: 'pending',
    },
  });
  return notif;
}

/**
 * Find pending notifications (with optional max retries)
 */
export async function fetchPendingNotifications(limit = 10) {
  return prisma.notification.findMany({
    where: { status: 'pending' },
    orderBy: { createdAt: 'asc' },
    take: limit,
  });
}

/**
 * Update notification status
 */
export async function updateNotificationStatus(id: number, status: 'pending' | 'sent' | 'failed', lastError?: string, incrementRetry = false) {
  return prisma.notification.update({
    where: { id },
    data: {
      status,
      lastError: lastError ?? undefined,
      retries: { increment: incrementRetry ? 1 : 0 },
    },
  });
}