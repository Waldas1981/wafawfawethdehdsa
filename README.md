# Blooket answer-key helper

A browser userscript that selects a matching answer during a Blooket game using **your own answer key**. It does not discover answers to unknown questions or guarantee correct answers; the supplied key must be correct.

## Setup

1. Install a userscript manager such as Tampermonkey or Violentmonkey in your browser.
2. Create a new userscript, paste in the contents of `blooket-auto-answer.user.js`, and save it.
3. Open or refresh a game at `https://play.blooket.com/`. In the helper panel, enter a JSON object mapping the full question text to the full correct answer text, for example:

   ```json
   {
     "What is 2 + 2?": "4",
     "What color is the sky?": "Blue"
   }
   ```

4. Alternatively, use the file picker to load a local `.json` file in the same format. The file may also contain an array of `{ "question": "...", "correctAnswers": ["..."] }` objects, or an object with a `questions` array in that format. Only the file you select is read; the script does not scan your device or Blooket files.
5. Click **Save & start**. Click **Stop** to pause. The key is saved in your browser's local storage when available.

Matching ignores capitalization and extra whitespace, but otherwise requires exact text. The script waits a random 1–3 seconds (plus up to half a second for polling) and only clicks when exactly one visible answer matches; unknown questions are left alone. It depends on Blooket's page layout and may need its selectors updated if Blooket changes. Image-only answers, other game layouts, and consecutive identical questions may not work. It has not been verified against a live game.

## Compatibility research

The question and answer selectors follow the approach used in [answer.js](https://github.com/mmccall0813/answer.js/blob/main/answer.js). That project last pushed code in 2024, so its selectors are not proof of compatibility with the current Blooket site. This helper uses a supplied answer key and does not fetch game data or join extra players.
