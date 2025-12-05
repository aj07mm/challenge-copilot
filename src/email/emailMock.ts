/**
 * Mock email service - simulates sending email.
 * For deterministic behavior in tests, set FAIL_SEND to false/true
 */

export type EmailPayload = {
  toName: string;
  toEmail: string;
  subject: string;
  body: string;
};

let FAIL_SEND = false;

/**
 * Set deterministic failure mode (used by tests)
 */
export function setFailSendMode(val: boolean) {
  FAIL_SEND = val;
}

export async function sendEmail(payload: EmailPayload): Promise<void> {
  // Simulate latency
  await new Promise((r) => setTimeout(r, 100));
  if (FAIL_SEND) {
    const err: any = new Error('Simulated email service failure');
    (err as any).temporary = true;
    throw err;
  }
  // Simulate success: log to console
  console.log('--- Mock Email Sent ---');
  console.log(`To: ${payload.toName} <${payload.toEmail}>`);
  console.log(`Subject: ${payload.subject}`);
  console.log(payload.body);
}