// One pass through a lab: every coverage shown once. This counts the first answers, so the
// screen at the end of the pass can say what happened in real numbers.
//
// Only a first answer is kept. Trying another choice afterwards is exploring and is never here.
import { grades, type Grade } from "@/lib/pnrLab";
import { FAIL_AT, GRADE_SCORE } from "@/lib/training";

export type PassAnswer = { id: string; name: string; grade: Grade | "late" }; // late: the shot clock ran out
export type PassSummary = {
  seen: number; // coverages answered in this pass
  byGrade: { grade: Grade; n: number }[]; // all five grades, best first, with how many times each came up
  late: number; // how many times the clock ran out
  best: number; // first answers that were the best play
  again: PassAnswer[]; // Risky, Poor or out of time: worth running again
};

// The same line the rest of the app draws: Risky and Poor are a miss, and so is running out of time.
const missed = (a: PassAnswer) => a.grade === "late" || GRADE_SCORE[a.grade] <= FAIL_AT;

export function passSummary(answers: PassAnswer[]): PassSummary {
  // one answer per coverage: the first one given
  const first: PassAnswer[] = [];
  for (const a of answers) if (!first.some((b) => b.id === a.id)) first.push(a);
  return {
    seen: first.length,
    byGrade: grades.map((grade) => ({ grade, n: first.filter((a) => a.grade === grade).length })),
    late: first.filter((a) => a.grade === "late").length,
    best: first.filter((a) => a.grade === "Optimal").length,
    again: first.filter(missed),
  };
}
