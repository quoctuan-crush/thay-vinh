function defaultSlots() {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  const label = `${dd}/${mm}/${yyyy}`;
  return [
    { slotId: "C1", date: label, time: "07:30", invigilators: "6", maxRooms: "3" },
    { slotId: "C2", date: label, time: "13:30", invigilators: "6", maxRooms: "3" }
  ];
}

const state = {
  view: "home",          // home | sources | courses | slots | rooms | review | results | compare | history | help
  prevView: "home",
  collapsed: false,
  dbReady: false,
  rlReady: false,
  invigilatorsPerRoom: 2,
  courses: [],
  slots: defaultSlots(),
  rooms: [],
  dirty: false,

  // Staged files on 'sources' view
  stagedFiles: [null, null, null, null], // { name, text }
  csvFixer: null, // { which, source, line, message, text }

  // Editor tools (all inline, 0 popups!)
  selectedCourseIdx: 0,
  rosterDrawerOpen: false,
  slotPlannerOpen: false,
  advancedOpen: false,
  confirmResetArm: false,
  deleteHistoryArmId: null,
  findQuery: "",

  // Solver & Outcome
  config: {
    algorithms: ["DSATUR", "WP"],
    seedsText: "17, 31",
    limitSec: 20,
    enableRl: false,
    maxRlSteps: 40,
    weights: [3, 1, 5, 2]
  },
  preparedCatalog: null,
  solving: false,
  solveProgress: { finished: 0, total: 4, message: "" },
  solveError: "",
  pendingSaves: [],
  saving: false,

  // Result viewer
  outcomeCatalog: null,
  runs: [],
  activeRunIndex: 0,
  fromHistory: false,
  filters: { query: "", slotId: "", courseId: "", roomId: "" },

  // History cache
  historyItems: [],
  historyLoading: false
};

function validRuns() {
  return state.runs.filter((r) => r && r.status === "SUCCEEDED" && Array.isArray(r.schedule) && r.schedule.length > 0);
}

function currentRun() {
  const list = validRuns();
  return list[state.activeRunIndex] || list[0] || null;
}

function hasOutcome() {
  return Boolean(state.outcomeCatalog && currentRun());
}

function markEdited() {
  state.dirty = true;
  if (state.outcomeCatalog && !state.fromHistory) {
    state.outcomeCatalog = null;
    state.runs = [];
    state.activeRunIndex = 0;
  }
}

export { currentRun, defaultSlots, hasOutcome, markEdited, state, validRuns };
