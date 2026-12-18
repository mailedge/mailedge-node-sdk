import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/index.ts', 'src/webhook.ts'],
  format: ['esm', 'cjs'],
  dts: false, // declarations come from tsc (TS 7 has no compiler API for rollup-plugin-dts)
  clean: true,
  splitting: false,
  sourcemap: true,
  target: 'es2022',
  outDir: 'dist',
})
