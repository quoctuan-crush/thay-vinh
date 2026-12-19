import { createHash } from "node:crypto";
import { ALGORITHM_IDS } from "../../../../shared/contracts";
import { scenario, splits } from "../../../src/rl/training/dataset";
import { prepare } from "../../../src/scheduling/problem";
import { precheck } from "../../../src/scheduling/graph/bounds";
import { solve } from "../../../src/scheduling/algorithms/registry";
// Reference digests taken before migration. Each covers the complete ordered
// schedule, allocated rooms and penalty for 14 sources x 3 seeds.
const expected = {
  WP: "ff2e114222a0518de35b4879bf92a0e01fe6b87574cf2f3fb85ed1171d0721db",
  DSATUR: "aa645a0af26346799a10617c7bbce06d0abd56acef5075c656934860d7c846d8",
  FF: "1e2580072318b655008eaecd08c1986475fd2ff7940839c68f6079fa59d69c7a",
  BF: "1e2580072318b655008eaecd08c1986475fd2ff7940839c68f6079fa59d69c7a",
  EXACT: "aa645a0af26346799a10617c7bbce06d0abd56acef5075c656934860d7c846d8",
  TABU: "ca8354d57286296ca9849ee1007ecc64e7cd54ea17e75c75b3b7b7998483df71",
  SA: "3f56c0619b72f0842af3fdb87bf387e076c0298aadc147205d0c9c0476e5259b",
  GA: "81b77a613a21621ebea9093e8c93e95510c6b6c92e2a47964f35222ee8ae8e3e",
  ACO: "ea656c84008f80815c97d8e915b952e7a3282f5345a796ba074b361913a792e4",
};
const groups = splits();
test.each(ALGORITHM_IDS)("matches 42 reference schedules for %s", (method) => {
  const cases = [...groups.TRAIN, ...groups.VAL, ...groups.TEST].flatMap((id) =>
    [17, 31, 43].map((seed) => {
      const { snapshot } = scenario(id, seed),
        p = prepare(snapshot);
      precheck(p);
      const result = solve(p, method, seed, 10000);
      expect(result.status).toBe("SUCCEEDED");
      return [id, seed, result.schedule, result.finalPenalty];
    }),
  );
  const json = JSON.stringify(cases, [
    "courseId",
    "date",
    "enrolled",
    "rooms",
    "slotId",
    "allocated",
    "building",
    "capacity",
    "roomId",
  ]);
  expect(createHash("sha256").update(json).digest("hex")).toBe(
    expected[method],
  );
});
