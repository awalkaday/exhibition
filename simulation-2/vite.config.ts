// simulation-2/vite.config.ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ isSsrBuild }) => ({
  // Relative, so the same build runs at exhibition.awalkaday.art/simulation-2/
  // and in any folder of another server. See src/lib/base.ts for the pages one folder down.
  base: './',
  build: {
    // Outside simulation-2/ on purpose: the deploy workflow deletes the source
    // folder and replaces it with this output (see deploy.yml) — an outDir
    // nested inside the folder it's about to delete would delete itself.
    outDir: '../simulation-2-build',
    emptyOutDir: true,
    // The second, --ssr build only makes the function that writes the pages.
    copyPublicDir: !isSsrBuild,
  },
  plugins: [react()],
}))
