import { defineConfig } from 'vitest/config'
import pkg from './package.json' with { type: 'json' }

/** 离线运行包内单元与交付测试；单个测试的超时单位为毫秒。 */
export default defineConfig({
  define: { __CONTEXT_VIEW_VERSION__: JSON.stringify(pkg.version) },
  test: {
    coverage: {
      enabled: false,
    },
    include: ['tests/**/*.test.ts'],
    testTimeout: 30_000,
  },
})
