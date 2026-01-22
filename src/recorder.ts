import { chromium, Browser, Page, BrowserContext } from "playwright";
import * as fs from "fs/promises";
import * as path from "path";
import { RecorderConfig } from "./types";
import { NetworkCapture } from "./network/capture";
import { RequestLogger } from "./storage/request-logger";
import { ResponseSaver } from "./storage/response-saver";
import { IndexBuilder } from "./storage/index-builder";
import { disableCache } from "./utils/cache-control";

export class Recorder {
  private config: RecorderConfig;
  private browser: Browser | null = null;
  private context: BrowserContext | null = null;
  private page: Page | null = null;
  private requestLogger: RequestLogger;
  private responseSaver: ResponseSaver;
  private indexBuilder: IndexBuilder;
  private networkCapture: NetworkCapture | null = null;

  constructor(config: RecorderConfig) {
    this.config = config;
    this.requestLogger = new RequestLogger(config.outputDir);
    this.responseSaver = new ResponseSaver(config.outputDir);
    this.indexBuilder = new IndexBuilder(
      config.outputDir,
      config.url,
      config.filters
    );
  }

  /**
   * Initialize output directories and loggers
   */
  async initialize(): Promise<void> {
    // Create output directory
    await fs.mkdir(this.config.outputDir, { recursive: true });

    // Initialize loggers and savers
    await this.requestLogger.initialize();
    await this.responseSaver.initialize();
  }

  /**
   * Launch browser and create context
   */
  async launchBrowser(): Promise<void> {
    this.browser = await chromium.launch({
      headless: this.config.headless,
    });

    this.context = await this.browser.newContext({
      // Ensure clean state
      ignoreHTTPSErrors: false,
    });

    this.page = await this.context.newPage();

    // Create network capture BEFORE navigation to ensure all requests are captured
    this.networkCapture = new NetworkCapture(
      this.page,
      this.config,
      this.requestLogger,
      this.responseSaver,
      this.indexBuilder
    );

    // Attach network listeners BEFORE any navigation
    this.networkCapture.attachListeners();

    // Disable cache via CDP if enabled (after listeners are attached)
    if (this.config.disableCache) {
      const cdpSession = await this.context.newCDPSession(this.page);
      await disableCache(cdpSession);
    }
  }

  /**
   * Navigate to target URL and wait for load
   */
  async navigate(): Promise<void> {
    if (!this.page) {
      throw new Error("Browser not launched");
    }

    console.log(`Navigating to ${this.config.url}...`);

    try {
      await this.page.goto(this.config.url, {
        waitUntil: "load", // Use 'load' instead of 'networkidle' to ensure scripts load
        timeout: 30000,
      });
      console.log("Page loaded, recording network events...");

      // Wait for network to be idle to ensure all resources (like scripts) are loaded
      try {
        await this.page.waitForLoadState("networkidle", { timeout: 10000 });
      } catch {
        // Ignore timeout, continue anyway
      }
    } catch (error) {
      console.error("Navigation failed:", error);
      throw error;
    }
  }

  /**
   * Wait for user interaction or timeout
   */
  async waitForCompletion(): Promise<void> {
    if (!this.page) {
      throw new Error("Browser not launched");
    }

    return new Promise((resolve) => {
      let resolved = false;

      const timeout = setTimeout(() => {
        if (!resolved) {
          console.log("Recording timeout reached");
          resolved = true;
          resolve();
        }
      }, this.config.timeout);

      // Handle SIGINT (Ctrl+C)
      const sigintHandler = () => {
        if (!resolved) {
          console.log("\nStopping recording...");
          resolved = true;
          clearTimeout(timeout);
          resolve();
        }
      };
      process.once("SIGINT", sigintHandler);

      // If waitForIdle is enabled, wait for network idle
      if (this.config.waitForIdle && this.page) {
        this.page
          .waitForLoadState("networkidle", { timeout: this.config.timeout })
          .then(() => {
            if (!resolved) {
              resolved = true;
              clearTimeout(timeout);
              resolve();
            }
          })
          .catch(() => {
            // Timeout is expected, resolve anyway if not already resolved
            if (!resolved) {
              resolved = true;
              clearTimeout(timeout);
              resolve();
            }
          });
      }
      // Otherwise, wait for timeout or SIGINT
    });
  }

  /**
   * Cleanup and generate final index
   */
  async cleanup(): Promise<void> {
    console.log("Finalizing capture...");

    // Flush pending requests
    if (this.networkCapture) {
      await this.networkCapture.flushPending();
    }

    // Close loggers
    await this.requestLogger.close();

    // Build index
    await this.indexBuilder.build();

    // Close browser
    if (this.browser) {
      await this.browser.close();
    }

    console.log("Capture complete!");
  }

  /**
   * Run the full recording session
   */
  async record(): Promise<void> {
    try {
      await this.initialize();
      await this.launchBrowser();
      await this.navigate();
      await this.waitForCompletion();
    } catch (error) {
      console.error("Recording failed:", error);
      throw error;
    } finally {
      await this.cleanup();
    }
  }
}
