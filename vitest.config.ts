import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { include: ['src/**/*.test.ts', 'rules/**/*.test.ts'], fileParallelism: false } });
