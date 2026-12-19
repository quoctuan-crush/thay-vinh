import { selectDraftReport } from "../validation/selectors";
import { useShallow } from "zustand/react/shallow";
import {
  useState,
  useEffect,
  useEffectEvent,
  useRef,
  useLayoutEffect,
  useMemo,
} from "react";
import {
  current,
  edit,
  emptyCourse,
  emptyRoom,
  update,
  useDesk,
} from "../../store/exam.store";
import { type DraftIssue } from "../validation/diagnostics";
import { type EditorView } from "../../app/navigation";
import { navigate } from "../../app/navigate";

export function useEditor({
  tab,
  startPlanning,
  onPlanOpened,
}: {
  tab: EditorView;
  startPlanning: boolean;
  onPlanOpened: () => void;
}) {
  const {
    draft,
    busy,
    row: selected,
    error,
  } = useDesk(
    useShallow(({ draft, busy, row, error }) => ({ draft, busy, row, error })),
  );
  const rows = draft[tab];
  const index = Math.min(selected, Math.max(0, rows.length - 1));
  const [tools, toggle] = useState(startPlanning);
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditScope, setAuditScope] = useState<"tab" | "all">("all");
  const [onlyIssues, setOnlyIssues] = useState(false);

  useEffect(() => {
    if (startPlanning) onPlanOpened();
  }, [startPlanning, onPlanOpened]);

  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(0);
  const table = useRef<HTMLTableSectionElement>(null);
  const focusNewRow = useRef(false);

  const health = useMemo(() => selectDraftReport(draft), [draft]);
  const tabRowIssuesCount = useMemo(
    () =>
      rows.reduce(
        (n, _, idx) => n + (health.rowMap.has(`${tab}:${idx}`) ? 1 : 0),
        0,
      ),
    [rows, health.rowMap, tab],
  );

  const filtered = useMemo(
    () =>
      rows
        .map((row, i) => ({ row, i }))
        .filter(({ row, i }) => {
          if (onlyIssues && !health.rowMap.has(`${tab}:${i}`)) return false;
          if (!filter.trim()) return true;
          return Object.values(row)
            .join(" ")
            .toLowerCase()
            .includes(filter.trim().toLowerCase());
        }),
    [rows, filter, onlyIssues, health.rowMap, tab],
  );
  const last = Math.max(0, Math.ceil(filtered.length / 50) - 1);
  const start = Math.min(page, last) * 50;

  useEffect(() => {
    if (error) {
      setFilter("");
      setOnlyIssues(false);
      setPage(Math.floor(selected / 50));
    }
  }, [error, selected]);

  const shortcut = useEffectEvent((e: KeyboardEvent) => {
    if (
      document.querySelector("dialog[open]") ||
      busy ||
      e.defaultPrevented ||
      e.repeat ||
      e.isComposing
    )
      return;
    if (e.key === "Escape") toggle(false);
    if (e.key === "Insert") {
      e.preventDefault();
      add();
    }
    if (e.key === "F4" && tab === "courses" && rows.length && !e.altKey) {
      e.preventDefault();
      toggle((open) => !open);
    }
  });

  useEffect(() => {
    const key = (e: KeyboardEvent) => shortcut(e);
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  useLayoutEffect(() => {
    if (!focusNewRow.current) return;
    focusNewRow.current = false;
    table.current?.rows[table.current.rows.length - 1]
      ?.querySelector("input")
      ?.focus();
  }, [rows.length]);

  function add() {
    if (busy) return;
    if (tab === "courses") edit({ courses: [...draft.courses, emptyCourse()] });
    else if (tab === "rooms") edit({ rooms: [...draft.rooms, emptyRoom()] });
    else {
      const prev = draft.slots.at(-1);
      let n = rows.length + 1;
      while (draft.slots.some((s) => s.slotId === "C" + n)) n++;
      edit({
        slots: [
          ...draft.slots,
          {
            slotId: "C" + n,
            date: prev?.date ?? "",
            time: "",
            invigilators: prev?.invigilators ?? "6",
            maxRooms: prev?.maxRooms ?? "3",
          },
        ],
      });
    }
    update({ row: rows.length });
    setFilter("");
    setOnlyIssues(false);
    setPage(Math.floor(rows.length / 50));
    focusNewRow.current = true;
  }

  function replace(i: number, patch: Record<string, string | boolean>) {
    const list = current().draft[tab];
    edit({ [tab]: list.map((r, k) => (i === k ? { ...r, ...patch } : r)) });
  }

  function focusIssue(issue: DraftIssue) {
    const targetRow = issue.row ?? 0;
    update({ row: targetRow });
    if (issue.view !== tab) {
      navigate(issue.view);
      return;
    }
    setFilter("");
    setOnlyIssues(false);
    setPage(Math.floor(targetRow / 50));
  }

  const course = draft.courses[index];
  const auditIssues =
    auditScope === "tab"
      ? health.issues.filter((i) => i.view === tab)
      : health.issues;

  return {
    tab,
    draft,
    tools,
    busy,
    toggle,
    filter,
    setFilter,
    setPage,
    tabRowIssuesCount,
    onlyIssues,
    setOnlyIssues,
    course,
    index,
    replace,
    filtered,
    start,
    last,
    editorToolbar: {
      tab,
      health,
      draft,
      auditOpen,
      setAuditOpen,
      tools,
      busy,
      rows,
      toggle,
      add,
    },
    editorIssues: {
      auditOpen,
      health,
      setAuditScope,
      auditScope,
      tab,
      setAuditOpen,
      auditIssues,
      focusIssue,
    },
    editorTable: {
      filtered,
      table,
      tab,
      start,
      index,
      health,
      toggle,
      replace,
      rows,
    },
  };
}
