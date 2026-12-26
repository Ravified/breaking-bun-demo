import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://breakingbun.com.au',
  output: 'static',
  trailingSlash: 'never',
  build: {
    format: 'file',
  },
  vite: {
    build: {
      cssMinify: true,
    },
  },
});
