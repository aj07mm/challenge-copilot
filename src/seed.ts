/**
 * Seed script: creates two quizzes with 5+ questions each and a demo user
 */
import prisma from './prismaClient';

async function seed() {
  console.log('Seeding database...');
  await prisma.notification.deleteMany();
  await prisma.answer.deleteMany();
  await prisma.attempt.deleteMany();
  await prisma.option.deleteMany();
  await prisma.question.deleteMany();
  await prisma.quiz.deleteMany();
  await prisma.user.deleteMany();

  const user = await prisma.user.create({
    data: { name: 'Demo User', email: 'demo@example.com' },
  });

  const q1 = await prisma.quiz.create({
    data: {
      title: 'Agent Fundamentals',
      description: 'Quiz covering the fundamentals of agent architecture and behavior.',
      questions: {
        create: [
          {
            text: 'What is an agent in AI systems? (Markdown supports **bold** text)',
            explanation: 'An agent perceives its environment and takes actions to achieve goals.',
            order: 1,
            options: {
              create: [
                { text: 'A human operator', isCorrect: false },
                { text: 'An entity that perceives and acts', isCorrect: true },
                { text: 'A dataset', isCorrect: false },
              ],
            },
          },
          {
            text: 'Which is a key property of agents?',
            explanation: 'Autonomy is a key property; agents act without human intervention.',
            order: 2,
            options: {
              create: [
                { text: 'Autonomy', isCorrect: true },
                { text: 'Immutability', isCorrect: false },
                { text: 'Stationarity', isCorrect: false },
              ],
            },
          },
          {
            text: 'Agents often use a loop of Sense-Plan-Act.',
            explanation: 'Sense-Plan-Act is a common control loop.',
            order: 3,
            options: {
              create: [
                { text: 'True', isCorrect: true },
                { text: 'False', isCorrect: false },
              ],
            },
          },
          {
            text: 'Which component manages agent decision making?',
            explanation: 'The planner or policy determines actions based on state.',
            order: 4,
            options: {
              create: [
                { text: 'Policy/Planner', isCorrect: true },
                { text: 'Renderer', isCorrect: false },
                { text: 'Cache', isCorrect: false },
              ],
            },
          },
          {
            text: 'Persistent state in agents is used for?',
            explanation: 'To remember context and improve future actions.',
            order: 5,
            options: {
              create: [
                { text: 'Storing context', isCorrect: true },
                { text: 'Decorating UI', isCorrect: false },
                { text: 'Increasing latency', isCorrect: false },
              ],
            },
          },
        ],
      },
    },
    include: { questions: { include: { options: true } } },
  });

  const q2 = await prisma.quiz.create({
    data: {
      title: 'Prompt Engineering Basics',
      description: 'Understand how to craft prompts for LLMs. Supports code blocks in Markdown.',
      questions: {
        create: [
          {
            text: 'What is prompt engineering?',
            explanation: 'Designing inputs to LLMs to elicit desired behavior.',
            order: 1,
            options: {
              create: [
                { text: 'Training a model', isCorrect: false },
                { text: 'Designing inputs for models', isCorrect: true },
                { text: 'Measuring latency', isCorrect: false },
              ],
            },
          },
          {
            text: 'Which helps reduce hallucination in LLM outputs?',
            explanation: 'Provide context and grounding; use system prompts and constraints.',
            order: 2,
            options: {
              create: [
                { text: 'Ambiguous prompts', isCorrect: false },
                { text: 'Clear context and constraints', isCorrect: true },
                { text: 'Random sampling', isCorrect: false },
              ],
            },
          },
          {
            text: 'Should you include examples in prompts for few-shot learning?',
            explanation: 'Yes — examples steer the model\'s behavior.',
            order: 3,
            options: {
              create: [
                { text: 'Yes', isCorrect: true },
                { text: 'No', isCorrect: false },
              ],
            },
          },
          {
            text: 'Markdown in prompts is useful for?',
            explanation: 'Structuring and highlighting important sections for the model.',
            order: 4,
            options: {
              create: [
                { text: 'Better structure', isCorrect: true },
                { text: 'Increasing token usage only', isCorrect: false },
                { text: 'Breaking the model', isCorrect: false },
              ],
            },
          },
          {
            text: 'Which is a risk in poor prompt design?',
            explanation: 'Incorrect or biased outputs due to ambiguous instructions.',
            order: 5,
            options: {
              create: [
                { text: 'Bias and ambiguity', isCorrect: true },
                { text: 'Improved accuracy always', isCorrect: false },
                { text: 'Lower cost', isCorrect: false },
              ],
            },
          },
        ],
      },
    },
    include: { questions: { include: { options: true } } },
  });

  console.log('Seed finished. Demo user id:', user.id);
  process.exit(0);
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});