import { describe, expect, it } from 'vitest';
import {
  PATROL_OPERATIONAL_COLLECTIONS,
  PATROL_SUBCOLLECTIONS,
  resolveTargetProjectId,
} from './migrate-patrol-firestore.mjs';

describe('migrate-patrol-firestore', () => {
  it('covers all operational patrol collections and excludes legacy account collections', () => {
    expect(PATROL_OPERATIONAL_COLLECTIONS).toContain('schoolSettings');
    expect(PATROL_OPERATIONAL_COLLECTIONS).toContain('staffProfiles');
    expect(PATROL_OPERATIONAL_COLLECTIONS).toContain('timetables');
    expect(PATROL_OPERATIONAL_COLLECTIONS).toContain('timetableArchives');
    expect(PATROL_OPERATIONAL_COLLECTIONS).toContain('leaveRecords');
    expect(PATROL_OPERATIONAL_COLLECTIONS).toContain('patrolLogs');
    expect(PATROL_OPERATIONAL_COLLECTIONS).toContain('absences');
    expect(PATROL_OPERATIONAL_COLLECTIONS).toContain('incidents');

    expect(PATROL_OPERATIONAL_COLLECTIONS).not.toContain('allowedAccounts');
    expect(PATROL_OPERATIONAL_COLLECTIONS).not.toContain('admins');
    expect(PATROL_OPERATIONAL_COLLECTIONS).not.toContain('userPrivate');
    expect(PATROL_SUBCOLLECTIONS.timetableArchives).toEqual(['slots']);
  });

  it('resolves targetProjectId from env, service account JSON, or default fallback', () => {
    expect(resolveTargetProjectId('custom-patrol', { project_id: 'sa-proj' })).toBe('custom-patrol');
    expect(resolveTargetProjectId('', { project_id: 'ltps-campus-patrol' })).toBe('ltps-campus-patrol');
    expect(resolveTargetProjectId('', null)).toBe('ltps-campus-patrol');
  });
});
