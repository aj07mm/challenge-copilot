import { calculateScoreAndFeedback, generateFeedbackMessage } from '../src/services/quizService';
import { setFailSendMode } from '../src/email/emailMock';
import prisma from '../src/prismaClient';
import { createNotificationForAttempt, fetchPendingNotifications, updateNotificationStatus } from '../src/services/notificationService';
import { startNotificationWorker, setEmailFailMode } from '../src/workers/notificationWorker';

describe('Scoring and feedback', () => {
  test('calculates correct score and feedback ranges', () => {
    // mock questions
    const questions: any[] = [
      { id: 1, options: [{ id: 11, isCorrect: true }, { id: 12, isCorrect: false }], explanation: 'e1' },
      { id: 2, options: [{ id: 21, isCorrect: false }, { id: 22, isCorrect: true }], explanation: 'e2' },
      { id: 3, options: [{ id: 31, isCorrect: true }, { id: 32, isCorrect: false }], explanation: 'e3' },
      { id: 4, options: [{ id: 41, isCorrect: true }, { id: 42, isCorrect: false }], explanation: 'e4' },
      { id: 5, options: [{ id: 51, isCorrect: false }, { id: 52, isCorrect: true }], explanation: 'e5' },
    ];
    // answers: 4 correct out of 5
    const answers = [
      { questionId: 1, optionId: 11 },
      { questionId: 2, optionId: 22 },
      { questionId: 3, optionId: 31 },
      { questionId: 4, optionId: 41 },
      { questionId: 5, optionId: 51 }, // wrong
    ];
    const result = calculateScoreAndFeedback(questions, answers);
    expect(result.correctCount).toBe(4);
    expect(result.total).toBe(5);
    expect(result.percentage).toBe(80);
    expect(result.feedback).toMatch(/Excellent|Good/);
  });

  test('feedback thresholds', () => {
    expect(generateFeedbackMessage(95)).toMatch(/Excellent/);
    expect(generateFeedbackMessage(75)).toMatch(/Good job/);
    expect(generateFeedbackMessage(50)).toMatch(/Keep learning/);
  });
});

describe('Notification persistence and worker', () => {
  beforeAll(async () => {
    // ensure clean DB
    await prisma.notification.deleteMany();
  });

  afterAll(async () => {
    await prisma.notification.deleteMany();
    await prisma.$disconnect();
  });

  test('creates notification record and worker processes it (success)', async () => {
    // set email mock to succeed
    setEmailFailMode(false);

    const created = await createNotificationForAttempt(999, 'user@example.com', {
      userName: 'Test User',
      userEmail: 'user@example.com',
      quizTitle: 'T',
      correct: 3,
      total: 5,
      percentage: 60,
      feedback: 'Good',
      timestamp: new Date().toISOString(),
    });

    expect(created.status).toBe('pending');

    // start worker which will process the pending notification
    startNotificationWorker();

    // wait and poll for change
    let processed = false;
    for (let i = 0; i < 10; i++) {
      const n = await prisma.notification.findUnique({ where: { id: created.id } });
      if (n && n.status === 'sent') {
        processed = true;
        break;
      }
      await new Promise((r) => setTimeout(r, 500));
    }
    expect(processed).toBe(true);
  });

  test('notification failure increments retries and can reach failed', async () => {
    // create failing notification
    setEmailFailMode(true);
    const created = await createNotificationForAttempt(1000, 'bad@example.com', {
      userName: 'Bad',
      userEmail: 'bad@example.com',
      quizTitle: 'Fail Quiz',
      correct: 0,
      total: 5,
      percentage: 0,
      feedback: 'Try again',
      timestamp: new Date().toISOString(),
    });

    // Let worker attempt retries
    let finalStatus = null;
    for (let i = 0; i < 20; i++) {
      const n = await prisma.notification.findUnique({ where: { id: created.id } });
      if (n && (n.status === 'failed' || n.status === 'sent')) {
        finalStatus = n.status;
        break;
      }
      await new Promise((r) => setTimeout(r, 500));
    }
    // Because we set FAIL_SEND = true, it should eventually be 'failed' (after MAX_RETRIES)
    expect(finalStatus).toBe('failed');
  });
});