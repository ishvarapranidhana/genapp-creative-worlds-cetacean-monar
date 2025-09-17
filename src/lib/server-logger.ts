
'use server';

import fs from 'fs/promises';
import path from 'path';

interface LogEntry {
  timestamp: string;
  message: string;
  context?: any;
}

const logFilePath = path.join(process.cwd(), 'src', 'lib', 'server-log.json');

async function readLogs(): Promise<LogEntry[]> {
  try {
    await fs.access(logFilePath);
    const data = await fs.readFile(logFilePath, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    // If the file doesn't exist, return an empty array
    return [];
  }
}

async function writeLogs(logs: LogEntry[]): Promise<void> {
  await fs.writeFile(logFilePath, JSON.stringify(logs, null, 2), 'utf-8');
}

export async function logError(message: string, context?: any): Promise<void> {
  const logs = await readLogs();
  const newLog: LogEntry = {
    timestamp: new Date().toISOString(),
    message,
    context,
  };

  // Keep the log from growing indefinitely
  const updatedLogs = [newLog, ...logs].slice(0, 50);

  await writeLogs(updatedLogs);
}

export async function getLogs(): Promise<LogEntry[]> {
    return await readLogs();
}
