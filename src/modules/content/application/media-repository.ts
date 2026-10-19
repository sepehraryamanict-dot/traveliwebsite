export type MediaMetadata = { id: string; alt: string; mimeType: string; visibility: string };
export interface MediaRepository { list(): Promise<MediaMetadata[]>; }
