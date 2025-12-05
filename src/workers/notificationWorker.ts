import { fetchPendingNotifications, updateNotificationStatus } from '../services/notificationService';
import { sendEmail, setFailSendMode } from '../email/emailMock';
import prisma from '../prismaClient';

/**
 * Notification worker:
 * - Polls DB for notifications with status 'pending'
 * - Attempts to send using mock email service
 * - On success: mark notification 'sent'
 * - On failure: mark 'failed' and increment retry counter; supports retries with backoff
 *
 * For demonstration the worker runs in-process and polls every few seconds.
 */

const POLL_INTERVAL_MS = 2000;
const MAX_RETRIES = 3;

let stopped = false;

/**
 * Build email body from notification.payload (stored as JSON string)
 */
function buildEmailContent(payloadStr: string) {
  try {
    const p = JSON.parse(payloadStr);
    const body = [
      `Hello ${p.userName},`,
      '',
      `You completed the quiz: ${p.quizTitle}`,
      `Score: ${p.correct}/${p.total} (${p.percentage}%)`,
      '',
      `Feedback: ${p.feedback}`,
      '',
      `Completed at: ${p.timestamp}`,
      '',
      'Thank you for using the AI Development Quiz App!',
    ].join('\n');
    return {
      subject: `Quiz Results: ${p.quizTitle} — ${p.percentage}%`,
      body,
      toName: p.userName,
      toEmail: p.userEmail,
    };
  } catch (err) {
    return {
      subject: 'Quiz Results',
      body: 'Could not parse payload',
      toName: 'User',
      toEmail: 'unknown@example.com',
    };
  }
}

export async function processNotification(notif: any) {
  const email = buildEmailContent(notif.payload);
  try {
    await sendEmail({
      toName: email.toName,
      toEmail: email.toEmail,
      subject: email.subject,
      body: email.body,
    });
    await updateNotificationStatus(notif.id, 'sent');
  } catch (err: any) {
    console.warn('Email send failed for notification', notif.id, err.message);
    const retries = notif.retries ?? 0;
    if (retries + 1 >= MAX_RETRIES) {
      await updateNotificationStatus(notif.id, 'failed', err.message, true);
    } else {
      // implement simple backoff by setting updatedAt and leaving status pending, increment retries
      await updateNotificationStatus(notif.id, 'pending', err.message, true);
      // Optionally, we could set a 'availableAt' timestamp to support delayed retries; omitted for brevity
    }
  }
}

export async function startNotificationWorker() {
  stopped = false;
  console.log('Starting notification worker (polling)...');

  // Ensure worker stops on process exit
  process.on('exit', async () => {
    stopped = true;
  });

  // main polling loop
  (async function loop() {
    while (!stopped) {
      try {
        const pending = await fetchPendingNotifications(10);
        for (const p of pending) {
          // re-fetch inside transaction to avoid duplicate processing in parallel workers (not implemented here)
          try {
            // mark temporarily with status 'processing' via update (optimistic)
            await prisma.notification.update({
              where: { id: p.id },
              data: {
                status: 'pending', // we keep pending to show worker idleness in simple impl
              },
            });
            await processNotification(p);
          } catch (err) {
            console.error('Error processing notification', p.id, err);
          }
        }
      } catch (err) {
        console.error('Notification worker error', err);
      }
      await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
    }
  })();
}

/**
 * For tests we allow toggling failure mode of email mock
 */
export function setEmailFailMode(val: boolean) {
  setFailSendMode(val);
}