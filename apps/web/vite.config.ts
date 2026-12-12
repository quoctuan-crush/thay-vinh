import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

const notices = [
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
  '@fontsource-variable/plus-jakarta-sans',
]
  .map((name) => name + '\n' + readFileSync('node_modules/' + name + '/LICENSE', 'utf8'))
  .join('\n\n')
export default defineConfig({
  base: './',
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
