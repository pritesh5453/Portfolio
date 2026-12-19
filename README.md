# Pritesh Pawar's portfolio

Run `npm ci` and `npm run dev` to develop the portfolio locally. Run `npm run lint` and `npm run build` before a deployment.

## Updating the CV on Vercel

1. Open the `portfolio` project in [Vercel](https://vercel.com/dashboard) and select **Storage → portfolio-cv**.
2. Use **Upload** in the file browser. Add the new PDF directly to the store with a versioned name such as `Pritesh-Pawar-CV-2026-12.pdf`.
3. Open **View CV** or **Download PDF** on the portfolio to check the update. The latest uploaded PDF at the top level of the store takes precedence, and the link can take up to 30 seconds to refresh. CV updates work without a new deployment.

The store is public, so upload only PDFs intended for visitors. The portfolio uses the existing Google Drive CV when the store is empty, unavailable, or disconnected.

The project uses the public Blob store's server-side `BLOB_READ_WRITE_TOKEN` in Production and Preview. Vercel adds it when the store is connected. The upload stays in the Vercel dashboard, where store access is managed through Vercel roles. [Vercel Blob documentation](https://vercel.com/docs/vercel-blob/public-storage)
