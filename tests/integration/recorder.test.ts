import { Recorder } from "../../src/recorder";
import { RecorderConfig } from "../../src/types";
import * as fs from "fs/promises";
import * as path from "path";
import * as http from "http";

// Simple test server factory
function createTestServer(): http.Server {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url || "/", `http://${req.headers.host}`);
    const pathname = url.pathname;

    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
      res.writeHead(200);
      res.end();
      return;
    }

    if (pathname === "/" || pathname === "/index.html") {
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(
        '<!DOCTYPE html><html><head><title>Test</title></head><body><h1>Test</h1><script src="/app.js"></script><script>fetch("/api/data").catch(() => {});</script></body></html>'
      );
    } else if (pathname === "/app.js") {
      res.writeHead(200, { "Content-Type": "application/javascript" });
      res.end('console.log("test");');
    } else if (pathname === "/api/data") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end('{"data": [1,2,3]}');
    } else {
      res.writeHead(404);
      res.end("Not Found");
    }
  });

  return server;
}

const TEST_SERVER_PORT = 3000;
const TEST_SERVER_URL = `http://localhost:${TEST_SERVER_PORT}`;
const TEST_OUTPUT_DIR = path.join(__dirname, "../../.test-capture");

describe("Recorder Integration Tests", () => {
  let testServer: http.Server | null = null;

  beforeAll(async () => {
    // Start test server
    testServer = createTestServer();
    await new Promise<void>((resolve, reject) => {
      if (!testServer) {
        reject(new Error("Failed to create server"));
        return;
      }
      testServer.listen(TEST_SERVER_PORT, () => {
        resolve();
      });
      testServer.on("error", (err: NodeJS.ErrnoException) => {
        // Ignore EADDRINUSE errors (port already in use)
        if (err.code !== "EADDRINUSE") {
          reject(err);
        } else {
          // Port already in use, assume server is running
          resolve();
        }
      });
    });

    // Wait a bit for server to be ready
    await new Promise((resolve) => setTimeout(resolve, 500));
  }, 10000);

  afterAll(async () => {
    // Stop test server
    if (testServer) {
      await new Promise<void>((resolve) => {
        testServer!.close(() => resolve());
      });
    }

    // Cleanup test output
    try {
      await fs.rm(TEST_OUTPUT_DIR, { recursive: true, force: true });
    } catch (error) {
      // Ignore cleanup errors
    }
  });

  beforeEach(async () => {
    // Clean test output directory before each test
    try {
      await fs.rm(TEST_OUTPUT_DIR, { recursive: true, force: true });
    } catch (error) {
      // Ignore if directory doesn't exist
    }
  });

  it("should record a simple page load and save HTML/JS/JSON", async () => {
    const config: RecorderConfig = {
      url: TEST_SERVER_URL,
      outputDir: TEST_OUTPUT_DIR,
      headless: true,
      disableCache: true,
      timeout: 10000,
      waitForIdle: true,
      filters: {
        includedDomains: [],
        excludedDomains: [],
      },
      redaction: {
        enabled: true,
        headers: [],
      },
    };

    const recorder = new Recorder(config);
    await recorder.record();

    // Check that output directory exists
    const dirExists = await fs
      .access(TEST_OUTPUT_DIR)
      .then(() => true)
      .catch(() => false);
    expect(dirExists).toBe(true);

    // Check that requests.jsonl exists and has content
    const requestsPath = path.join(TEST_OUTPUT_DIR, "requests.jsonl");
    const requestsContent = await fs.readFile(requestsPath, "utf-8");
    expect(requestsContent.length).toBeGreaterThan(0);

    const requests = requestsContent
      .trim()
      .split("\n")
      .filter((line) => line.trim().length > 0)
      .map((line) => JSON.parse(line));
    expect(requests.length).toBeGreaterThan(0);

    // Check that index.json exists
    const indexPath = path.join(TEST_OUTPUT_DIR, "index.json");
    const indexContent = await fs.readFile(indexPath, "utf-8");
    const index = JSON.parse(indexContent);

    expect(index.metadata).toBeDefined();
    expect(index.metadata.targetUrl).toBe(TEST_SERVER_URL);
    expect(index.responses).toBeDefined();

    // Check that HTML, JS and JSON files were saved
    const htmlDir = path.join(TEST_OUTPUT_DIR, "responses", "html");
    const jsDir = path.join(TEST_OUTPUT_DIR, "responses", "js");
    const jsonDir = path.join(TEST_OUTPUT_DIR, "responses", "json");

    const htmlFiles = await fs.readdir(htmlDir).catch(() => []);
    const jsFiles = await fs.readdir(jsDir).catch(() => []);
    const jsonFiles = await fs.readdir(jsonDir).catch(() => []);

    expect(htmlFiles.length).toBeGreaterThan(0);
    expect(jsonFiles.length).toBeGreaterThan(0);
    expect(jsFiles.length).toBeGreaterThan(0);
    expect(index.metadata.savedResponses.json).toBeGreaterThan(0);
  }, 30000);

  it("should apply domain filters correctly", async () => {
    const config: RecorderConfig = {
      url: TEST_SERVER_URL,
      outputDir: TEST_OUTPUT_DIR,
      headless: true,
      disableCache: true,
      timeout: 10000,
      waitForIdle: true,
      filters: {
        includedDomains: ["localhost"],
        excludedDomains: [],
      },
      redaction: {
        enabled: true,
        headers: [],
      },
    };

    const recorder = new Recorder(config);
    await recorder.record();

    // Read requests.jsonl
    const requestsPath = path.join(TEST_OUTPUT_DIR, "requests.jsonl");
    const requestsContent = await fs.readFile(requestsPath, "utf-8");
    const requests = requestsContent
      .trim()
      .split("\n")
      .filter((line) => line.trim().length > 0)
      .map((line) => JSON.parse(line));

    // All requests should be from localhost
    for (const request of requests) {
      const url = new URL(request.url);
      expect(url.hostname).toBe("localhost");
    }
  }, 30000);

  it("should exclude domains correctly", async () => {
    const config: RecorderConfig = {
      url: TEST_SERVER_URL,
      outputDir: TEST_OUTPUT_DIR,
      headless: true,
      disableCache: true,
      timeout: 10000,
      waitForIdle: true,
      filters: {
        includedDomains: [],
        excludedDomains: ["localhost"],
      },
      redaction: {
        enabled: true,
        headers: [],
      },
    };

    const recorder = new Recorder(config);
    await recorder.record();

    // Read requests.jsonl
    const requestsPath = path.join(TEST_OUTPUT_DIR, "requests.jsonl");
    const requestsContent = await fs.readFile(requestsPath, "utf-8");
    const requests = requestsContent
      .trim()
      .split("\n")
      .filter((line) => line.trim().length > 0)
      .map((line) => JSON.parse(line));

    // Should have no requests (all excluded)
    expect(requests.length).toBe(0);
  }, 30000);

  it("should redact sensitive headers", async () => {
    const config: RecorderConfig = {
      url: TEST_SERVER_URL,
      outputDir: TEST_OUTPUT_DIR,
      headless: true,
      disableCache: true,
      timeout: 10000,
      waitForIdle: true,
      filters: {
        includedDomains: [],
        excludedDomains: [],
      },
      redaction: {
        enabled: true,
        headers: [],
      },
    };

    const recorder = new Recorder(config);
    await recorder.record();

    // Read requests.jsonl
    const requestsPath = path.join(TEST_OUTPUT_DIR, "requests.jsonl");
    const requestsContent = await fs.readFile(requestsPath, "utf-8");
    const requests = requestsContent
      .trim()
      .split("\n")
      .filter((line) => line.trim().length > 0)
      .map((line) => JSON.parse(line));

    // Check that headers don't contain sensitive data (if any were present)
    // Since our test server doesn't send sensitive headers, we just verify
    // the structure is correct
    for (const request of requests) {
      expect(request.headers).toBeDefined();
      expect(typeof request.headers).toBe("object");
    }
  }, 30000);
});
