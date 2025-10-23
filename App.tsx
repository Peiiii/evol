import React from 'react';
import { useState, useEffect, useCallback } from 'react';
import { Type as GeminiType } from "@google/genai";
import { ChatPanel } from './components/ChatPanel';
import { ToolboxPanel } from './components/ToolboxPanel';
import { BrainIcon } from './components/icons/BrainIcon';
import { ChatMessage, Tool, StorableTool } from './types';
import { toolDB } from './services/db';
import { callGeminiWithTools } from './services/geminiService';
import { ConfirmationModal } from './components/ConfirmationModal';

const App: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [tools, setTools] = useState<Tool[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [confirmation, setConfirmation] = useState<{ message: string; resolve: (value: boolean) => void; } | null>(null);


  const storableToExecutable = (storable: StorableTool): Tool => {
    const fn = new Function('args', 'window', `
      const fn = ${storable.code};
      return fn(args, window);
    `);
    
    return {
      name: storable.name,
      description: storable.description,
      parameters: storable.parameters,
      execute: async (args: any) => fn(args, window), // Pass window object to the execution scope
      code: storable.code, // Preserve the code for debugging
    };
  };

  // IMPORTANT: The `create_new_tool` function is the core of the agent's evolution.
  // It is defined here and passed to the agent as a standard tool.
  const createNewTool = useCallback(async ({ name, description, parameters, code }: { name: string, description: string, parameters: string, code: string }) => {
    try {
      // SECURITY WARNING: Using new Function() can be dangerous.
      // In a production environment, this code should be run in a sandboxed environment.
      const parsedParams = JSON.parse(parameters);
      
      const newTool: StorableTool = {
        name,
        description,
        parameters: parsedParams,
        code,
      };

      await toolDB.addTool(newTool);
      
      const executableTool = storableToExecutable(newTool);
      setTools(prevTools => [...prevTools, executableTool]);

      return executableTool; // Return the executable tool object on success
    } catch (error: any) {
      console.error("Error creating new tool:", error);
      return error; // Return the error on failure
    }
  }, []);

  useEffect(() => {
    // Expose a custom confirmation function to the window object for the sandboxed tool code to use.
    (window as any).showConfirmation = (message: string): Promise<boolean> => {
      return new Promise((resolve) => {
        setConfirmation({ message, resolve });
      });
    };

    return () => {
      delete (window as any).showConfirmation;
    };
  }, []);

  useEffect(() => {
    const loadTools = async () => {
      const initialTools: Tool[] = [
        {
          name: 'create_new_tool',
          description: 'Creates a new tool for the agent to use in the future. Use this when you cannot fulfill a user request with your existing tools.',
          parameters: {
            type: GeminiType.OBJECT,
            properties: {
              name: { type: GeminiType.STRING, description: 'The unique name of the tool, e.g., "calculateFactorial".' },
              description: { type: GeminiType.STRING, description: 'A detailed description of what the tool does.' },
              parameters: { type: GeminiType.STRING, description: 'A JSON string describing the arguments the tool accepts, following OpenAI function schema. e.g. \'{"type": "OBJECT", "properties": {"num": {"type": "NUMBER", "description": "The number to process."}}, "required": ["num"]}\'' },
              code: { type: GeminiType.STRING, description: 'A string of JavaScript code for an async anonymous function that takes one object argument. e.g., "async ({num}) => { let result = 1; for(let i = 2; i <= num; i++) result *= i; return result; }"' },
            },
            required: ['name', 'description', 'parameters', 'code'],
          },
          execute: createNewTool,
          // No code property for the built-in tool
        },
      ];
      
      const savedTools = await toolDB.getTools();
      const executableSavedTools = savedTools.map(storableToExecutable);
      setTools([...initialTools, ...executableSavedTools]);
      
      setMessages([{
        id: 'init',
        role: 'agent',
        content: "Hello! I am an evolving AI agent. I can learn new skills by creating my own tools. How can I help you today?"
      }]);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    loadTools();
  }, [createNewTool]);

  const addMessage = (message: Omit<ChatMessage, 'id'>) => {
    setMessages(prev => [...prev, { ...message, id: Date.now().toString() }]);
  };

  const handleSendMessage = async (userInput: string) => {
    const userMessage: ChatMessage = { id: Date.now().toString(), role: 'user', content: userInput };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setIsLoading(true);

    let currentHistory = [...newMessages];
    let availableTools = [...tools]; // Use a local, mutable copy for the loop
    
    try {
        for(let i=0; i<5; i++) { // Limit to 5 tool-use cycles to prevent infinite loops
            const toolDeclarations = availableTools.map(t => ({
                name: t.name,
                description: t.description,
                parameters: t.parameters,
            }));

            const response = await callGeminiWithTools(currentHistory, toolDeclarations);
            const responsePart = response?.candidates?.[0].content.parts[0];

            if (responsePart.functionCall) {
                const fnCall = responsePart.functionCall;
                const toolToCall = availableTools.find(t => t.name === fnCall.name);
                
                addMessage({ role: 'system', content: `Using tool: ${fnCall.name}` });

                if(toolToCall) {
                    const agentMessageWithToolCall: ChatMessage = {
                      id: Date.now().toString() + "-agent",
                      role: 'agent',
                      content: "", // No text content when calling a tool
                      toolCalls: [fnCall],
                    };
                    currentHistory.push(agentMessageWithToolCall);
                  
                    const result = await toolToCall.execute(fnCall.args);
                    
                    let toolResultForHistory: any;

                    if (fnCall.name === 'create_new_tool') {
                      if (result instanceof Error) {
                        toolResultForHistory = `Failed to create tool. Error: ${result.message}. Please check the parameters and code format.`;
                        addMessage({ role: 'agent', content: toolResultForHistory });
                        break; // Stop execution if tool creation fails
                      } else {
                        // Successfully created a tool, add it to our local list immediately
                        availableTools.push(result);
                        toolResultForHistory = `Tool '${result.name}' was created successfully. Now proceeding to use it to fulfill the original request.`;
                      }
                    } else {
                      toolResultForHistory = result;
                    }
                    
                    const systemMessageWithToolResult: ChatMessage = {
                      id: Date.now().toString() + "-system",
                      role: 'system',
                      content: "",
                      toolResult: {
                        callId: "unused",
                        toolName: fnCall.name,
                        result: toolResultForHistory
                      }
                    };
                    currentHistory.push(systemMessageWithToolResult);
                    // continue loop to get next AI response
                } else {
                    addMessage({ role: 'agent', content: `Error: Tool '${fnCall.name}' not found.` });
                    break;
                }
            } else if (responsePart.text) {
                addMessage({ role: 'agent', content: responsePart.text });
                break; // Exit loop on final text response
            } else {
                addMessage({ role: 'agent', content: "I'm not sure how to proceed." });
                break;
            }
        }
    } catch (error) {
      console.error(error);
      addMessage({ role: 'agent', content: 'Sorry, something went wrong.' });
    } finally {
      setIsLoading(false);
    }
  };


  return (
    <>
      <div className="h-screen w-screen bg-slate-900 flex flex-col font-sans">
        <header className="flex-shrink-0 bg-slate-900/70 backdrop-blur-sm border-b border-slate-700 p-3 flex items-center gap-3">
          <BrainIcon className="w-8 h-8 text-cyan-400" />
          <div>
            <h1 className="text-xl font-bold text-slate-100">Evolving AI Agent</h1>
            <p className="text-xs text-slate-400">Powered by Gemini</p>
          </div>
        </header>
        <main className="flex-grow grid grid-cols-1 md:grid-cols-3 min-h-0">
          <div className="md:col-span-2 h-full min-h-0">
            <ChatPanel messages={messages} isLoading={isLoading} onSendMessage={handleSendMessage} />
          </div>
          <div className="hidden md:block md:col-span-1 h-full min-h-0">
            <ToolboxPanel tools={tools} />
          </div>
        </main>
      </div>
      <ConfirmationModal
        isOpen={!!confirmation}
        message={confirmation?.message || ''}
        onConfirm={() => {
          confirmation?.resolve(true);
          setConfirmation(null);
        }}
        onCancel={() => {
          confirmation?.resolve(false);
          setConfirmation(null);
        }}
      />
    </>
  );
};

export default App;