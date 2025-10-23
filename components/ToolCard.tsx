import React, { useState } from 'react';
import { ToolIcon } from './icons/ToolIcon';
import { CodeIcon } from './icons/CodeIcon';
import { Tool } from '../types';
import { CodeModal } from './CodeModal';

interface ToolCardProps {
  tool: Tool;
}

export const ToolCard: React.FC<ToolCardProps> = ({ tool }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <div className="bg-slate-700/50 rounded-lg p-4 border border-slate-600/50 transition-all hover:border-cyan-400/50 hover:bg-slate-700 group">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 overflow-hidden">
            <ToolIcon className="w-6 h-6 text-cyan-400 flex-shrink-0" />
            <h3 className="font-bold text-slate-100 truncate">{tool.name}</h3>
          </div>
          {tool.code && (
            <button
              onClick={() => setIsModalOpen(true)}
              className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 hover:text-cyan-400"
              aria-label={`View code for ${tool.name}`}
              title={`View code for ${tool.name}`}
            >
              <CodeIcon className="w-5 h-5" />
            </button>
          )}
        </div>
        <p className="text-slate-400 text-sm mt-2">{tool.description}</p>
      </div>
      {tool.code && (
        <CodeModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          tool={tool}
        />
      )}
    </>
  );
};
