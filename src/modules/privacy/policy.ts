export type ConsentEvidence = { purpose: string; version: string; granted: boolean; createdAt: Date };
export function consentAllows(records: ConsentEvidence[], purpose: string, version: string, now: Date): boolean {
  const latest = records.filter(record => record.purpose === purpose && record.createdAt <= now).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];
  return latest?.version === version && latest.granted;
}
export function assertRequestOwner(ownerId: string, actorId: string) {
  if (!ownerId || ownerId !== actorId) throw new Error('FORBIDDEN');
}
