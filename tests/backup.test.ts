import { describe, expect, it } from 'vitest';
import { backupFileName, createBackup, MAX_BACKUP_BYTES, readBackup } from '../src/backup';
import { makeState } from './fixtures';

describe('גיבוי ושחזור', () => {
  it('שם הקובץ כולל את התאריך', () => {
    expect(backupFileName(new Date(2026, 11, 11))).toBe('shopping-list-backup-11.12.2026.json');
  });

  it('גיבוי ושחזור מחזירים את אותו מצב', () => {
    const state = { ...makeState(['milk']), currentList: { ...makeState(['milk']).currentList, menu: 'ראשון: פסטה' } };
    expect(readBackup(createBackup(state))).toEqual(state);
  });

  it('קובץ שאינו גיבוי שלנו — null', () => {
    expect(readBackup('לא JSON')).toBeNull();
    expect(readBackup('{"hello":1}')).toBeNull();
    expect(readBackup('[]')).toBeNull();
  });

  it('קובץ גדול מדי — null, בלי לנסות לפענח', () => {
    expect(readBackup(' '.repeat(MAX_BACKUP_BYTES + 1))).toBeNull();
  });
});
