import express from 'express';
import prisma from '../prismaClient';
import { z } from 'zod';
import { createNotificationForAttempt } from '../services/notificationService';
import { calculateScoreAndFeedback } from '../services/quizService';

const router = express.Router();

/**
 * Start a new quiz attempt for a user.
 * Expected body: { userId: number, quizId: number }
 * Creates the attempt and returns the attempt id and quiz questions (without correct answers)
 */
const startSchema = z.object({
  userId: z.number().int(),
  quizId: z.number().int(),
});

router.post('/start', async (req, res, next) => {
  try {
    const { userId, quizId } = startSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    const quiz = await prisma.quiz.findUnique({
      where: { id: quizId },
      include: {
        questions: {
          orderBy: { order: 'asc' },
          include: { options: true },
        },
      },
    });
    if (!quiz) return res.status(404).json({ error: 'Quiz not found' });

    const attempt = await prisma.attempt.create({
      data: {
        userId,
        quizId,
      },
    });

    const payload = {
      attemptId: attempt.id,
      quiz: {
        id: quiz.id,
        title: quiz.title,
        questions: quiz.questions.map((q) => ({
          id: q.id,
          text: q.text,
          order: q.order,
          options: q.options.map((o) => ({ id: o.id, text: o.text })),
        })),
      },
      startedAt: attempt.startedAt,
    };

    res.status(201).json(payload);
  } catch (err) {
    next(err);
  }
});

/**
 * Submit answers for an attempt
 * Expected body: { answers: [{ questionId, optionId }, ...] }
 */
const submitSchema = z.object({
  answers: z.array(
    z.object({
      questionId: z.number().int(),
      optionId: z.number().int(),
    }),
  ),
});

router.post('/:attemptId/submit', async (req, res, next) => {
  try {
    const attemptId = Number(req.params.attemptId);
    const attempt = await prisma.attempt.findUnique({
      where: { id: attemptId },
      include: { quiz: { include: { questions: { include: { options: true } } } }, user: true },
    });
    if (!attempt) return res.status(404).json({ error: 'Attempt not found' });
    if (attempt.submittedAt) return res.status(400).json({ error: 'Attempt already submitted' });

    const parsed = submitSchema.parse(req.body);

    // Save answers
    const createdAnswers = await prisma.$transaction(
      parsed.answers.map((a) =>
        prisma.answer.create({
          data: {
            attemptId,
            questionId: a.questionId,
            optionId: a.optionId,
          },
        }),
      ),
    );

    // Score and build breakdown
    const scoring = calculateScoreAndFeedback(attempt.quiz.questions, parsed.answers);

    // Update attempt
    await prisma.attempt.update({
      where: { id: attemptId },
      data: {
        submittedAt: new Date(),
        score: scoring.correctCount,
        percentage: scoring.percentage,
      },
    });

    // Create a notification (async)
    await createNotificationForAttempt(attemptId, attempt.user.email, {
      userName: attempt.user.name,
      userEmail: attempt.user.email,
      quizTitle: attempt.quiz.title,
      correct: scoring.correctCount,
      total: scoring.total,
      percentage: scoring.percentage,
      feedback: scoring.feedback,
      timestamp: new Date().toISOString(),
    });

    // Return result and per-question breakdown (with explanations)
    res.json({
      attemptId,
      score: scoring.correctCount,
      total: scoring.total,
      percentage: scoring.percentage,
      feedback: scoring.feedback,
      breakdown: scoring.breakdown,
    });
  } catch (err) {
    next(err);
  }
});

// Get detailed results of an attempt
router.get('/:attemptId', async (req, res, next) => {
  try {
    const attemptId = Number(req.params.attemptId);
    const attempt = await prisma.attempt.findUnique({
      where: { id: attemptId },
      include: {
        user: true,
        quiz: true,
        answers: true,
        quiz: {
          include: {
            questions: {
              include: { options: true },
              orderBy: { order: 'asc' },
            },
          },
        },
      },
    });
    if (!attempt) return res.status(404).json({ error: 'Attempt not found' });
    if (!attempt.submittedAt) return res.status(400).json({ error: 'Attempt not yet submitted' });

    // Build per-question breakdown
    const breakdown = attempt.quiz.questions.map((q) => {
      const userAnswer = attempt.answers.find((a) => a.questionId === q.id);
      const selectedOption = q.options.find((o) => o.id === userAnswer?.optionId);
      const correctOption = q.options.find((o) => o.isCorrect);
      return {
        questionId: q.id,
        text: q.text,
        selectedOption: selectedOption ? { id: selectedOption.id, text: selectedOption.text } : null,
        correctOption: { id: correctOption?.id ?? null, text: correctOption?.text ?? null },
        correct: selectedOption?.id === correctOption?.id,
        explanation: q.explanation,
      };
    });

    res.json({
      attemptId: attempt.id,
      userId: attempt.userId,
      quizId: attempt.quizId,
      quizTitle: attempt.quiz.title,
      timestamp: attempt.submittedAt,
      overallScore: attempt.score,
      percentage: attempt.percentage,
      breakdown,
    });
  } catch (err) {
    next(err);
  }
});

export default router;