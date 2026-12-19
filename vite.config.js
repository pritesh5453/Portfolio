import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import resume from './api/resume.js'

function mountResumeRoute({ middlewares }) {
  middlewares.use('/api/resume', (request, response, next) => {
    if (!['', '/'].includes(new URL(request.url, 'http://localhost').pathname)) return next()
    resume(request, response).catch(next)
  })
}

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'local-resume-route',
      configureServer: mountResumeRoute,
      configurePreviewServer: mountResumeRoute,
    },
  ],
})
