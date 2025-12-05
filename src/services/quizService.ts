import { Question } from '@prisma/client';

/**
 * Scoring logic:
 * - expects questions array (each with options and isCorrect flags)
 * - expects answers: [{ questionId, optionId}]
 * Returns: correctCount, total, percentage, feedback, breakdown
 */

export function calculateScoreAndFeedback(questions: (Question & { options: any[] })[], answers: { questionId: number; optionId: number }[]) {
  let correctCount = 0;
  const total = questions.length;
  const breakdown = questions.map((q) => {
    const userAns = answers.find((a) => a.questionId === q.id);
    const selectedId = userAns?.optionId ?? null;
    const correctOption = q.options.find((o: any) => o.isCorrect);
    const isCorrect = selectedId === correctOption?.id;
    if (isCorrect) correctCount++;
    return {
      questionId: q.id,
      selectedOptionId: selectedId,
      correctOptionId: correctOption?.id ?? null,
      correct: isCorrect,
      explanation: q.explanation,
    };
  });
  const percentage = total === 0 ? 0 : Math.round((correctCount / total) * 100);
  const feedback = generateFeedbackMessage(percentage);
  return { correctCount, total, percentage, feedback, breakdown };
}

export function generateFeedbackMessage(percentage: number) {
  if (percentage >= 80) return 'Excellent work! You have a strong understanding of these concepts.';
  if (percentage >= 60) return "Good job — you're on the right track. A little more review will take you further.";
  return "Keep learning — review the explanations and try again. You're making progress!";
}