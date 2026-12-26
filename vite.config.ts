import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

interface MetaVersion {
  setNumber: number;
  setName: string;
  patchVersion: string;
  updatedAt: string;
}

function readMetaVersion(): MetaVersion {
  const filePath = resolve(__dirname, 'src/data/meta_version.json');
  return JSON.parse(readFileSync(filePath, 'utf-8')) as MetaVersion;
}

function pwaMetaVersionPlugin(): Plugin {
  return {
    name: 'pwa-meta-version-sync',
    generateBundle() {
      const meta = readMetaVersion();
      const versionKey = `${meta.setNumber}-${meta.patchVersion}`;

      // Emit unhashed meta_version.json for no-cache freshness checks
      this.emitFile({
        type: 'asset',
        fileName: 'meta_version.json',
        source: JSON.stringify(meta, null, 2) + '\n',
      });

      // Stamp version into sw.js so browsers automatically detect Set/Patch changes
      const swTemplatePath = resolve(__dirname, 'public/sw.js');
      const swSource = readFileSync(swTemplatePath, 'utf-8').replace(
        /__META_VERSION__/g,
        versionKey,
      );
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: swSource,
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), pwaMetaVersionPlugin()],
  build: {
    target: 'es2022',
    cssMinify: true,
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
        },
      },
    },
  },
});
