import { homedir } from 'node:os'
import { join } from 'node:path'
import { cwd, env } from 'node:process'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import resume from './api/resume.js'
import portfolio from './api/portfolio.js'

const routes = new Map([['/api/resume', resume], ['/api/portfolio', portfolio]])

export default defineConfig(({ mode }) => {
  const {
    PORTFOLIO_ADMIN_ID: adminId,
    PORTFOLIO_ADMIN_PASSWORD: adminPassword,
    PORTFOLIO_ADMIN_SESSION_SECRET: adminSessionSecret,
  } = loadEnv(mode, cwd(), 'PORTFOLIO_ADMIN_')
  const directory = env.PORTFOLIO_PREVIEW_DIR || join(homedir(), '.pritesh-portfolio-preview')

  function mountPortfolioRoutes({ middlewares }) {
    middlewares.use((request, response, next) => {
      const route = routes.get(new URL(request.url, 'http://localhost').pathname)
      if (!route) return next()
      route(request, response, { adminId, adminPassword, adminSessionSecret, directory }).catch(next)
    })
  }

  return {
    plugins: [
      react(),
      {
        name: 'local-portfolio-routes',
        configureServer: mountPortfolioRoutes,
        configurePreviewServer: mountPortfolioRoutes,
      },
    ],
  }
})
