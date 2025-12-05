import express from 'express';
import prisma from '../prismaClient';
import { z } from 'zod';

const router = express.Router();

// List quizzes (id, title, description)
router.get('/', async (_req, res, next) => {
  try {
    const quizzes = await prisma.quiz.findMany({
      select: {
        id: true,
        title: true,
        description: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(quizzes);
  } catch (err) {
    next(err);
  }
});

// Get full quiz details (excluding correct answers)
router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const quiz = await prisma.quiz.findUnique({
      where: { id },
      include: {
        questions: {
          orderBy: { order: 'asc' },
          include: {
            options: true,
          },
        },
      },
    });
    if (!quiz) return res.status(404).json({ error: 'Quiz not found' });

    // Exclude isCorrect flag from options
    const result = {
      id: quiz.id,
      title: quiz.title,
      description: quiz.description,
      questions: quiz.questions.map((q) => ({
        id: q.id,
        text: q.text,
        explanation: q.explanation,
        order: q.order,
        options: q.options.map((o) => ({ id: o.id, text: o.text })),
      })),
    };
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Create a new quiz
const optionSchema = z.object({
  text: z.string(),
  isCorrect: z.boolean().optional().default(false),
});
const questionSchema = z.object({
  text: z.string(),
  explanation: z.string().optional().default(''),
  options: z.array(optionSchema).min(2),
  order: z.number().optional().default(0),
});
const createQuizSchema = z.object({
  title: z.string(),
  description: z.string().optional().default(''),
  questions: z.array(questionSchema).min(1),
});

router.post('/', async (req, res, next) => {
  try {
    const parsed = createQuizSchema.parse(req.body);
    const created = await prisma.quiz.create({
      data: {
        title: parsed.title,
        description: parsed.description,
        questions: {
          create: parsed.questions.map((q) => ({
            text: q.text,
            explanation: q.explanation,
            order: q.order,
            options: {
              create: q.options.map((o) => ({
                text: o.text,
                isCorrect: o.isCorrect ?? false,
              })),
            },
          })),
        },
      },
      include: {
        questions: { include: { options: true } },
      },
    });

    res.status(201).json({ id: created.id });
  } catch (err) {
    next(err);
  }
});

export default router;