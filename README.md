# Markwise frontend

Markwise is a practice workspace for extended exam answers. This repository contains the standalone static frontend. The backend can live in its own repository and deploy independently.

## Run locally

Requires Node.js 22 or later. The frontend has no npm dependencies.

```sh
npm run dev
```

Open http://127.0.0.1:5173. Use `npm run check` to check the JavaScript and `npm run build` to create the static site in `dist/`. Serve that directory from any static host. The app uses hash routes, so the host needs no route rewrites. The relative asset paths also support hosting under a repository path.

## Try the demo

Choose **Try a sample answer**, then **Check answer**. The default sample earns 2 of 6 marks and demonstrates credited phrases, vague wording, and a factual error. Select or hover over the highlights for tips. Revise your answer, check it again, or reveal the model answer. **My progress** records your attempts, scores by topic, and common errors.

The bundled questions and rubrics are original practice examples. The demo checks for phrases and simple patterns, so it can miss valid wording or misread context. Drafts and attempts are stored on the current browser and origin.

## Presentation and IDE walkthrough

Follow the [happy path](happypath.md) for the live demo. In your IDE, open `README.md`, `happypath.md`, and `src/js/questions.js`. Show the small-intestine question and its marking points, then point to `src/js/demo-grader.js` for scoring and `src/js/app.js` for the practice flow.

For a small manual edit, change the first question's `guidance` to `Explain how each feature helps absorption.` Save and refresh the locally running practice room to see the new hint under **Your answer**. Restore the original text after the walkthrough.

## Connect a separate backend

Set `apiBaseUrl` in `src/js/config.js` to the backend's base URL, such as `https://api.example.com/v1`, then rebuild. Keep it blank for the local demo. The base URL is public configuration. If the backend runs on another origin, allow the frontend origin with CORS and enable `GET`, `POST`, and the `Content-Type` header. Progress and drafts stay in the browser in either mode.

| Request | JSON response |
| --- | --- |
| `GET /questions` | `{ "questions": Question[] }` |
| `POST /grade` with `{ "questionId": "...", "answer": "..." }` | `{ "score": 2, "maxMarks": 6, "points": Point[], "annotations": Annotation[] }` |
| `GET /questions/{questionId}/model-answer` | `{ "answer": "Full model answer" }` |

- A `Question` includes `id`, `subject`, `topic`, `command`, `prompt`, and `guidance` strings, numeric `marks` and `minutes`, and an optional `tip` string.
- A `Point` contains a `label` string, an `earned` boolean, and a `tip` string. Use one item per marking point.
- An `Annotation` contains `type` (`credited`, `vague`, or `error`), `start` and `end` offsets, and a `tip` string. Offsets are zero-based JavaScript UTF-16 indices into the exact submitted string. `start` is inclusive and `end` is exclusive. Return non-overlapping ranges.

The API adapter is in `src/js/api.js`. The question list contains prompts and writing guidance. Keep official marking criteria and model answers on the backend and deliver them through the grading and model-answer endpoints.

## Push to GitHub

Create an empty frontend repository, then run these commands from the extracted source folder. Replace the example remote with your repository's URL.

```sh
git init -b main
git add .
git commit -m "Build Markwise frontend"
git remote add origin https://github.com/YOUR-NAME/markwise-frontend.git
git push -u origin main
```

Inter is bundled under the [SIL Open Font License](src/assets/inter-OFL.txt).
