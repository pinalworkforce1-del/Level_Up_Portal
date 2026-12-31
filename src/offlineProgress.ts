type CloudProgressRow = {
  module_id: string;
  xp: number;
  is_complete: boolean;
  journey_state: Record<string, unknown> | null;
  updated_at: string;
  completed_at?: string | null;
};

type LocalProgressRow = CloudProgressRow & {
  pending?: boolean;
  last_synced_at?: string | null;
};

// Career Tree rows need module-aware reconciliation, not generic timestamp upserts.
const protectedCareerTree = new Set(["discover-me", "explore-careers"]);

// Money Moves has a shared activity ledger, so generic last-write-wins
// cannot reconcile concurrent Classic/Immersive work safely.
type MoneyMovesAdapter = { mergeCloud: (a: unknown, b: unknown, preferLocalCursor?: boolean) => Record<string, unknown> };
let moneyMovesAdapterPromise: Promise<MoneyMovesAdapter> | null = null;
async function moneyMovesAdapter(): Promise<MoneyMovesAdapter> {
  if (!moneyMovesAdapterPromise) {
    const root = import.meta.env.BASE_URL + "money-moves/";
    moneyMovesAdapterPromise = (async () => {
      await import(/* @vite-ignore */ root + "money-moves-income-v1.js");
      await import(/* @vite-ignore */ root + "mm-shared-progress-v1.js");
      const adapter = (window as Window & { MoneyMovesProgress?: MoneyMovesAdapter }).MoneyMovesProgress;
      if (!adapter) throw new Error("Money Moves reconciliation unavailable");
      return adapter;
    })().catch((error) => { moneyMovesAdapterPromise = null; throw error; });
  }
  return moneyMovesAdapterPromise;
}
function moneyMovesState(row?: CloudProgressRow | null) {
  if (!row) return null;
  return { ...(row.journey_state || {}), xp: Math.max(Number(row.journey_state?.xp || 0), Number(row.xp || 0)),
    finished: Boolean(row.journey_state?.finished || row.is_complete),
    savedAt: row.journey_state?.savedAt || row.updated_at,
    completedAt: row.journey_state?.completedAt || row.completed_at || null };
}

// Shadow Passage shares one activity ledger across Classic and Immersive.
type ShadowPassageAdapter = { fromRow: (row?: CloudProgressRow | null) => Record<string, unknown> | null; mergeCloud: (a: unknown, b: unknown, preferLocalCursor?: boolean) => Record<string, unknown> };
let shadowPassageAdapterPromise: Promise<ShadowPassageAdapter> | null = null;
async function shadowPassageAdapter(): Promise<ShadowPassageAdapter> {
  if (!shadowPassageAdapterPromise) {
    const path = import.meta.env.BASE_URL + "shadow-passage/sp-shared-progress-v1.js";
    shadowPassageAdapterPromise = (async () => {
      await import(/* @vite-ignore */ path);
      const adapter = (window as Window & { ShadowPassageProgress?: ShadowPassageAdapter }).ShadowPassageProgress;
      if (!adapter) throw new Error("Shadow Passage reconciliation unavailable");
      return adapter;
    })().catch(error => { shadowPassageAdapterPromise = null; throw error; });
  }
  return shadowPassageAdapterPromise;
}

const BASE_KEY = "level-up-offline-progress-v2";
const keyFor = (userId: string) => `${BASE_KEY}:${userId}`;

function readLocal(userId: string): Record<string, LocalProgressRow> {
  try {
    const raw = localStorage.getItem(keyFor(userId));
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocal(userId: string, data: Record<string, LocalProgressRow>) {
  localStorage.setItem(keyFor(userId), JSON.stringify(data));
}

function newerOrFurther(local: LocalProgressRow, remote?: CloudProgressRow | null) {
  if (!remote) return true;
  if (local.is_complete && !remote.is_complete) return true;
  if ((local.xp || 0) > (remote.xp || 0)) return true;
  const lt = Date.parse(local.updated_at || "") || 0;
  const rt = Date.parse(remote.updated_at || "") || 0;
  return lt >= rt;
}

export function mergeOfflineProgress(rows: CloudProgressRow[] | null | undefined, userId: string): CloudProgressRow[] {
  const remote = new Map((rows || []).map((row) => [row.module_id, row]));
  const local = readLocal(userId);

  for (const entry of Object.values(local)) {
    if (!entry?.module_id || protectedCareerTree.has(entry.module_id)) continue;
    const cloud = remote.get(entry.module_id);
    if ((entry.module_id === "money-moves" || entry.module_id === "shadow-passage") && cloud) {
      const chosen = newerOrFurther(entry, cloud) ? entry : cloud;
      remote.set(entry.module_id, { ...chosen, xp: Math.max(Number(entry.xp || 0), Number(cloud.xp || 0)), is_complete: Boolean(entry.is_complete || cloud.is_complete), completed_at: entry.completed_at || cloud.completed_at || null });
      continue;
    }
    if (newerOrFurther(entry, cloud)) {
      remote.set(entry.module_id, {
        module_id: entry.module_id,
        journey_state: entry.journey_state || {},
        xp: Number(entry.xp || 0),
        is_complete: Boolean(entry.is_complete),
        updated_at: entry.updated_at || new Date().toISOString(),
        completed_at: entry.completed_at || null,
      });
    }
  }

  return [...remote.values()];
}

export function pendingOfflineCount(userId: string) {
  return Object.values(readLocal(userId)).filter((row) => row?.pending).length;
}

export async function flushOfflineProgress(supabase: any, userId: string) {
  if (!supabase || !userId || !navigator.onLine) return null;

  const localMap = readLocal(userId);
  const pending = Object.values(localMap).filter((row) => row?.pending && row.module_id && !protectedCareerTree.has(row.module_id));
  if (!pending.length) return null;

  const ids = pending.map((row) => row.module_id);
  const { data: remoteRows, error: remoteError } = await supabase
    .from("module_progress")
    .select("module_id,xp,is_complete,journey_state,updated_at,completed_at")
    .eq("user_id", userId)
    .in("module_id", ids);

  if (remoteError) return null;
  const remote = new Map<string, CloudProgressRow>(((remoteRows || []) as CloudProgressRow[]).map((row) => [row.module_id, row]));

  let changed = false;
  for (const entry of pending) {
    const cloud = remote.get(entry.module_id);
    if (entry.module_id === "money-moves") {
      try {
        const adapter = await moneyMovesAdapter();
        const merged: Record<string, unknown> = { ...adapter.mergeCloud(moneyMovesState(entry), moneyMovesState(cloud)), accountId: userId };
        const completed = Boolean(merged.finished);
        const now = new Date().toISOString();
        const completedAt = completed ? String(merged.completedAt || entry.completed_at || cloud?.completed_at || now) : null;
        const journey = { ...merged, completedAt, savedAt: now };
        const saved = { user_id: userId, module_id: entry.module_id, journey_state: journey,
          xp: Number(merged.xp || 0), is_complete: completed, updated_at: now, completed_at: completedAt };
        const { error } = await supabase.from("module_progress").upsert(saved, { onConflict: "user_id,module_id" });
        if (error) continue;
        localMap[entry.module_id] = { ...entry, ...saved, pending: false, last_synced_at: now };
        changed = true;
      } catch (_) { /* Leave the scoped pending record intact for the module's next sync. */ }
      continue;
    }
    if (entry.module_id === "shadow-passage") {
      try {
        const adapter = await shadowPassageAdapter();
        const merged = adapter.mergeCloud(adapter.fromRow(entry), adapter.fromRow(cloud));
        const completed = Boolean(merged.finished), now = new Date().toISOString();
        const completedAt = completed ? String(merged.completionDate || entry.completed_at || cloud?.completed_at || now) : null;
        const journey = { ...merged, completionDate: completedAt, updatedAt: now };
        const saved = { user_id: userId, module_id: entry.module_id, journey_state: journey,
          xp: Number(merged.xp || 0), is_complete: completed, updated_at: now, completed_at: completedAt };
        // Recheck the active account before posting any previously queued local answers.
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData?.session?.user?.id !== userId) continue;
        const { error } = await supabase.from("module_progress").upsert(saved, { onConflict: "user_id,module_id" });
        if (error) continue;
        // Do not settle an offline entry that changed in another tab during the request.
        const latest = readLocal(userId)[entry.module_id];
        if (latest?.updated_at === entry.updated_at) {
          localMap[entry.module_id] = { ...entry, ...saved, pending: false, last_synced_at: now };
          changed = true;
        } else if (latest) {
          localMap[entry.module_id] = latest;
        }
      } catch (_) { /* Keep pending work for the next authenticated sync. */ }
      continue;
    }
    if (newerOrFurther(entry, cloud)) {
      const { error } = await supabase.from("module_progress").upsert({
        user_id: userId,
        module_id: entry.module_id,
        journey_state: entry.journey_state || {},
        xp: Number(entry.xp || 0),
        is_complete: Boolean(entry.is_complete),
        updated_at: entry.updated_at || new Date().toISOString(),
        completed_at: entry.is_complete ? (entry.completed_at || entry.updated_at || new Date().toISOString()) : null,
      }, { onConflict: "user_id,module_id" });
      if (error) continue;
    }

    localMap[entry.module_id] = {
      ...entry,
      pending: false,
      last_synced_at: new Date().toISOString(),
    };
    changed = true;
  }

  if (changed) writeLocal(userId, localMap);

  const { data } = await supabase
    .from("module_progress")
    .select("module_id,xp,is_complete,journey_state,updated_at,completed_at")
    .eq("user_id", userId);

  return (data || []) as CloudProgressRow[];
}

