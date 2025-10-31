/**
 * @file src/api/proofreader.js
 * @description Proofreader API wrapper
 * @author Koustubh Badshah
 */

import sessionManager from './sessionManager.js';

/**
 * Proofreader API wrapper
 * @param {String} emailContent The email content to proofread.
 * @returns {Object} The proofread result.
 */
export async function proofreadEmail({ emailContent }) {
  if (
    !emailContent ||
    typeof emailContent !== "string" ||
    !emailContent.trim()
  ) {
    throw new Error("Invalid input: emailContent must be a non-empty string.");
  }

  if (!("Proofreader" in self)) {
    console.warn("Proofreader API is not available in this environment.");
    return "Proofreader API is not supported in this version of Chrome.";
  }

  try {
    const availability = await Proofreader.availability();
    if (availability === "unavailable") {
      console.warn("Proofreader API currently unavailable.");
      return "Proofreader API is not available at the moment.";
    }
    // Add email content to history
    sessionManager.addToHistory('user', emailContent);

    // Get conversation history
    const conversationHistory = sessionManager.getFormattedHistory();

    const proofreader = await Proofreader.create({
      sharedContext: `Consider previous conversation context when proofreading: \n ${conversationHistory}`,
      monitor(m) {
        m.addEventListener("downloadprogress", (e) => {
          console.log(`Downloaded ${e.loaded * 100}%`);
        });
      }
    });
    
    const res = await proofreader.proofread(emailContent);

    // Sometimes the API may return an object without correctedInput or with a placeholder.
    const corrected = res && (res.correctedInput || res.correctedText || res.corrections || '');

    if (!corrected || typeof corrected !== 'string' || corrected.trim().length === 0) {
      // If we couldn't get useful corrected text, return a helpful message instead of the placeholder.
      return 'Proofreading did not return any suggestions. The input may be too short or empty.';
    }

    // Add proofread response to history (only store a short preview)
    sessionManager.addToHistory('assistant', corrected.substring(0, 200));

    const result = formatToPlainText(corrected);
    return result;
  } catch (error) {
    console.log(error);
  }
}


/**
 * Converts HTML-formatted text (like from an email or web editor)
 * into clean, readable plain text.
 */
function formatToPlainText(htmlString) {
  // Create a temporary element
  const tempDiv = document.createElement("div");
  tempDiv.innerHTML = htmlString;

  // Replace <br> and <p> with newlines
  tempDiv.querySelectorAll("br").forEach(br => (br.outerHTML = "\n"));
  tempDiv.querySelectorAll("p").forEach(p => {
    p.outerHTML = p.textContent + "\n\n";
  });

  // Decode HTML entities and strip all other tags
  const plainText = tempDiv.textContent || tempDiv.innerText || "";

  // Clean up extra blank lines/spaces
  return plainText
    .replace(/\u00A0/g, " ") // remove &nbsp;
    .replace(/\n{3,}/g, "\n\n") // limit multiple newlines
    .trim();
}
