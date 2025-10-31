/**
 * @file translator.js
 * Module to interact with the Translator API.
 * Uses the Translator API to translate email content.
 * Requires no user activation to create the translator instance.
 * Author: Koustubh Badshah
 */


/**
 * Translates email content to English using the Translator API.
 * @param {String} emailContent 
 * @param {String} language 
 * @returns translated text
 */
export async function translate({ emailContent, language }) {
  if ("Translator" in self) {
    const translator = await Translator.create({
      sourceLanguage: language,
      targetLanguage: "en",
      monitor(m) {
        m.addEventListener("downloadprogress", (e) => {
          console.log(`Downloaded ${e.loaded * 100}%`);
        });
      },
    });
    const translatedText = await translator.translate(emailContent);
    return translatedText;
  } else {
    // The Translator API is not supported.
  }
}
