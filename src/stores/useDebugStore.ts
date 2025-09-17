
import { create } from 'zustand';

type LogType = 'RENDER' | 'EVENT' | 'STATE' | 'MOUNT' | 'UNMOUNT';

interface LogEntry {
  id: number;
  timestamp: string;
  type: LogType;
  component: string;
  instanceId: string;
  message?: string;
}

interface DebugState {
  logs: LogEntry[];
  addLog: (log: Omit<LogEntry, 'id' | 'timestamp'>) => void;
  clearLogs: () => void;
}

let logId = 0;

export const useDebugStore = create<DebugState>((set) => ({
  logs: [],
  addLog: (log) => {
    const newLog: LogEntry = {
      ...log,
      id: logId++,
      timestamp: new Date().toLocaleTimeString('en-US', {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }) + '.' + String(new Date().getMilliseconds()).padStart(3, '0'),
    };
    set((state) => ({ logs: [newLog, ...state.logs].slice(0, 100) })); // Keep last 100 logs
  },
  clearLogs: () => set({ logs: [] }),
}));
