import type { ContentState } from '../../content/domain/workflow';
import type { AccommodationDefinition, AccommodationDocument } from '../domain/types';
export type AccommodationChange = { kind: 'edit'; input: AccommodationDefinition } | { kind: 'move'; next: ContentState };
export interface AccommodationRepository {
  create(actorId: string, input: AccommodationDefinition): Promise<AccommodationDocument>;
  get(id: string): Promise<AccommodationDocument>;
  list(): Promise<AccommodationDocument[]>;
  mutate(actorId: string, id: string, expectedVersion: number, change: AccommodationChange): Promise<AccommodationDocument>;
}
