
import { v4 as uuidv4 } from 'uuid';
import { WorldConfig, DEFAULT_WORLD_CONFIG } from './world-config';

// Use a UUID to ensure test data is unique and consistent across tests
export const testRunId = uuidv4();

export const TEST_WORLD_CONFIG: WorldConfig = {
  ...DEFAULT_WORLD_CONFIG,
  global: {
    ...DEFAULT_WORLD_CONFIG.global,
    backgroundColor: '#111111', // Use a distinct color for testing
  },
  levels: [
    {
      id: 1,
      label: `Test Level ${testRunId}`,
      enabled: true,
      objectCount: 10,
      objectConfig: {
        type: 'circle',
        color: '#FF0000',
        scale: 1,
      },
    },
  ],
};

describe('World Configuration', () => {
  it('should create a valid test world configuration', () => {
    expect(TEST_WORLD_CONFIG).toBeDefined();
    expect(TEST_WORLD_CONFIG.levels.length).toBe(1);
    expect(TEST_WORLD_CONFIG.levels[0].label).toContain(testRunId);
    expect(TEST_WORLD_CONFIG.global.backgroundColor).toBe('#111111');
  });

  it('should have a coherent test ID', () => {
    expect(testRunId).toBeDefined();
    expect(typeof testRunId).toBe('string');
  });
});
