import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

const notices = [
  'react',
  'zod',
  '@tanstack/react-query',
  '@tanstack/query-core',
  'react-hook-form',
  'react-dom',
  'scheduler',
  'lucide-react',
  '@fontsource-variable/plus-jakarta-sans',
]
  .map((name) => name + '\n' + readFileSync('node_modules/' + name + '/LICENSE', 'utf8'))
  .join('\n\n')
export default defineConfig({
  base: './',
  server: { proxy: { '/api': 'http://127.0.0.1:3000' } },
  preview: { proxy: { '/api': 'http://127.0.0.1:3000' } },
  plugins: [
    react(),
    viteSingleFile(),
    {
      name: 'license-notices',
      transformIndexHtml: {
        order: 'post',
        handler: (html) =>
          html.replace('</body>', '<!--\n' + notices.replaceAll('--', '- -') + '\n-->\n</body>'),
      },
    },
  ],
  build: { target: 'es2020', sourcemap: false, cssCodeSplit: false, assetsInlineLimit: 1500000 },
})
