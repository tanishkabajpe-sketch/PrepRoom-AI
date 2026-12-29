# PrepRoom AI

A responsive interview practice app for college students and early-career applicants. The frontend uses React, TypeScript, and Vite. One Node.js server serves both the app and its Express API.

## Run locally

Install Node.js 20.19+ (or a newer supported LTS release), then run from this project directory.

```sh
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The development server includes the frontend and API on the same port. Set `PORT` if you need a different port.

Use these commands to serve a production build locally.

```sh
npm run build
npm start
```

## Try the sample journey

- Choose **Start Practice** to set an interview type, domain, role, language, duration, and experience level. Add up to five assignment descriptions or skip task setup. Drop a JPG, PNG, or PDF onto a task or browse for the file. Sarvam Document AI fills the editor when extraction succeeds. Review, edit, and confirm the text. You can also type the assignment yourself or keep the attachment as a preview only.
- Start the warm-up with one free hint coin. Choose a five-question quiz or an illustrated scenario. Pick a prototype demo, coding workshop, or cultural showcase to set the scenario’s event and venue. Each correct quiz answer earns a coin. A scenario earns one coin when you find its best action. Both formats have sample and Sarvam 105B modes, and you can skip to the briefing.
- In the room, read or listen to Maya’s introduction, then choose **Start interview**. The timer tracks elapsed time and stops when you pause. **Hear introduction** and **Hear question** request audio from Sarvam Bulbul. Turn on **Auto-play** to hear each new question automatically. Replay reuses the clip in the browser. If Bulbul fails, you can read the question or use device speech where supported. **Use microphone** requests permission and records in the browser. Stop to send the clip to Sarvam Saaras, or cancel to discard it. Recordings automatically stop and send at 29 seconds. Review and edit the transcript before submitting. You can type at any time when recording is idle.
- Review the sample score, per-question notes, and your original answers. Retrying a question replaces its recorded answer and updates the report. Practice state lives in the current tab and resets on reload.

## Backend API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/warmup` | List general warm-up questions |
| POST | `/api/warmup` | Get the original sample warm-up |
| POST | `/api/documents` | Submit one raw JPG, PNG, or PDF to Document AI |
| GET | `/api/documents/:id` | Poll document status and retrieve the extracted text |
| POST | `/api/quest` | Generate five Sarvam 105B or sample questions |
| POST | `/api/quest/:id/answer` | Check the current answer and return its explanation |
| POST | `/api/warmup/check` | Check a selected option |
| POST | `/api/interview/next-question` | Generate one question from the setup, earlier turns, and time remaining |
| POST | `/api/interview/speech` | Generate WAV audio with Bulbul for English or Hindi |
| POST | `/api/session` | Generate Sarvam questions or request sample mode |
| POST | `/api/follow-up` | Choose a follow-up based on the second answer |
| POST | `/api/report` | Score answers and generate feedback |

The question bank, follow-up rules, and scoring live in `server/practice.mjs`. The avatar is a generated still image. The sample feedback is a practice aid using simple language cues. Sample mode requires no API key.

## Configure Sarvam locally

1. Copy `.env.example` to `.env` in the project root, next to `package.json`.
2. Set `SARVAM_API_KEY=your_key_here` in that file using your real key. The Node server loads this file on startup. An existing backend environment variable takes precedence. Local environment files are ignored by Git.
3. Restart `npm run dev`. In the app, choose your experience level and question language during setup, then select **Generate with Sarvam** on the briefing screen.

You can also send a real request through the local backend. This calls Sarvam and can consume account credits.

```sh
curl --fail-with-body -sS http://localhost:3000/api/session \
  -H 'Content-Type: application/json' \
  -d '{
    "type": "Internship",
    "domain": "Technology",
    "role": "Frontend Developer Intern",
    "organization": "Brightside Labs",
    "experience": "Student or fresher",
    "task": "Design a sign-up form for a campus event.",
    "language": "English",
    "mode": "sarvam"
  }'
```

A successful response has `source: "sarvam"` and two question objects, `opener` and `main`, each with an ID, text, and hint. When a task is supplied, the main question also includes its original text as context. Sample mode uses `mode: "sample"`. That example uses the original two-question API. In the web app, live mode uses Sarvam 105B Conversations one question at a time.

The integration uses the official [Sarvam quickstart](https://docs.sarvam.ai/api/getting-started/quickstart) and [chat completions reference](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2).


## Assignment extraction and scenario generation

Document AI and Sarvam question generation share the server’s `SARVAM_API_KEY`. Uploads up to 10 MB are sent to the Document AI Parse endpoint. The app polls for readable text, flags partial results, and lets students edit and confirm the text. Manual entry and sample interviews and scenarios work without an API key.

Only confirmed descriptions go to the scenario and interview endpoints. Document AI sees the uploaded file itself. Pending document and scenario IDs live in server memory. Users can retry extraction or start a new scenario if the server restarts during practice.

See the [Document AI quickstart](https://docs.sarvam.ai/doc-ai/getting-started/quickstart-api) and [Parse response format](https://docs.sarvam.ai/doc-ai/parse/response-format).


Interview audio uses the same server-side `SARVAM_API_KEY` as question generation. The app sends Maya’s introduction or current question to Bulbul only when a student plays it or enables auto-play. See the [Bulbul text-to-speech API reference](https://docs.sarvam.ai/api-reference/text-to-speech/convert).


## Microphone and Sarvam scenario troubleshooting

If the embedded preview blocks the microphone, open the app in its own Chrome or Edge tab. Allow microphone access in the site's browser settings. On Windows, also check **Settings → Privacy & security → Microphone** and allow the browser to access your microphone. You can type answers whenever browser speech recognition is unavailable.

PrepRoom Quest shows a sample option when the server has no Sarvam key. Set `SARVAM_API_KEY` in the server environment or your local ignored `.env`, then restart the server to enable generation. Keep the key out of the frontend, GitHub, and chat.


Saaras uses the backend’s `SARVAM_API_KEY` and transcribes in the selected English or Hindi. PrepRoom AI holds audio in memory only as needed to record, send, and transcribe it. It does not write recordings to disk or save them with feedback. Audio sent to Sarvam is subject to its data handling policies. [Sarvam speech-to-text API](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe)


## Demo profiles and dashboard

Open **Login** from the landing page to create or reopen a demo profile using an example email. **Continue as Guest** starts practice immediately. Demo profiles use browser storage and have no passwords or server accounts. The dashboard keeps scores and feedback from up to 30 scored interviews per profile in this browser. A retry updates the saved interview. The dashboard does not save microphone audio or answer transcripts.


## Adaptive interviews

Choose **Generate with Sarvam** at the briefing. Live mode sends the setup, confirmed assignment, and submitted questions and answers to Sarvam 105B Conversations for each new turn. The timer excludes pauses. A live interview can run for up to ten questions and closes after you submit your current answer if time has expired. You can end earlier to review the answers already submitted. Pausing during question generation cancels the request and keeps the current answer draft.

Live feedback uses Sarvam 105B to review submitted transcripts. If live analysis fails, the report labels the local scoring fallback. The active interview and full transcripts stay in the current browser session for the report. The demo dashboard stores scores and feedback without the answer transcripts.


## Hints and scoring

In live interviews, **Use Hint** requests one short hint from Sarvam 105B for the current question. A credit is deducted after delivery. Previously revealed hints are free to show again, including in a retry. Hint use is recorded separately and is excluded from scoring. Skipped questions are listed without a score. The live report distinguishes missing information from factual errors and uses the question and transcript, without sending microphone recordings or voice metadata to the analysis model.


## Prism practice ratings and Mayura reading languages

In a live Sarvam interview, Prism evaluates relevance, clarity, completeness, and whether the transcript includes a relevant example. The report displays its rubric probabilities and uses the three graded dimensions for the practice score when all submitted answers receive Prism ratings. The example probability is shown separately. Sarvam 105B writes supportive explanations and suggestions from the transcripts. Neither service receives audio, accent metadata, or hint usage for scoring. Partial or unavailable Prism results leave the original report score in place.

The **Reading language** selector supports English, Hindi, Kannada, Tamil, Bengali, Gujarati, Malayalam, Marathi, Odia, Punjabi, and Telugu. Select a language and click **Translate** to send the displayed questions, hints, scenario explanations, or report text to Mayura. Use **Show original** to switch back. The interview audio language and original answer transcripts stay the same. Indian language pairs use English as an intermediate step because Mayura supports English to Indian language pairs.

Both services use the backend `SARVAM_API_KEY`. See the [Prism Decisions API](https://docs.sarvam.ai/api-reference/decisions/systemone) and [Mayura documentation](https://docs.sarvam.ai/api/api-guides-tutorials/models/mayura).
