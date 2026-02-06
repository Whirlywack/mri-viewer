import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'
import fs from 'fs'

/**
 * Vite plugin to wrap Cornerstone3D codec WASM modules (Emscripten CJS/UMD)
 * with proper ESM default exports for dev server compatibility.
 *
 * The codec files use `module.exports = factory` (CJS) but the dicom-image-loader
 * (excluded from optimizeDeps) imports them with `import factory from '...'` (ESM).
 * Vite's dev server can't auto-convert because the codecs are served as raw files.
 * This plugin intercepts the load and wraps them with an ESM default export.
 */
function cornerstoneCodecPlugin(): Plugin {
  return {
    name: 'cornerstone-codec-esm-wrapper',
    enforce: 'pre',
    load(id) {
      // Strip Vite query params (e.g. ?v=hash)
      const cleanId = id.split('?')[0]

      if (
        cleanId.includes('@cornerstonejs/codec-') &&
        cleanId.endsWith('.js') &&
        cleanId.includes('/dist/')
      ) {
        const code = fs.readFileSync(cleanId, 'utf-8')
        return {
          code: `
var module = { exports: {} };
var exports = module.exports;
var define = undefined;
${code}
export default module.exports;
`,
          map: null,
        }
      }
      return null
    },
  }
}

export default defineConfig({
  plugins: [cornerstoneCodecPlugin(), react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  worker: {
    format: 'es',
  },
  server: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
  optimizeDeps: {
    exclude: [
      '@cornerstonejs/dicom-image-loader',
      '@cornerstonejs/codec-libjpeg-turbo-8bit',
      '@cornerstonejs/codec-openjpeg',
      '@cornerstonejs/codec-charls',
      '@cornerstonejs/codec-openjph',
    ],
    include: [
      '@cornerstonejs/core',
      '@cornerstonejs/tools',
      'dicom-parser',
    ],
  },
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks: {
          cornerstone: [
            '@cornerstonejs/core',
            '@cornerstonejs/tools',
            '@cornerstonejs/dicom-image-loader',
          ],
        },
      },
    },
  },
})
