import type { PenaltyBreakdown } from "./contracts/scheduling.types";
// Adjacent exams count once in each of the first two terms.
export function penaltyScores(
  counts: PenaltyBreakdown,
  weights: readonly number[],
) {
  const [a, b, c, d] = weights;
  return {
    adjacent: a * counts.adjacent,
    sameDay: b * counts.sameDay,
    extraRooms: c * counts.extraRooms,
    extraBuildings: d * counts.extraBuildings,
  };
}
