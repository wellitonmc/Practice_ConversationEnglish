
export enum SessionStatus {
  DISCONNECTED = 'DISCONNECTED',
  CONNECTING = 'CONNECTING',
  CONNECTED = 'CONNECTED',
  ERROR = 'ERROR',
}

export interface TranscriptionMessage {
  speaker: 'user' | 'ai';
  text: string;
  isFinal: boolean;
}

export interface Scenario {
  id: string;
  title: string;
  emoji: string;
  prompt: string;
}
