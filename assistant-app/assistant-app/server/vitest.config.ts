import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // قاعدة في الذاكرة وحد مجاني صغير لاختبار الحدود، وبلا مفتاح RevenueCat
    env: { DB_PATH: ':memory:', FREE_DAILY_LIMIT: '2', RC_SECRET_KEY: '' },
  },
});
