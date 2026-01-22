import { Page, Request, Response } from 'playwright';
import { RequestEvent, RecorderConfig } from '../types';
import { shouldProcess } from './filter';
import { redactHeaders, redactPostData } from './redactor';
import { RequestLogger } from '../storage/request-logger';
import { ResponseSaver } from '../storage/response-saver';
import { IndexBuilder } from '../storage/index-builder';

export class NetworkCapture {
  private page: Page;
  private config: RecorderConfig;
  private requestLogger: RequestLogger;
  private responseSaver: ResponseSaver;
  private indexBuilder: IndexBuilder;
  private pendingRequests: Map<string, { request: Request; timestamp: number }> = new Map();

  constructor(
    page: Page,
    config: RecorderConfig,
    requestLogger: RequestLogger,
    responseSaver: ResponseSaver,
    indexBuilder: IndexBuilder
  ) {
    this.page = page;
    this.config = config;
    this.requestLogger = requestLogger;
    this.responseSaver = responseSaver;
    this.indexBuilder = indexBuilder;
  }

  /**
   * Attach network event listeners
   */
  attachListeners(): void {
    this.page.on('request', (request) => this.handleRequest(request));
    this.page.on('response', (response) => this.handleResponse(response));
    this.page.on('requestfailed', (request) => this.handleRequestFailed(request));
  }

  private async handleRequest(request: Request): Promise<void> {
    const url = request.url();
    
    // Apply domain filter
    if (!shouldProcess(url, this.config.filters)) {
      return;
    }

    const timestamp = Date.now();
    
    // Store pending request (don't log yet - wait for response or failure)
    this.pendingRequests.set(url, { request, timestamp });
  }

  private async handleResponse(response: Response): Promise<void> {
    const url = response.url();
    
    // Apply domain filter
    if (!shouldProcess(url, this.config.filters)) {
      return;
    }

    const pending = this.pendingRequests.get(url);
    if (!pending) {
      // Response without matching request - this can happen if the request was made before
      // listeners were attached, or if it was a navigation request. Try to process it anyway.
      const resourceType = response.request().resourceType();
      const responseMetadata = await this.responseSaver.saveResponse(response, resourceType);
      if (responseMetadata) {
        this.indexBuilder.addSavedResponse(url, responseMetadata);
        this.indexBuilder.setResponseRequestInfo(url, url, Date.now());
        
        // Also log the event
        const event: RequestEvent = {
          timestamp: Date.now(),
          requestId: url,
          method: response.request().method(),
          url,
          resourceType,
          headers: redactHeaders(response.request().headers(), this.config.redaction),
          postData: redactPostData(response.request().postData(), this.config.redaction),
          response: responseMetadata,
          redirectChain: [],
          failure: null,
        };
        await this.requestLogger.log(event);
        this.indexBuilder.incrementRequestCount();
      }
      return;
    }

    const { timestamp, request } = pending;
    this.pendingRequests.delete(url);

    // Save response body if HTML/JS
    const resourceType = request.resourceType();
    const responseMetadata = await this.responseSaver.saveResponse(response, resourceType);
    
    if (responseMetadata) {
      this.indexBuilder.addSavedResponse(url, responseMetadata);
      this.indexBuilder.setResponseRequestInfo(url, url, timestamp);
    }

    // Get response headers
    const responseHeaders = response.headers();
    const redactedResponseHeaders = redactHeaders(responseHeaders, this.config.redaction);

    // Create complete event with response
    const event: RequestEvent = {
      timestamp,
      requestId: url,
      method: request.method(),
      url,
      resourceType,
      headers: redactHeaders(request.headers(), this.config.redaction),
      postData: redactPostData(request.postData(), this.config.redaction),
      response: responseMetadata || {
        status: response.status(),
        statusText: response.statusText(),
        headers: redactedResponseHeaders,
        contentType: responseHeaders['content-type'] || '',
        bodySaved: false,
        filename: null,
        bodySize: 0,
      },
      redirectChain: request.redirectedFrom()
        ? this.extractRedirectChain(request)
        : [],
      failure: null,
    };

    // Log complete event with response
    await this.requestLogger.log(event);
    this.indexBuilder.incrementRequestCount();
  }

  private async handleRequestFailed(request: Request): Promise<void> {
    const url = request.url();
    
    if (!shouldProcess(url, this.config.filters)) {
      return;
    }

    const pending = this.pendingRequests.get(url);
    if (!pending) {
      return;
    }

    const { timestamp } = pending;
    this.pendingRequests.delete(url);

    const failure = request.failure()?.errorText || 'Request failed';

    const event: RequestEvent = {
      timestamp,
      requestId: url,
      method: request.method(),
      url,
      resourceType: request.resourceType(),
      headers: redactHeaders(request.headers(), this.config.redaction),
      postData: redactPostData(request.postData(), this.config.redaction),
      response: null,
      redirectChain: request.redirectedFrom()
        ? this.extractRedirectChain(request)
        : [],
      failure,
    };

    await this.requestLogger.log(event);
    this.indexBuilder.incrementRequestCount();
  }

  private extractRedirectChain(request: Request): string[] {
    const chain: string[] = [];
    let current: Request | null = request.redirectedFrom();
    
    while (current) {
      chain.unshift(current.url());
      current = current.redirectedFrom();
    }
    
    chain.push(request.url());
    return chain;
  }

  /**
   * Flush any pending requests (mark as incomplete)
   */
  async flushPending(): Promise<void> {
    for (const [url, { request, timestamp }] of this.pendingRequests.entries()) {
      const event: RequestEvent = {
        timestamp,
        requestId: url,
        method: request.method(),
        url,
        resourceType: request.resourceType(),
        headers: redactHeaders(request.headers(), this.config.redaction),
        postData: redactPostData(request.postData(), this.config.redaction),
        response: null,
        redirectChain: [],
        failure: 'Request pending at shutdown',
      };

      await this.requestLogger.log(event);
    }
    this.pendingRequests.clear();
  }
}

