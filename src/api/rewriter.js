/**
 *  @file src/api/rewriter.js
 *  Module to interact with the Rewriter API.
 *  Uses the built-in Google Chrome Rewriter API to rewrite email content.
 *  This can be used to improve tone, clarity, and overall quality of emails.
 *  Author: Koustubh Badshah
 */

import sessionManager from './sessionManager.js';

/**
 *  Rewrites the given email content using the Rewriter API.
 * @param {String} emailContent The email content to be rewritten.
 * @returns {Promise<String>} The rewritten email content.
 */
export async function rewriteEmail({ emailContent }) {
  if (
    !emailContent ||
    typeof emailContent !== "string" ||
    !emailContent.trim()
  ) {
    throw new Error("Invalid input: emailContent must be a non-empty string.");
  }

  if (!("Rewriter" in self)) {
    console.warn("Rewriter API is not available in this environment.");
    return "Rewriter API is not supported in this version of Chrome.";
  }
  try {
    // Add email content to history
    sessionManager.addToHistory('user', emailContent);

    // Get conversation history
    const conversationHistory = sessionManager.getFormattedHistory();

    const rewriter = await Rewriter.create({
      sharedContext: `
You are an expert communication assistant specializing in rewriting emails.  
Your task is to improve clarity, tone, and professionalism **without changing the core meaning**.

### Rules for rewriting:
1. Preserve all factual information, dates, and key details.
2. Make the tone polite, concise, and confident.
3. Fix grammar, punctuation, and awkward phrasing.
4. Avoid redundancy and overly complex words.
5. Keep the message readable and professional for email communication.
6. Do not add greetings or closings unless explicitly missing.
7. Never include quoted or irrelevant text from the original message.
8. Output should be in Markdown where applicable (for readability).
      `,
      tone: "as-is",
      format: "as-is",
      length: "as-is",
      monitor(m) {
        m.addEventListener("downloadprogress", (e) => {
          console.log(`Downloaded ${e.loaded * 100}%`);
        });
      },
    });
    const result = await rewriter.rewrite(emailContent, {
      context: `Focus on improving readability and professionalism.  
Ensure it sounds naturally written by a clear, confident communicator.  
Avoid any toxic, negative, or overly casual phrasing.  
If the tone is emotional, balance it with empathy and calmness.

Previous conversation context:
${conversationHistory}`,
    });

    // Validate result
    if (!result || typeof result !== 'string' || result.trim().length === 0) {
      // Don't store empty/invalid results in history
      console.warn('Rewriter returned an empty or invalid response.');
      return 'Rewriting did not produce a useful result.';
    }

    // Avoid storing small placeholder-like outputs
    const trimmed = result.trim();
    if (trimmed === '+' || trimmed === '  +' || trimmed.length < 3) {
      return 'Rewriting did not produce a useful result.';
    }

    // Add rewritten content to history (store a short preview)
    sessionManager.addToHistory('assistant', trimmed.substring(0, 300));

    return result;
  } catch (error) {
    console.error(error);
  }

  // The Rewriter API is not supported.
}
