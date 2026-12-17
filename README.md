# Blooket answer-key helper

A browser userscript that selects a matching answer during a Blooket game using **your own answer key**. It does not discover answers to unknown questions.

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

4. Click **Save & start**. Click **Stop** to pause. The key is saved in your browser's local storage when available.

Matching ignores capitalization and extra whitespace, but otherwise requires exact text. The script only clicks when exactly one visible answer matches; unknown questions are left alone. It depends on Blooket's page layout and may need its selectors updated if Blooket changes. Image-only answers, other game layouts, and consecutive identical questions may not work. It has not been verified against a live game.
