# AI Response Evaluator

A clean static web app for evaluating AI-generated answers. Paste a prompt, paste an AI response, add expected facts, score quality categories, detect weak answer signals, and export an evaluation report.

This project is plain HTML, CSS, and JavaScript. It does not use React, Vite, npm, a backend, a database, or external APIs.

## Features

- Evaluate AI answers for accuracy, completeness, evidence, clarity, and safety
- Slider-based scores from 0 to 10
- Automatic average score and final grade
- Word count, character count, and citation-pattern detection
- Warning flags for empty answers, short answers, missing citations, missing evidence, overconfident language, and possible low completeness
- Report card with score breakdown, warnings, recommendation, timestamp, and summary
- Export report as JSON
- Export report as CSV
- Copy report to clipboard
- Clear all inputs and saved state
- Auto-save and restore work with localStorage
- Runs offline as a static app

## Tech Stack

- HTML
- CSS
- Vanilla JavaScript
- GitHub Pages

## Folder Structure

```text
ai-response-evaluator/
├── index.html
├── styles.css
├── app.js
├── README.md
├── LICENSE
└── .gitignore
```

## Local Run

Run the app with Python's built-in static server:

```bash
cd ai-response-evaluator
python -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

or:

```text
http://127.0.0.1:8000
```

You can also open `index.html` directly in your browser. No install step is required.

## Push to separate deployment branch:

```bash
git checkout -b ai-response-evaluator-site
git add .
git commit -m "Deploy AI response evaluator site"
git push -u origin ai-response-evaluator-site
```

If the branch already exists, use:

```bash
git checkout ai-response-evaluator-site
git add .
git commit -m "Update AI response evaluator site"
git push
```

## GitHub Pages deployment:

1. Open the GitHub repository.
2. Go to Settings.
3. Go to Pages.
4. Under Build and deployment, set Source to Deploy from a branch.
5. Select branch: ai-response-evaluator-site.
6. Select folder: / root.
7. Click Save.
8. Wait for GitHub Pages to publish the site.
9. Open the published URL shown in the Pages settings.

The final URL will usually look like:

```text
https://YOUR_USERNAME.github.io/REPOSITORY_NAME/
```

## Important GitHub Pages Rules

- GitHub Pages can publish from a specific branch and root folder.
- The deployed branch root must contain `index.html`.
- This project is static, so it does not need a backend.
- Do not commit secrets, API keys, or private data because GitHub Pages sites are public.
- This project uses branch deployment, not GitHub Actions deployment.

## Screenshot

Add a screenshot here after deployment:

```text
![AI Response Evaluator screenshot](screenshot.png)
```

## Future Improvements

- Import evaluation templates for different domains
- Add weighted scoring categories
- Add markdown preview for AI answers
- Add printable PDF report support
- Add side-by-side response comparison
- Add custom warning phrase configuration

## Author

Your Name

## License

This project is licensed under the MIT License.
