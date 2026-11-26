import { describe, expect, it } from "vitest";
import { buildStudyStatistics } from "../statistics";
import type { LocalAttempt, LocalExam } from "@/lib/local/types";

function exam(): LocalExam {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    title: "Marketing test",
    originalTitle: "Marketing test",
    category: "Marketing",
    testCode: null,
    competitionLevel: null,
    examYear: null,
    fileName: "test.pdf",
    fileSize: 1,
    fileBlob: new Blob(),
    sha256: "hash",
    pageCount: 1,
    warnings: [],
    verification: { classification: "deca_format_recognized", confidence: 1, supportingIndicators: [], conflictingIndicators: [], reliablyParseable: true, answerKeyFound: true },
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    questions: [
      { id: "q1", number: 1, text: "One", options: [{ id: "A", text: "A" }, { id: "B", text: "B" }, { id: "C", text: "C" }, { id: "D", text: "D" }], correctAnswer: "A", explanation: null, performanceIndicator: { code: "CO:001", title: "Communication" }, sourcePage: 1, keySourcePage: 1, extractionStatus: "validated", warnings: [] },
      { id: "q2", number: 2, text: "Two", options: [{ id: "A", text: "A" }, { id: "B", text: "B" }, { id: "C", text: "C" }, { id: "D", text: "D" }], correctAnswer: "B", explanation: null, performanceIndicator: { code: "MK:002", title: "Marketing" }, sourcePage: 1, keySourcePage: 1, extractionStatus: "validated", warnings: [] },
    ],
  };
}

function attempt(): LocalAttempt {
  return {
    id: "22222222-2222-4222-8222-222222222222",
    examId: exam().id,
    status: "submitted",
    config: { mode: "exam", order: "original", questionCount: 2, timerMinutes: null, showNavigator: true, showRunningScore: false, autoAdvance: false },
    questionOrder: ["q1", "q2"],
    currentIndex: 1,
    flaggedQuestions: [],
    responses: {
      q1: { selectedAnswer: "A", isChecked: true, isCorrect: true, answeredAt: "2026-01-01T00:01:00.000Z" },
      q2: { selectedAnswer: "C", isChecked: true, isCorrect: false, answeredAt: "2026-01-01T00:02:00.000Z" },
    },
    startedAt: "2026-01-01T00:00:00.000Z",
    dueAt: null,
    submittedAt: "2026-01-01T00:02:00.000Z",
    score: 1,
    percentage: 50,
    durationSeconds: 120,
  };
}

describe("study statistics", () => {
  it("ranks missed PIs and calculates cross-test accuracy", () => {
    const result = buildStudyStatistics([exam()], [attempt()]);
    expect(result.totals).toMatchObject({ attempts: 1, questions: 2, missed: 1, accuracy: 50, indicators: 2 });
    expect(result.performanceIndicators[0]).toMatchObject({ code: "MK:002", missed: 1, accuracy: 0 });
    expect(result.performanceIndicators[1]).toMatchObject({ code: "CO:001", correct: 1, accuracy: 100 });
  });
});
