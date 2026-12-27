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

- Choose **Start practicing** to set up a job, internship, or college club interview. You can enter your own prompt, upload a `.txt` or `.md` task, or continue without a task. The task becomes the second interview question when provided.
- Answer three warm-up questions. Each correct answer earns one hint credit. **Try a demo** on the landing page goes straight to a prefilled briefing and includes one credit.
- In the room, **Hear question** uses browser speech synthesis. **Use microphone** turns speech into an editable draft using browser speech recognition, when supported and granted microphone permission. Try Chrome or Edge over HTTPS or localhost, or type answers in any supported browser. Speech processing may depend on the browser’s own service. PrepRoom AI sends text answers to the sample API and has no audio storage.
- Review the sample score, per-question notes, and your original answers. Retrying a question replaces its recorded answer and updates the report. Practice state lives in the current tab and resets on reload.

## Backend API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/warmup` | List warm-up questions |
| POST | `/api/warmup/check` | Check a selected option |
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

A successful response has `source: "sarvam"` and two question objects, `opener` and `main`, each with an ID, text, and hint. When a task is supplied, the main question also includes its original text as context. Sample mode uses `mode: "sample"`. The adaptive follow-up and feedback use local rules. The backend sends the setup and task text to Sarvam for question generation.

The integration uses the official [Sarvam quickstart](https://docs.sarvam.ai/api/getting-started/quickstart) and [chat completions reference](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2).
