# Testing Guide

## Running Tests

To run the test suite:

```bash
npm install  # Install dependencies first
npm test     # Run all tests
```

## Test Structure

### Unit Tests

Unit tests are located in `tests/` and cover:

- **Network Filter** (`tests/network/filter.test.ts`): Domain filtering logic
- **Redactor** (`tests/network/redactor.test.ts`): Header and postData redaction
- **Filename Generation** (`tests/utils/filename-gen.test.ts`): URL to filename conversion
- **Content Type Detection** (`tests/utils/content-type.test.ts`): HTML/JS detection

### Integration Tests

Integration tests (`tests/integration/recorder.test.ts`) test the full recording flow:

- Simple page load and file saving
- Domain filtering (include/exclude)
- Header redaction

## Test Server

Integration tests use a simple HTTP test server that runs on port 3000. The server is automatically started before tests and stopped after.

If port 3000 is already in use, the tests will attempt to use the existing server.

## Prerequisites

- Node.js 18+
- Playwright browsers installed (`npx playwright install`)

## Known Issues

If tests fail with module resolution errors:

1. Ensure all dependencies are installed: `npm install`
2. Ensure Playwright browsers are installed: `npx playwright install chromium`
3. Check that TypeScript compilation works: `npm run build`

