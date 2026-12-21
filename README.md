# Pritesh Pawar's portfolio

Run `npm ci` and `npm run dev` to develop the portfolio locally. Run `npm run lint` and `npm run build` before a deployment.

## Local admin panel

1. Add a 64-character hex value for `PORTFOLIO_ADMIN_KEY` in `.env.local`. To generate a value, run `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
2. Run `npm run dev`, open `http://localhost:5173/admin`, and sign in with the value. Refreshing or closing the tab clears the signed-in state.
3. Use **Projects** to edit cards, add project images, and update the additional project list. Use **Images & CV** for the landing portrait and résumé. Messages submitted through **Let’s talk** appear in **Inbox**.

Local changes and test messages are stored in `.pritesh-portfolio-preview` under the current user's home directory. The local app uses this directory for projects, files, and messages without Vercel credentials.

## Production setup on Vercel

1. Set `PORTFOLIO_ADMIN_KEY` as a server environment variable for Production. Use a distinct 64-character hex value and store it securely. The admin key goes in the password field on `/admin`.
2. Create a **Private** Vercel Blob store and connect it to the `portfolio` project. In the connection options, enable the read-write token environment variable and set **Custom Environment Variable Prefix** to `PORTFOLIO_PRIVATE` so Vercel sets `PORTFOLIO_PRIVATE_READ_WRITE_TOKEN`. Connect the Production environment. [Private Blob storage](https://vercel.com/docs/vercel-blob/private-storage)
3. Keep the existing public `portfolio-cv` store connected with its `BLOB_READ_WRITE_TOKEN`. It serves uploaded photos, project images, and CV PDFs. Published project settings and messages are stored in the private store. [Public Blob storage](https://vercel.com/docs/vercel-blob/public-storage)
4. Deploy after configuring these variables. Subsequent admin edits and uploads apply without a redeployment. Images accept PNG, JPEG, and WebP, and CVs accept PDF, with a 4 MiB upload limit per file.

The CV route opens the latest top-level PDF in the public store after a cache window of up to 30 seconds. It uses the existing Google Drive CV when the store is empty or unavailable. You can also upload the CV directly to the top level of the public store through the Vercel dashboard.
