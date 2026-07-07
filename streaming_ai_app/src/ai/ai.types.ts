export type SseEventName = 'status' | 'chunk' | 'done' | 'error';

export interface SsePayload {
  message?: string;
  text?: string;
}
