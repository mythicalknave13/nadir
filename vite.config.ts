import { defineConfig, type Plugin } from 'vite'
import { configDefaults } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'

/** Writes dist/sw.js with every built file precached, so the app opens with no internet after the first visit. */
function offlineServiceWorker(): Plugin {
  let outDir = 'dist'
  return {
    name: 'nadir-offline-sw',
    apply: 'build',
    configResolved(c) { outDir = c.build.outDir },
    writeBundle() {
      const files: string[] = []
      const walk = (d: string) => readdirSync(d).forEach(f => { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : files.push('/' + relative(outDir, p).split('\\').join('/')) })
      walk(outDir)
      const precache = ['/', ...files.filter(f => f !== '/sw.js' && f !== '/index.html' && !f.endsWith('.map'))]
      const version = String(precache.length) + '-' + Date.now().toString(36)
      const src = readFileSync('src/sw-template.js', 'utf8').replace('__PRECACHE__', JSON.stringify(precache)).replace('__VERSION__', version)
      writeFileSync(join(outDir, 'sw.js'), src)
    },
  }
}

export default defineConfig({
  plugins: [react(), offlineServiceWorker()],
  build: { sourcemap: true },
  test: { exclude: [...configDefaults.exclude, 'rules-tests/**', 'eval/**'] },
})
