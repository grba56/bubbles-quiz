# BUBBLES pilot quiz: setup

Two files: `index.html` (the quiz) and `apps-script.gs` (saves answers to a Google Sheet). About 15 minutes.

## 1. Make the Sheet that receives answers
1. Create a new Google Sheet, e.g. "BUBBLES pilot responses".
2. Extensions > Apps Script. Delete what's there, paste all of `apps-script.gs`, save.
3. In the function menu at the top pick `setup`, click Run, and allow access. This creates the **Responses** and **Key** tabs.
4. Deploy > New deployment > type **Web app**. Execute as: **Me**. Who has access: **Anyone**. Deploy and copy the web app URL.
5. Open that URL in a browser: it should say "BUBBLES endpoint is running."

## 2. Connect the quiz
Open `index.html`, find `const ENDPOINT = '';` near the top of the script and paste the URL between the quotes. The yellow "Demo mode" strip disappears once it is set.

## 3. Put it online (pick one)
- **Netlify Drop (fastest):** go to app.netlify.com/drop, sign in, drag in a folder holding `index.html`. You get a public link at once and can rename it in site settings.
- **GitHub Pages:** add `index.html` to a repo, then Settings > Pages > deploy from the main branch. Free for public repos.

## 4. Share it with a source tag
Add `?src=` to the link for each audience, so you can compare groups in the Sheet:
`https://your-link/?src=debate`, `?src=friends`, `?src=reddit`

## What you see in the Sheet
One row per person, updated as they answer. `status` = started or completed, so starts vs completions is your completion rate. Each question column holds that answer's score toward the +1 pole (-1, -0.33, 0.33, 1); the Key tab explains every column.

If you change the quiz questions later, change `VERSION` in `index.html` so old and new answers stay apart.
