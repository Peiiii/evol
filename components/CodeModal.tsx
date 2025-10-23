import React, { useEffect } from 'react';
import { Tool } from '../types';

interface CodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  tool: Tool;
}

export const CodeModal: React.FC<CodeModalProps> = ({ isOpen, onClose, tool }) => {
  useEffect(() => {
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('keydown', handleEsc);
    };
  }, [onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
      aria-modal="true"
      role="dialog"
    >
      <div
        className="bg-slate-800 border border-slate-700 rounded-lg shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between p-4 border-b border-slate-700 flex-shrink-0">
          <h2 className="text-lg font-bold text-slate-100">
            Source Code: <span className="text-cyan-400 font-mono">{tool.name}</span>
          </h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white"
            aria-label="Close modal"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </header>

        <main className="p-6 overflow-y-auto">
          <div>
            <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Parameters</h3>
            <pre className="mt-2 bg-slate-900 text-slate-300 text-sm rounded-md p-3 overflow-x-auto">
              <code>{JSON.stringify(tool.parameters, null, 2)}</code>
            </pre>
          </div>

          <div className="mt-6">
            <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Code</h3>
            <pre className="mt-2 bg-slate-900 text-cyan-300 text-sm rounded-md p-3 overflow-x-auto">
              <code>{tool.code}</code>
            </pre>
          </div>
        </main>
      </div>
    </div>
  );
};
