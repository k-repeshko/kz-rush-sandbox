# Temporary Playwright setup

Read this when the project does not already resolve `@playwright/test`. These steps keep throwaway dependencies, configuration, and tests outside the repository.

## Requirements

- Node.js and npm, network access for the temporary install, and Google Chrome. If Chrome is unavailable, install Playwright's Chromium and drop `channel` from the config.
- If the install fails, report that as a verification blocker. Do not change the app's `package.json`, lockfile, or source to work around it.
- Do not change `package.json`, `package-lock.json`, or add test files to the repository unless the user asked for that.

## Install outside the repository

Choose a fresh directory and keep its path for the run and cleanup:

```sh
test_dir="$(mktemp -d)"
npm install --prefix "$test_dir" --no-save --cache "$test_dir/.npm-cache" @playwright/test
```

Run tests from that directory so its `node_modules` resolves the imports:

```sh
(cd "$test_dir" && ./node_modules/.bin/playwright test)
```

## Throwaway config

Write a `playwright.config.ts` and spec in that directory. Adjust only the port and paths to match the dedicated dev server from `SKILL.md`:

```ts
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  timeout: 30_000,
  reporter: 'line',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    channel: 'chrome',
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
});
```

Keep failure screenshots and traces until you have reported their paths, then remove the temporary directory.
