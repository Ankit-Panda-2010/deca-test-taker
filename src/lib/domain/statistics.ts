import type { LocalAttempt, LocalExam } from "@/lib/local/types";

export type PerformanceIndicatorStat = {
  code: string;
  title: string;
  correct: number;
  missed: number;
  unanswered: number;
  total: number;
  accuracy: number;
  recentAccuracy: number;
};

export type ExamStat = {
  examId: string;
  title: string;
  attempts: number;
  average: number;
  best: number;
  latest: number;
};

export function buildStudyStatistics(exams: LocalExam[], attempts: LocalAttempt[]) {
  const examMap = new Map(exams.map((exam) => [exam.id, exam]));
  const submitted = attempts
    .filter((attempt) => attempt.status !== "in_progress")
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const piGroups = new Map<string, { title: string; correct: number; missed: number; unanswered: number; outcomes: boolean[] }>();

  for (const attempt of submitted) {
    const exam = examMap.get(attempt.examId);
    if (!exam) continue;
    const questionMap = new Map(exam.questions.map((question) => [question.id, question]));
    for (const questionId of attempt.questionOrder) {
      const question = questionMap.get(questionId);
      if (!question?.performanceIndicator) continue;
      const { code, title } = question.performanceIndicator;
      const group = piGroups.get(code) ?? { title, correct: 0, missed: 0, unanswered: 0, outcomes: [] };
      const response = attempt.responses[questionId];
      const isCorrect = response?.isCorrect === true;
      if (isCorrect) group.correct += 1;
      else {
        group.missed += 1;
        if (!response?.selectedAnswer) group.unanswered += 1;
      }
      group.outcomes.push(isCorrect);
      piGroups.set(code, group);
    }
  }

  const performanceIndicators: PerformanceIndicatorStat[] = [...piGroups.entries()].map(([code, group]) => {
    const total = group.correct + group.missed;
    const recent = group.outcomes.slice(-5);
    return {
      code,
      title: group.title,
      correct: group.correct,
      missed: group.missed,
      unanswered: group.unanswered,
      total,
      accuracy: total ? Math.round((group.correct / total) * 100) : 0,
      recentAccuracy: recent.length ? Math.round((recent.filter(Boolean).length / recent.length) * 100) : 0,
    };
  }).sort((a, b) => b.missed - a.missed || a.accuracy - b.accuracy || a.code.localeCompare(b.code));

  const examStats: ExamStat[] = exams.flatMap((exam) => {
    const scores = submitted.filter((attempt) => attempt.examId === exam.id && attempt.percentage != null).map((attempt) => attempt.percentage as number);
    if (!scores.length) return [];
    return [{
      examId: exam.id,
      title: exam.title,
      attempts: scores.length,
      average: Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length),
      best: Math.max(...scores),
      latest: scores.at(-1) ?? 0,
    }];
  }).sort((a, b) => a.average - b.average);

  const totalQuestions = submitted.reduce((sum, attempt) => sum + attempt.questionOrder.length, 0);
  const correct = submitted.reduce((sum, attempt) => sum + (attempt.score ?? 0), 0);
  return {
    submitted,
    performanceIndicators,
    examStats,
    totals: {
      attempts: submitted.length,
      questions: totalQuestions,
      missed: Math.max(0, totalQuestions - correct),
      accuracy: totalQuestions ? Math.round((correct / totalQuestions) * 100) : 0,
      indicators: performanceIndicators.length,
    },
  };
}
