export type PreviewRecord = { contentId: string; expiresAt: Date; revokedAt: Date | null };
export function previewAuthorized(record: PreviewRecord | null, contentId: string, now: Date) {
  return !!record && record.contentId === contentId && !record.revokedAt && record.expiresAt.getTime() > now.getTime();
}
