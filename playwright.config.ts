import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: ['steps/**/*.spec.ts', 'cases/**/*.spec.ts'],
  outputDir: './test-result/artifacts',
  timeout: 60 * 1000,
  expect: {
    timeout: 10 * 1000
  },
  fullyParallel: false,
  forbidOnly: false,
  retries: 0,
  workers: 1, 
  
  reporter: [
    ['html', { outputFolder: './test-result/report' }],
    ['./auto-video-reporter.js']
  ],
  
  use: {
    actionTimeout: 0,
    screenshot: 'only-on-failure', 
    trace: 'on-first-retry',
    launchOptions: {
      slowMo: 1000, 
    },
    video: {
      mode: 'on',
      size: { width: 1920, height: 1080 },
    },
    viewport: { width: 1920, height: 1080 }
    
  },

  projects: [
    {
      name: 'chromium',
      use: { 
        ...devices['Desktop Chrome'],
        viewport: { width: 1920, height: 1080 }
      },
    },
  ],
});