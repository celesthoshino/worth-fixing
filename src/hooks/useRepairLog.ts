import { useEffect, useState } from 'react';
import { STORAGE_KEY, loadLog, newId, saveLog, type LogEntry, type LogOutcome, type Plan } from '../lib/repairLog.ts';

export type NewLogEntry = Omit<LogEntry, 'id' | 'createdAt' | 'outcome'>;

export interface RepairLogApi {
  entries: readonly LogEntry[];
  /** False when the browser blocks storage — entries then only last for this visit. */
  persisted: boolean;
  add: (entry: NewLogEntry) => LogEntry;
  setPlan: (id: string, plan: Plan) => void;
  setOutcome: (id: string, outcome: LogOutcome | null) => void;
  remove: (id: string) => void;
  clear: () => void;
}

export function useRepairLog(): RepairLogApi {
  const [entries, setEntries] = useState<LogEntry[]>(() => loadLog());
  const [persisted, setPersisted] = useState(true);

  // Keep several open tabs in sync.
  useEffect(() => {
    const onStorage = (event: StorageEvent): void => {
      if (event.key === STORAGE_KEY) setEntries(loadLog());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const commit = (next: LogEntry[]): void => {
    setEntries(next);
    setPersisted(saveLog(next));
  };

  return {
    entries,
    persisted,
    add: (entry) => {
      const created: LogEntry = { ...entry, id: newId(), outcome: null, createdAt: new Date().toISOString() };
      commit([created, ...entries]);
      return created;
    },
    setPlan: (id, plan) => commit(entries.map((e) => (e.id === id ? { ...e, plan } : e))),
    setOutcome: (id, outcome) => commit(entries.map((e) => (e.id === id ? { ...e, outcome } : e))),
    remove: (id) => commit(entries.filter((e) => e.id !== id)),
    clear: () => commit([]),
  };
}
