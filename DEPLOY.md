# Deployment Guide

## Vercel (Recommended)

1.  Push your code to GitHub/GitLab/Bitbucket.
2.  Import the project in Vercel.
3.  Vercel will automatically detect Next.js.
4.  Click **Deploy**.
5.  The Serverless API routes will work automatically.

## Netlify

1.  Push code to git.
2.  Import in Netlify.
3.  Build command: `npm run build`.
4.  Publish directory: `.next`.
5.  You may need the `@netlify/plugin-nextjs` for API routes to work.

## GitHub Pages (Static Only)

GitHub Pages only hosts static files. The API routes **will not work**.
You must use an external backend (Node.js or Python) hosted elsewhere (e.g. Heroku, Railway, AWS).

1.  Update `next.config.ts` to use `output: 'export'`.
2.  Run `npm run build`.
3.  Deploy the `out` folder.
4.  Configure the frontend to point to your external backend URL.

## Docker / Self-Hosted

1.  Build the container:
    ```bash
    docker build -t speed-test .
    ```
2.  Run:
    ```bash
    docker run -p 3000:3000 speed-test
    ```
