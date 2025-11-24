export interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

export interface MessageActions {
  onCopy: (messageId: string) => void;
  onRegenerate: (messageId: string) => void;
  onDelete: (messageId: string) => void;
}

export interface Chat {
  id: string;
  title: string;
  createdAt: Date;
  lastMessageAt?: Date;
}

export interface ChatRequest {
  message: string;
  chat_id?: string;
}

export interface ChatResponse {
  response: string;
  chat_id: string;
  status: string;
}