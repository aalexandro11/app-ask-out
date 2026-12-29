# Ask Her Out 💗

A small React + Vite website with a playful Yes/No question and a word-built 3D rose reveal.

## Project structure

```text
app-ask-out/
├── .github/
│   └── workflows/
│       └── deploy.yml       # Builds and deploys to GitHub Pages
├── public/
│   └── rose-heart.svg       # Favicon
├── src/
│   ├── components/
│   │   ├── FloatingHearts.jsx
│   │   ├── QuestionCard.jsx
│   │   └── RoseCanvas.jsx
│   ├── rose/
│   │   └── roseGeometry.js  # Word-petal, leaf, sepal and stem geometry
│   ├── App.jsx
│   ├── main.jsx
│   └── styles.css
├── index.html
├── package.json
└── vite.config.js
```

## Run locally

Requirements: Node.js 22.12 or newer and npm.

```bash
npm install
npm run dev
```

Vite prints a local address (usually `http://localhost:5173/`). Open it in your browser.

To test the production build locally:

```bash
npm run build
npm run preview
```

## Publish to GitHub Pages

This project is configured for the existing repository name `app-ask-out` and the URL pattern `https://YOUR-USERNAME.github.io/app-ask-out/`.

1. Upload the contents of this project to the root of your `app-ask-out` GitHub repository. Include the hidden `.github` folder. Do not upload `node_modules` or `dist`.
2. In GitHub, open **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Commit and push to the `main` branch. The workflow in `.github/workflows/deploy.yml` installs dependencies, builds the site, and deploys the `dist` folder automatically.
5. Follow the run under the repository's **Actions** tab. Once it succeeds, the Pages URL is available under **Settings → Pages**.

The first deployment may take a little time to complete. Further pushes to `main` trigger deployments automatically.

### If the repository has a different name

Edit `vite.config.js` and change `base` to match the repository path, including the leading and trailing slashes. For example, a repository named `my-invitation` needs:

```js
base: '/my-invitation/',
```

For a `YOUR-USERNAME.github.io` repository or a custom domain, use `base: '/'`.

## Personalize it

- Change the question, subtitle, Yes/No labels, and hint in `src/components/QuestionCard.jsx`.
- Change the success heading and message in `src/App.jsx`.
- Change the words used on petals in `src/rose/roseGeometry.js`, in the `WORDS` array.
- Change the green words in the same file, in `GREEN_WORDS`.
- Tune rose shape and density in `src/rose/roseGeometry.js`. The outer, middle, and inner petal layers are configured in `addPetalLayer(...)` calls.
- Adjust colors and responsive layout in `src/styles.css`.

The rose is drawn on a canvas and uses repeated words as its petals, stem, leaves, and sepals. Incoming words originate across the viewport and shrink as they settle into the centered rose composition.
