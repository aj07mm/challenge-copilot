import express from 'express';
import prisma from '../prismaClient';
import { z } from 'zod';

const router = express.Router();

// Create or get user (simple endpoint for demo)
const createUserSchema = z.object({
  name: z.string(),
  email: z.string().email(),
});

router.post('/', async (req, res, next) => {
  try {
    const parsed = createUserSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: parsed.email } });
    if (existing) return res.status(200).json(existing);
    const user = await prisma.user.create({ data: { name: parsed.name, email: parsed.email } });
    res.status(201).json(user);
  } catch (err) {
    next(err);
  }
});

// Get all attempts for a specific user
router.get('/:userId/attempts', async (req, res, next) => {
  try {
    const userId = Number(req.params.userId);
    const attempts = await prisma.attempt.findMany({
      where: { userId },
      include: { quiz: true },
      orderBy: { startedAt: 'desc' },
    });
    res.json(
      attempts.map((a) => ({
        attemptId: a.id,
        quizId: a.quizId,
        quizTitle: a.quiz.title,
        startedAt: a.startedAt,
        submittedAt: a.submittedAt,
        score: a.score,
        percentage: a.percentage,
      })),
    );
  } catch (err) {
    next(err);
  }
});

// Get aggregate statistics for a user
router.get('/:userId/stats', async (req, res, next) => {
  try {
    const userId = Number(req.params.userId);
    const attempts = await prisma.attempt.findMany({
      where: { userId, submittedAt: { not: null } },
    });
    const totalAttempts = attempts.length;
    const average = totalAttempts === 0 ? 0 : attempts.reduce((s, a) => s + (a.percentage ?? 0), 0) / totalAttempts;
    res.json({ totalAttempts, averageScore: Number(average.toFixed(2)) });
  } catch (err) {
    next(err);
  }
});

export default router;