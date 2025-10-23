
import React from 'react';
import { Tool } from '../types';
import { ToolCard } from './ToolCard';
import { BrainIcon } from './icons/BrainIcon';

interface ToolboxPanelProps {
  tools: Tool[];
}

export const ToolboxPanel: React.FC<ToolboxPanelProps> = ({ tools }) => {
  return (
    <div className="bg-slate-800/50 border-l border-slate-700 flex flex-col h-full">
      <div className="p-4 border-b border-slate-700">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <BrainIcon className="w-6 h-6 text-cyan-400" />
          <span>Agent's Toolbox</span>
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          The agent can use and create tools to solve problems.
        </p>
      </div>
      <div className="flex-grow p-4 overflow-y-auto">
        <div className="grid grid-cols-1 gap-4">
          {tools.length > 0 ? (
            tools.map((tool) => <ToolCard key={tool.name} tool={tool} />)
          ) : (
            <div className="text-center text-slate-500 py-8">
              <p>No tools available yet.</p>
              <p className="text-sm">The agent will create them as needed.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
