import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

/** The browser itself makes sure the page talks to nobody but Red Eléctrica. */
const POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  'img-src data:',
  'connect-src https://apidatos.ree.es',
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'content-security-policy',
      apply: 'build',
      transformIndexHtml: () => [
        { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: POLICY }, injectTo: 'head-prepend' },
      ],
    },
  ],
  test: { environment: 'jsdom', include: ['src/**/*.test.{ts,tsx}'] },
});
