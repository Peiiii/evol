import { Type as GeminiType } from "@google/genai";

export interface ChatMessage {
  id: string;
  role: 'user' | 'agent' | 'system';
  content: string;
  toolCalls?: any[];
  toolResult?: {
    callId: string;
    toolName: string;
    result: any;
  };
}

export interface Tool {
  name: string;
  description: string;
  parameters: {
    type: GeminiType;
    properties: {
      [key: string]: {
        type: GeminiType;
        description: string;
      };
    };
    required: string[];
  };
  execute: (...args: any[]) => Promise<any>;
  code?: string; // Add optional code property for debugging
}

export interface StorableTool {
    name: string;
    description: string;
    parameters: any; // Storing as any for simplicity in IndexedDB
    code: string;
}
