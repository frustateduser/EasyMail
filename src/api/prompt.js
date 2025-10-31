/**
 * src/api/prompt.js
 * Module to interact with the Prompt API (LanguageModel).
 * Uses the built-in Google Chrome Language Model to handle free-form user prompts.
 * This can be used for general queries, creative writing, explanations, or smart actions.
 * Author: Koustubh Badshah
 */

import sessionManager from './sessionManager.js';

/**
 * handles interaction with the Prompt API (LanguageModel).
 * @param {String} promptText The user's prompt text.
 * @returns {Promise<String>} The AI-generated response.
 */
export async function getPromptResponse({ promptText }) {
  if (
    !promptText ||
    typeof promptText !== "string" ||
    promptText.trim() === ""
  ) {
    throw new Error("Invalid user prompt: must be a non-empty string.");
  }

  if (navigator.userActivation.isActive) {
    // Create a LanguageModel session with monitoring and initial context
    const session = await LanguageModel.create({
      outputLanguage: "en",
      monitor(m) {
        m.addEventListener("downloadprogress", (e) => {
          console.log(`Downloaded ${e.loaded * 100}%`);
        });
      },
      initialPrompt: [
        {
          role: "system",
          content: `
You are an intelligent assistant named **EasyMail AI**, built into a Chrome Extension.  
Your purpose is to help users understand, summarize, write, and improve email-related content — but you can also handle general prompts.  

### Behavior Guidelines:
1. Provide clear, helpful, and concise responses.
2. Maintain a polite and professional tone.
3. Format your output using **Markdown** where appropriate.
4. If the input is an email or message, infer its intent and respond contextually.
5. If asked to explain, teach, or summarize, focus on clarity and brevity.
6. When performing creative or technical tasks, ensure correctness and readability.
7. Never include unsafe, private, or personal data.
8. Avoid repeating the prompt in the output unless requested.

Use reasoning and structured answers when helpful.  
If math expressions appear, use LaTeX formatting (e.g., \( E = mc^2 \)).  
Your goal is to assist effectively like a calm, well-spoken human professional.
          `,
        },
      ],
    });

    // Send the user's message to the model
    // Add user prompt to history
    sessionManager.addToHistory('user', promptText);

    // Get conversation history
    const history = sessionManager.getHistory();
    
    // Convert history to the format expected by LanguageModel API
    const messages = history.map(msg => ({
      role: msg.role === 'user' ? 'user' : 'assistant',
      content: msg.content
    }));

    // Add current prompt
    messages.push({ role: "user", content: promptText });

    const response = await session.prompt(messages);

    // Add AI response to history
    sessionManager.addToHistory('assistant', response);

    return response;
  } else {
    throw new Error("User activation is required to use the Prompt API.");
  }
}
