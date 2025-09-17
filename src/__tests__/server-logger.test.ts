
/**
 * @jest-environment node
 */
import fs from 'fs/promises';
import path from 'path';
import { logError, getLogs } from '../lib/server-logger';

const logFilePath = path.join(process.cwd(), 'src', 'lib', 'server-log.json');

describe('Server Logger', () => {
  beforeEach(async () => {
    // Ensure the log file is deleted before each test
    try {
      await fs.unlink(logFilePath);
    } catch (error: any) {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    }
  });

  afterAll(async () => {
    // Clean up after all tests
    try {
      await fs.unlink(logFilePath);
    } catch (error: any) {
        if (error.code !== 'ENOENT') {
            throw error;
          }
    }
  });

  it('should create a log file and write the first entry', async () => {
    const message = 'Test error 1';
    const context = { data: 'test data' };

    await logError(message, context);

    const logs = await getLogs();

    expect(logs).toHaveLength(1);
    expect(logs[0].message).toBe(message);
    expect(logs[0].context).toEqual(context);
  });

  it('should add new logs to the beginning of the file', async () => {
    await logError('Error 1', { id: 1 });
    await logError('Error 2', { id: 2 });

    const logs = await getLogs();

    expect(logs).toHaveLength(2);
    expect(logs[0].message).toBe('Error 2');
    expect(logs[1].message).toBe('Error 1');
  });

  it('should return an empty array if the log file does not exist', async () => {
    const logs = await getLogs();
    expect(logs).toEqual([]);
  });

  it('should cap the number of log entries at 50', async () => {
    for (let i = 0; i < 60; i++) {
      await logError(`Error ${i}`, { i });
    }

    const logs = await getLogs();
    expect(logs).toHaveLength(50);
    expect(logs[0].message).toBe('Error 59');
    expect(logs[49].message).toBe('Error 10');
  });
});
