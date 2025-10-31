// src/side-panel/side-panel.js

import { getSummary } from "../api/summarizer.js";
import { generateReply } from "../api/writer.js";
import { detectedLanguage } from "../api/languageDetector.js";
import { translate } from "../api/translator.js";
import { getPromptResponse } from "../api/prompt.js";
import { rewriteEmail } from "../api/rewriter.js";
import { proofreadEmail } from "../api/proofreader.js";

import sessionManager from '../api/sessionManager.js';

document.addEventListener("DOMContentLoaded", () => {
  // Get references to all the interactive elements
  const buttons = {
    summary: document.getElementById("summary-btn"),
    reply: document.getElementById("reply-btn"),
    improve: document.getElementById("improve-btn"),
    translate: document.getElementById("translate-btn"),
    proofread: document.getElementById("proofread-btn"),
    clear: document.getElementById("clear-btn"),
  };

  const sendBtn = document.getElementById("send-btn");
  const inputText = document.getElementById("input-text");
  const outputContainer = document.getElementById("output-container");

  // Extracts email content from the active tab and returns it (or null on error).
  async function getEmailContent() {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const tab = tabs && tabs[0];
      if (!tab || !tab.id) return null;

      const [result] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: function extractOpenEmailFromPage() {
          // Best-effort generic extraction inside the page context
          const url = location.href;
          const title = document.title;
          const main = document.querySelector('div[role="main"]') || document.body;

          const subjectEl = main.querySelector("h1, h2, .subject, .ha");
          const subject = subjectEl ? subjectEl.innerText.trim() : (document.title || "").trim();

          const senderEl = main.querySelector("[email], .gD, .from, .sender, .adn span");
          const sender = senderEl ? senderEl.innerText.trim() : null;

          const bodyCandidate = main.querySelector(".ii, .adn, .a3s, .gmail_quote");
          const bodyText = bodyCandidate ? bodyCandidate.innerText.trim() : "";

          // Log for debugging but avoid leaking large HTML bodies to console in production
          console.log(url, { subject, sender, bodyLength: bodyText ? bodyText.length : 0 });

          // Combine subject and body but only include non-empty parts
          const parts = [];
          if (subject) parts.push(subject);
          if (sender) parts.push(sender);
          if (bodyText) parts.push(bodyText);

          // If nothing useful found, return null so callers can show a friendly message
          if (parts.length === 0) return null;

          return parts.join('\n\n');
        },
      });

      return result?.result ?? null;
    } catch (err) {
      console.error(err);
      return null;
    }
  }

  /**
   * Appends a message to the output container.
   * @param {string} text The message text.
   * @param {'user' | 'ai' | 'loading'} sender The sender of the message.
   */
  function appendMessage(text, sender) {
    const messageElement = document.createElement("div");
    messageElement.classList.add("message", `${sender}-message`);
    messageElement.textContent = text;
    outputContainer.appendChild(messageElement);
    // Scroll to the bottom to see the latest message
    outputContainer.scrollTop = outputContainer.scrollHeight;
    return messageElement;
  }

  /**
   * Handles sending a prompt to the mock AI and displaying the response.
   * @param {string} promptText The text of the prompt.
   */
  async function handlePrompt(promptText) {
    if (!promptText.trim()) return;

    appendMessage(promptText, "user");
    const loadingElement = appendMessage("Thinking...", "loading");

    const response = await getPromptResponse({promptText});

    loadingElement.remove();
    appendMessage(response, "ai");
  }

  /**
   * Fetches email from the new message compose window.
   * @returns {Promise<string|null>} The email content or null if not found.
   */
  async function getNewEmailContent() {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const tab = tabs && tabs[0];
      if (!tab || !tab.id) return null;

      const [result] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: function extractOpenEmailFromPage() {
          // Best-effort selectors for Gmail compose window. These IDs can change across accounts.
          const subjectEl = document.querySelector('input[aria-label="Subject"]') || document.querySelector('input[id^=":"]');
          const bodyEl = document.querySelector('div[aria-label="Message Body"]') || document.querySelector('div[role="textbox"]');

          const subject = subjectEl ? (subjectEl.value || subjectEl.innerText || '').toString().trim() : '';
          const body = bodyEl ? (bodyEl.innerText || bodyEl.innerHTML || '').toString().trim() : '';

          if (!subject && !body) return null;

          return [subject, body].filter(Boolean).join('\n\n');
        }
      })
      return result?.result ?? null;
    } catch (err) {
      console.error(err);
      return null;
    }
  }

  // Handle sending a custom message from the input field
  sendBtn.addEventListener("click", () => handlePrompt(inputText.value));
  inputText.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault(); // Prevent new line on Enter
      handlePrompt(inputText.value);
      inputText.value = ""; // Clear input after sending
    }
  });

  // summarize button click handler
  buttons.summary.addEventListener("click", async () => {
    const emailContent = await getEmailContent();
    appendMessage("summarize", "user");
    const loadingElement = appendMessage("Thinking...", "loading");
    let summary;
    if (emailContent) {
      summary = await getSummary({emailContent});
    } else {
      summary = "No email content could be found on the active tab.";
    }
    loadingElement.remove();
    appendMessage(summary, "ai");
  });

  // reply button click handler
  buttons.reply.addEventListener("click", async () => {
    const emailContent = await getEmailContent();
    appendMessage("generate a reply", "user");
    const loadingElement = appendMessage("Thinking...", "loading");
    let reply;
    if (emailContent) {
      reply = await generateReply({emailContent});
    } else {
      reply = "No email content could be found on the active tab.";
    }
    loadingElement.remove();
    appendMessage(reply, "ai");
  });

  // translate button click handler
  buttons.translate.addEventListener("click", async () => {
    const emailContent = await getEmailContent();
    appendMessage("translate", "user");
    const loadingElement = appendMessage("Thinking...", "loading");
    let reply;
    if (emailContent) {
      let language = await detectedLanguage(emailContent);
      reply = await translate({emailContent, language});
    } else {
      reply = "No email content could be found on the active tab.";
    }
    loadingElement.remove();
    appendMessage(reply, "ai");
  });

  // improve button click handler
  buttons.improve.addEventListener("click", async () => {
    const emailContent = await getNewEmailContent();
    appendMessage("improve", "user");
    const loadingElement = appendMessage("Thinking...", "loading");
    let reply;
    if (emailContent) {
      reply = await rewriteEmail({emailContent});
    } else {
      reply = "No email content could be found on the active tab.";
    }
    loadingElement.remove();
    appendMessage(reply, "ai");
  });

  // proofread button click handler
  buttons.clear.addEventListener("click", () => {
    sessionManager.clearHistory();
    outputContainer.innerHTML = ''; // Clear the display
    appendMessage("Conversation history cleared", "ai");
  });

  buttons.proofread.addEventListener("click", async () => {
    const emailContent = await getNewEmailContent();
    appendMessage("proofread", "user");
    const loadingElement = appendMessage("Thinking...", "loading");
    let reply;
    if (emailContent) {
      reply = await proofreadEmail({emailContent});
    } else {
      reply = "No email content could be found on the active tab.";
    }
    loadingElement.remove();
    appendMessage(reply, "ai");
  });
});
