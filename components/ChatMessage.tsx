
import React from 'react';
import { ChatMessage as Message } from '../types';
import { BrainIcon } from './icons/BrainIcon';
import { ToolIcon } from './icons/ToolIcon';

interface ChatMessageProps {
  message: Message;
}

const UserAvatar: React.FC = () => (
  <div className="w-8 h-8 rounded-full bg-slate-600 flex items-center justify-center font-bold text-slate-300 flex-shrink-0">
    U
  </div>
);

const AgentAvatar: React.FC = () => (
  <div className="w-8 h-8 rounded-full bg-cyan-500 flex items-center justify-center flex-shrink-0">
    <BrainIcon className="w-5 h-5 text-slate-900" />
  </div>
);

export const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
  const isUser = message.role === 'user';
  const isSystem = message.role === 'system';

  if (isSystem) {
    return (
      <div className="flex items-center justify-center my-4">
        <div className="text-xs text-slate-400 bg-slate-700/50 px-3 py-1 rounded-full flex items-center gap-2">
          <ToolIcon className="w-4 h-4" />
          <span>{message.content}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex items-start gap-3 my-4 ${isUser ? 'justify-end' : ''}`}>
      {!isUser && <AgentAvatar />}
      <div
        className={`max-w-[80%] rounded-lg px-4 py-3 ${
          isUser
            ? 'bg-cyan-500 text-slate-900 rounded-br-none'
            : 'bg-slate-700 text-slate-200 rounded-bl-none'
        }`}
      >
        <p className="whitespace-pre-wrap">{message.content}</p>
      </div>
      {isUser && <UserAvatar />}
    </div>
  );
};
