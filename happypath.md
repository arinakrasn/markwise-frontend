# Markwise — Happy Path

## 1. Access / Launch

- Open the [live demo](https://mark-scheme-tutor-6n4k.toastypapaya17.chatgpt.site/). It runs in the browser without sign-in or setup.
- For a local walkthrough, run `npm run dev` with Node.js 22+ and open http://127.0.0.1:5173. For a LAN demo, run `npm run dev -- --host 0.0.0.0` and share `http://<local-ip>:5173` with devices on the same network.

## 2. Working Click Sequence

1. Open **Question bank** and select **Practise question** on the Biology question about the small intestine.
2. Click **Try a sample answer**, then **Check answer**. The sample earns **2/6**. Review the earned and missed marking points and select a highlighted phrase for an improvement tip.
3. Click **Reveal model answer**, copy the model answer, then click **Rewrite answer**. Replace the sample with the model text and click **Re-check answer**. The score rises to **6/6**.
4. Open **My progress** to see both attempts, the topic score, and the counts of common errors.

## 3. Tech Stack

- **HTML and CSS** define the page structure, responsive layout, and feedback colours.
- **JavaScript** handles navigation, question filtering, rule-based scoring, highlights, and progress statistics.
- **Browser localStorage** saves drafts and attempts on the current device.
- **Node.js** serves the frontend for local development and copies the static build into `dist/`. The demo runs entirely in the browser.
