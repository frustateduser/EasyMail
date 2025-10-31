/**
 * src/api/languageDetector.js
 * Module to interact with the Language Detector API.
 * Uses the Language Detector API to detect the language of a given text.
 * Requires no user activation to create the language detector instance.
 * Author: Koustubh Badshah
 */


/**
 * function to detect the language of a given text using the Language Detector API.
 * @param {String} text 
 * @returns detected language type
 */
export async function detectedLanguage(text) {
  if ("LanguageDetector" in self) {
    const detector = await LanguageDetector.create({
      monitor(m) {
        m.addEventListener("downloadprogress", (e) => {
          console.log(`Downloaded ${e.loaded * 100}%`);
        });
      },
    });

    const results = await detector.detect(text);

    // for debugging: log all detected languages with confidence scores
    for (const result of results) {
      console.log(result.detectedLanguage, result.confidence);
    }

    let res = results[0]?.detectedLanguage.toString() ?? null;

    return res;
  } else {
    // The Language Detector API is not available.
    console.warn("Language Detector API is not available in this environment.");
  }
}
