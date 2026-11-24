import 'server-only';
import { cache } from 'react';
import { withRole, type Tx } from './db';

export interface Settings {
  studentsEnabled: boolean;
  retentionSpamDays: number;
  retentionClosedMonths: number;
  privacyNoticeVersion: string;
  legalReviewed: boolean;
}

export async function readSettings(tx: Tx): Promise<Settings> {
  const [s] = await tx<{
    students_enabled: boolean; retention_spam_days: number; retention_closed_months: number;
    privacy_notice_version: string; legal_reviewed: boolean;
  }[]>`select students_enabled, retention_spam_days, retention_closed_months, privacy_notice_version, legal_reviewed from settings`;
  if (!s) throw new Error('Settings row missing');
  return {
    studentsEnabled: s.students_enabled,
    retentionSpamDays: s.retention_spam_days,
    retentionClosedMonths: s.retention_closed_months,
    privacyNoticeVersion: s.privacy_notice_version,
    legalReviewed: s.legal_reviewed,
  };
}

export const getSettings = cache(() => withRole('public', null, readSettings));
