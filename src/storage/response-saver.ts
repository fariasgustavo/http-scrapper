import * as fs from "fs/promises";
import * as path from "path";
import { Page, Response } from "playwright";
import { generateFilename } from "../utils/filename-gen";
import { shouldSaveResponse, isHTML, isJSON } from "../utils/content-type";
import { ResponseMetadata } from "../types";

export class ResponseSaver {
  private htmlDir: string;
  private jsDir: string;
  private jsonDir: string;
  private sequenceCounter: number = 0;
  private savedResponses: Map<string, ResponseMetadata> = new Map();

  constructor(outputDir: string) {
    this.htmlDir = path.join(outputDir, "responses", "html");
    this.jsDir = path.join(outputDir, "responses", "js");
    this.jsonDir = path.join(outputDir, "responses", "json");
  }

  /**
   * Initialize directories
   */
  async initialize(): Promise<void> {
    await fs.mkdir(this.htmlDir, { recursive: true });
    await fs.mkdir(this.jsDir, { recursive: true });
    await fs.mkdir(this.jsonDir, { recursive: true });
  }

  /**
   * Save a response body if it's HTML or JS
   * Returns metadata if saved, null otherwise
   */
  async saveResponse(
    response: Response,
    resourceType: string
  ): Promise<ResponseMetadata | null> {
    try {
      const contentType = response.headers()["content-type"] || "";
      const url = response.url();

      if (!shouldSaveResponse(resourceType, contentType, url)) {
        return null;
      }

      const status = response.status();
      const statusText = response.statusText();
      const headers = response.headers();

      // Get response body with timeout
      let body: Buffer;
      try {
        body = await Promise.race([
          response.body(),
          new Promise<Buffer>((_, reject) =>
            setTimeout(() => reject(new Error("Timeout")), 30000)
          ),
        ]);
      } catch (error) {
        return {
          status,
          statusText: response.statusText(),
          headers,
          contentType,
          bodySaved: false,
          filename: null,
          bodySize: 0,
        };
      }

      // Determine directory and generate filename
      // Check content-type to determine target format.
      const isHTMLContent = isHTML(contentType);
      const isJSONContent = isJSON(contentType);
      let dir = this.jsDir;
      let relativeDir = "js";

      if (isHTMLContent) {
        dir = this.htmlDir;
        relativeDir = "html";
      } else if (isJSONContent) {
        dir = this.jsonDir;
        relativeDir = "json";
      }

      this.sequenceCounter++;
      const filename = generateFilename(url, this.sequenceCounter, contentType);
      const filePath = path.join(dir, filename);
      const relativePath = `${relativeDir}/${filename}`;

      // Save to disk
      await fs.writeFile(filePath, body);

      const metadata: ResponseMetadata = {
        status,
        statusText: response.statusText(),
        headers,
        contentType,
        bodySaved: true,
        filename: relativePath,
        bodySize: body.length,
      };

      // Store for index building
      this.savedResponses.set(url, metadata);

      // Warn if file is large
      if (body.length > 10 * 1024 * 1024) {
        console.warn(
          `Large response saved: ${url} (${(body.length / 1024 / 1024).toFixed(
            2
          )}MB)`
        );
      }

      return metadata;
    } catch (error) {
      console.error(`Failed to save response for ${response.url()}:`, error);
      return {
        status: response.status(),
        statusText: response.statusText(),
        headers: response.headers(),
        contentType: response.headers()["content-type"] || "",
        bodySaved: false,
        filename: null,
        bodySize: 0,
      };
    }
  }

  /**
   * Get all saved responses for index building
   */
  getSavedResponses(): Map<string, ResponseMetadata> {
    return this.savedResponses;
  }
}
