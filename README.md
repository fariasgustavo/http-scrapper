# Httpscrapper Record

A browser recording tool that captures HTTP requests and saves HTML/JS/JSON responses for analysis and replay.

## Features

- Records all network requests during a browser session
- Saves HTML, JavaScript, and JSON responses to disk
- Exports structured JSONL log of all requests
- Generates index mapping URLs to saved files
- Domain filtering (include/exclude)
- Automatic redaction of sensitive headers
- Cache disabling for accurate capture

## Installation

```bash
npm install
npm run build
```

## Usage

### Basic Recording

```bash
npm start record --url https://example.com
```

### With Domain Filters

```bash
npm start record --url https://app.example.com \
  --include-domain app.example.com,api.example.com \
  --exclude-domain google-analytics.com
```

### Headless Mode

```bash
npm start record --url https://example.com --headless
```

### Custom Output Directory

```bash
npm start record --url https://example.com --output-dir ./my-capture
```

### Additional Redaction

```bash
npm start record --url https://example.com \
  --redact-header x-api-key \
  --redact-header x-auth-token
```

## Output Format

The tool creates the following structure:

```
capture/
├── requests.jsonl          # One JSON object per line, all requests
├── index.json              # Summary + URL → filename mapping
└── responses/
    ├── html/               # Saved HTML files
    ├── js/                 # Saved JavaScript files
    └── json/               # Saved JSON files
```

### requests.jsonl

Each line contains a complete request/response event:

```json
{
  "timestamp": 1704067200000,
  "requestId": "https://example.com/api/data",
  "method": "GET",
  "url": "https://example.com/api/data",
  "resourceType": "xhr",
  "headers": {
    "accept": "application/json",
    "authorization": "[REDACTED]"
  },
  "postData": null,
  "response": {
    "status": 200,
    "statusText": "OK",
    "headers": {
      "content-type": "application/javascript"
    },
    "contentType": "application/javascript",
    "bodySaved": true,
    "filename": "js/0005_api.example.com_data.js",
    "bodySize": 15234
  },
  "redirectChain": [],
  "failure": null
}
```

### index.json

Summary and mapping:

```json
{
  "metadata": {
    "recordedAt": "2024-01-01T12:00:00.000Z",
    "targetUrl": "https://example.com",
    "duration": 45000,
    "totalRequests": 127,
    "savedResponses": {
      "html": 3,
      "js": 15,
      "json": 24
    }
  },
  "responses": {
    "https://example.com/": {
      "filename": "html/0001_example.com_index.html",
      "status": 200,
      "contentType": "text/html",
      "size": 45678,
      "requestId": "https://example.com/",
      "timestamp": 1704067200000
    }
  },
  "filters": {
    "includedDomains": [],
    "excludedDomains": []
  }
}
```

## Options

- `--url <url>`: Target URL to navigate to (required)
- `--include-domain <domains>`: Comma-separated list of domains to include
- `--exclude-domain <domains>`: Comma-separated list of domains to exclude
- `--redact-header <name>`: Additional header names to redact (repeatable)
- `--no-redact`: Disable all redaction (unsafe)
- `--output-dir <path>`: Output directory (default: `./capture`)
- `--headless`: Run browser in headless mode
- `--no-cache-disable`: Skip cache disabling
- `--timeout <ms>`: Maximum recording duration in milliseconds (default: 300000)
- `--wait-for-idle`: Wait for network idle before stopping

## Development

### Running Tests

```bash
npm test
```

### Building

```bash
npm run build
```

## License

MIT
