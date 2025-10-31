/**
 * src/api/sessionManager.js
 * Module to manage shared conversation context across different API instances.
 * Author: Koustubh Badshah
 */

class SessionManager {
  constructor() {
    this._context = [];
    this._sharedContext = "";
  }

  /**
   * Adds a new interaction to the conversation history
   * @param {string} role - The role of the message sender ('user' or 'assistant')
   * @param {string} content - The content of the message
   */
  addToHistory(role, content) {
    this._context.push({ role, content });
    // Keep only the last 100 messages for context window management
    if (this._context.length > 100) {
      this._context.shift();
    }
  }

  /**
   * Gets the complete conversation history
   * @returns {Array} Array of message objects with role and content
   */
  getHistory() {
    return this._context;
  }

  /**
   * Sets a shared context string that will be used across all APIs
   * @param {string} context - The shared context to be used
   */
  setSharedContext(context) {
    this._sharedContext = context;
  }

  /**
   * Gets the current shared context
   * @returns {string} The shared context string
   */
  getSharedContext() {
    return this._sharedContext;
  }

  /**
   * Formats the conversation history for API consumption
   * @returns {string} Formatted conversation history
   */
  getFormattedHistory() {
    return this._context
      .map(msg => `${msg.role.toUpperCase()}: ${msg.content}`)
      .join('\n\n');
  }

  /**
   * Clears the conversation history
   */
  clearHistory() {
    this._context = [];
  }
}

// Create a singleton instance
const sessionManager = new SessionManager();

export default sessionManager;