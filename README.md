# Pritesh Pawar's portfolio

Run `npm ci` and `npm run dev` to develop the portfolio locally. Run `npm run lint` and `npm run build` before a deployment.

## Local admin panel

1. Fill in `PORTFOLIO_ADMIN_ID` and `PORTFOLIO_ADMIN_PASSWORD` in the git-ignored `.env.local`. Choose a password or passphrase of at least 15 characters.
2. Run `npm run dev`, open `http://localhost:5173/admin`, and sign in with your ID and password. The session lasts up to eight hours and survives page refreshes. The local server generates a fresh session secret at startup.
3. Use **Projects** to edit cards, add project images, and update the additional project list. Use **Images & CV** for the landing portrait and résumé. Messages submitted through **Let’s talk** appear in **Inbox**.

Local changes and test messages are stored in `.pritesh-portfolio-preview` under the current user's home directory. The local app uses this directory for projects, files, and messages without Vercel credentials.

## Production setup on Vercel

1. Set `PORTFOLIO_ADMIN_ID`, `PORTFOLIO_ADMIN_PASSWORD`, and `PORTFOLIO_ADMIN_SESSION_SECRET` as server-side Vercel Production variables. Generate a distinct 64-character session secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Enter only the ID and password on `/admin`. A deployment configured solely with `PORTFOLIO_ADMIN_KEY` uses the key sign-in form.
2. Create a **Private** Vercel Blob store and connect it to the `portfolio` project. In the connection options, enable the read-write token environment variable and set **Custom Environment Variable Prefix** to `PORTFOLIO_PRIVATE` so Vercel sets `PORTFOLIO_PRIVATE_READ_WRITE_TOKEN`. Connect the Production environment. [Private Blob storage](https://vercel.com/docs/vercel-blob/private-storage)
3. Keep the existing public `portfolio-cv` store connected with its `BLOB_READ_WRITE_TOKEN`. It serves uploaded photos, project images, and CV PDFs. Published project settings and messages are stored in the private store. [Public Blob storage](https://vercel.com/docs/vercel-blob/public-storage)
4. Deploy after configuring these variables. Subsequent admin edits and uploads apply without a redeployment. Images accept PNG, JPEG, and WebP, and CVs accept PDF, with a 4 MiB upload limit per file.

The CV route opens the latest top-level PDF in the public store after a cache window of up to 30 seconds. It uses the existing Google Drive CV when the store is empty or unavailable. You can also upload the CV directly to the top level of the public store through the Vercel dashboard.
