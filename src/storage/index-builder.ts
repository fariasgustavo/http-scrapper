import * as fs from "fs/promises";
import * as path from "path";
import {
  IndexFile,
  IndexResponse,
  FilterConfig,
  ResponseMetadata,
} from "../types";

export class IndexBuilder {
  private filePath: string;
  private startTime: number;
  private targetUrl: string;
  private totalRequests: number = 0;
  private savedResponses: Map<string, ResponseMetadata> = new Map();
  private responseRequestInfo: Map<
    string,
    { requestId: string; timestamp: number }
  > = new Map();
  private filters: FilterConfig;

  constructor(outputDir: string, targetUrl: string, filters: FilterConfig) {
    this.filePath = path.join(outputDir, "index.json");
    this.startTime = Date.now();
    this.targetUrl = targetUrl;
    this.filters = filters;
  }

  /**
   * Update the count of total requests
   */
  incrementRequestCount(): void {
    this.totalRequests++;
  }

  /**
   * Add a saved response
   */
  addSavedResponse(url: string, metadata: ResponseMetadata): void {
    this.savedResponses.set(url, metadata);
  }

  /**
   * Set request info for a response
   */
  setResponseRequestInfo(
    url: string,
    requestId: string,
    timestamp: number
  ): void {
    this.responseRequestInfo.set(url, { requestId, timestamp });
  }

  /**
   * Build and save the index file
   */
  async build(): Promise<void> {
    const duration = Date.now() - this.startTime;

    // Count HTML, JS and JSON responses
    let htmlCount = 0;
    let jsCount = 0;
    let jsonCount = 0;

    const responses: Record<string, IndexResponse> = {};

    for (const [url, metadata] of this.savedResponses.entries()) {
      if (metadata.filename) {
        if (metadata.filename.startsWith("html/")) {
          htmlCount++;
        } else if (metadata.filename.startsWith("json/")) {
          jsonCount++;
        } else {
          jsCount++;
        }

        const requestInfo = this.responseRequestInfo.get(url) || {
          requestId: url,
          timestamp: 0,
        };
        responses[url] = {
          filename: metadata.filename,
          status: metadata.status,
          contentType: metadata.contentType,
          size: metadata.bodySize,
          requestId: requestInfo.requestId,
          timestamp: requestInfo.timestamp,
        };
      }
    }

    const index: IndexFile = {
      metadata: {
        recordedAt: new Date().toISOString(),
        targetUrl: this.targetUrl,
        duration,
        totalRequests: this.totalRequests,
        savedResponses: {
          html: htmlCount,
          js: jsCount,
          json: jsonCount,
        },
      },
      responses,
      filters: {
        includedDomains: this.filters.includedDomains,
        excludedDomains: this.filters.excludedDomains,
      },
    };

    await fs.writeFile(this.filePath, JSON.stringify(index, null, 2), "utf-8");
  }
}
