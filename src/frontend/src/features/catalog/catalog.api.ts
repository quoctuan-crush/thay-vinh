import type { Draft, Slot, Intake } from "../../../../shared/contracts";
import { json } from "../../services/http-client";

export const catalogApi = {
  sample: () => json<Draft>("sample"),
  parse: (data: {
    csv?: string;
    slotCsv?: string;
    roomCsv?: string;
    dimacs?: string;
    slots: Pick<Slot, "slotId">[];
  }) => json<Intake>("intake/parse", data),
  validate: (data: { rows: Draft["courses"]; slots: Slot[] }) =>
    json<Intake>("intake/validate", data),
};
