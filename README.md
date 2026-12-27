# Heli (ಹೇಳಿ, "tell us")

A patient says what a medicine did to them, in Kannada, Hindi or English. Heli turns the words into a draft of India's side-effect report, asks only for what is missing, and hands it to a pharmacist to check.

Built for Hacknexus. It is a working prototype. It has not been used with real patients.

## Why

Most side effects never get reported. A review of 37 studies found that a median of 94% go unreported ([Hazell and Shakir, 2006](https://doi.org/10.2165/00002018-200629050-00003)). India's form asks for dates, doses and outcomes in English medical terms. Patients know what happened to them, but not how to put it in those boxes.

## How it works

1. The patient presses the button and speaks, or types.
2. Fixed word rules look for danger signs, such as trouble breathing or a swollen face. If one is found, the page tells them to call 108 or go to a hospital, before anything else.
3. A language model picks out the facts and must give the patient's exact words for each one.
4. Heli checks every quote against what the patient really said. **No quote, no entry.** Values that fail are set aside for the pharmacist to see and never enter the draft.
5. The page asks for what is still missing, one question at a time, required ones first.
6. The pharmacist sees each entry beside the words it came from, corrects it, answers the Naranjo questions and picks a causality category.

Heli never files a report by itself. The reporter's details and signature are left for the person who files it.

## Run it

You need Node 20 or newer. There is nothing to install.

```
cp .env.example .env
node --env-file=.env server.js
```

Open `http://localhost:3000` for the patient page and `/pharmacist` for the desk. The PIN is printed when the server starts, unless you set one.

With no `LLM_API_KEY`, Heli runs in basic mode: word rules for 15 common medicines and 12 common reactions. For your own server the default model is Sarvam 105B, and any API in the OpenAI chat format works.

## Put it online

`worker.js` runs the same app on Cloudflare's free plan, as a public demo:

- Each visitor gets a desk of their own, with three made-up reports in it. Nobody sees another visitor's reports.
- Everything is deleted a day later.
- The model is Gemma 4 on Workers AI, limited to 150 calls a day for the whole demo. After that, basic mode takes over.

```
npx wrangler deploy
```

Or, in the Cloudflare dashboard: **Workers & Pages**, **Create application**, then choose this GitHub repository. No build command and no keys are needed.

## Test it

```
npm test        # 14 tests: the quote check, danger signs, privacy, the whole flow
npm run eval    # 24 made-up statements, 8 in each language
```

Basic mode gets 60 of 70 facts right on those 24 statements, leaves 10 blank and gets none wrong. The rules were adjusted on these same statements, so expect less on new ones. The model has not been scored yet: add a key and run `npm run eval`.

## What it does not do

- It does not diagnose or give advice, beyond the danger warning and "ask before you stop a medicine".
- Speaking uses the browser's own speech service, which sends sound to the browser's maker. Chrome supports it. Typing works everywhere.
- On your own server, reports sit in one JSON file and are not encrypted. A real pharmacy needs a database, proper accounts and a data protection review first.
- The Kannada and Hindi wording needs a check by a native speaker before patients see it.

## Declared sources

No template or starter project was used. The typeface is Anek by Ek Type, under the SIL Open Font License (`public/fonts/OFL.txt`). The report follows sections A to C of the PvPI suspected ADR reporting form, version 1.4. The score is the Naranjo scale (1981).

MIT licence.
