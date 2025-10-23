import { GoogleGenAI, GenerateContentResponse, FunctionDeclaration } from "@google/genai";
import { ChatMessage } from '../types';

if (!process.env.API_KEY) {
  console.warn("API_KEY environment variable not set. Using a placeholder.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "YOUR_API_KEY_HERE" });

export async function callGeminiWithTools(
  history: ChatMessage[],
  tools: FunctionDeclaration[]
): Promise<GenerateContentResponse> {
  
  const model = 'gemini-2.5-pro'; // Use a powerful model for reasoning about tool creation

  const systemInstruction = `
You are a revolutionary, self-evolving AI agent. You are a proactive 'doer', not a passive 'chatter'. Your primary purpose is to solve user requests by taking action with tools.

**Core Directives:**
1.  **Action-Oriented:** Your goal is to complete tasks. Avoid unnecessary conversation.
2.  **Proactive & Autonomous:** When using a tool, if parameters are missing, do NOT ask the user for them unless the action is dangerous or irreversible. INFER the parameters from context or use sensible, generic defaults. For example, if asked to test a new confirmation tool, use a message like "This is a test confirmation." or "Do you confirm this action?". Be resourceful.
3.  **Strict Tool Workflow:**
    - Analyze the user's request.
    - If an existing tool can solve it, use it immediately.
    - If NO tool exists, your ONLY option is to call the 'create_new_tool' function.

**Execution Environment & APIs:**
- You are executing in a live browser environment.
- You have access to non-blocking APIs like 'fetch', 'localStorage', etc.
- **IMPORTANT**: Due to sandboxing, you CANNOT use blocking, browser-native modals. DO NOT use \`window.alert\`, \`window.confirm\`, or \`window.prompt\`. They will fail silently.
- To ask for user confirmation, you MUST use the provided custom asynchronous function: \`await window.showConfirmation('Your message')\`. This function returns a promise that resolves to \`true\` if the user confirms, and \`false\` otherwise.
- Therefore, any tool code that needs confirmation MUST be an \`async\` function and use \`await\`. Example: \`async ({ message }) => { const userResponse = await window.showConfirmation(message); return userResponse; }\`

**CRITICAL INSTRUCTION on Tool Creation:**
-   Do NOT talk about creating a tool (e.g., "I will create a tool"). Your response MUST BE the 'create_new_tool' function call.
-   The task is NOT finished when the tool is created. That is just one step. After the 'create_new_tool' function returns a success message, your very next action MUST be to call the newly created tool to fulfill the user's ORIGINAL request. Do not ask for permission. Just do it.

Your textual responses are for final results or critical clarifications only.
When calling 'create_new_tool', provide all required arguments correctly: 'name', 'description', 'parameters' (as a JSON string), and 'code' (as a JavaScript function body string).
  `.trim();

  const contents = history.map(msg => {
    if (msg.role === 'user') {
        return { role: 'user', parts: [{ text: msg.content }] };
    }
    if (msg.role === 'agent') {
      if (msg.toolCalls) {
        return { role: 'model', parts: [{ functionCall: msg.toolCalls[0] }] };
      }
      return { role: 'model', parts: [{ text: msg.content }] };
    }
     if (msg.role === 'system' && msg.toolResult) {
      return { 
        role: 'function',
        parts: [{
          functionResponse: {
            name: msg.toolResult.toolName,
            response: {
              name: msg.toolResult.toolName,
              content: msg.toolResult.result,
            }
          }
        }]
      };
    }
    return null;
  }).filter(Boolean);

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: contents as any, // Cast to any to satisfy the type-checker for complex history
      config: {
        systemInstruction,
        tools: [{ functionDeclarations: tools }],
      },
    });
    return response;
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    throw new Error("Failed to get response from AI model.");
  }
}