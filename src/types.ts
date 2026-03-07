export interface RequestEvent {
  timestamp: number;
  requestId: string;
  method: string;
  url: string;
  resourceType: string;
  headers: Record<string, string>;
  postData: string | null;
  response: ResponseMetadata | null;
  redirectChain: string[];
  failure: string | null;
}

export interface ResponseMetadata {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  contentType: string;
  bodySaved: boolean;
  filename: string | null;
  bodySize: number;
}

export interface IndexResponse {
  filename: string;
  status: number;
  contentType: string;
  size: number;
  requestId: string;
  timestamp: number;
}

export interface IndexFile {
  metadata: {
    recordedAt: string;
    targetUrl: string;
    duration: number;
    totalRequests: number;
    savedResponses: {
      html: number;
      js: number;
      json: number;
    };
  };
  responses: Record<string, IndexResponse>;
  filters: {
    includedDomains: string[];
    excludedDomains: string[];
  };
}

export interface FilterConfig {
  includedDomains: string[];
  excludedDomains: string[];
}

export interface RedactionConfig {
  enabled: boolean;
  headers: string[];
}

export interface RecorderConfig {
  url: string;
  outputDir: string;
  headless: boolean;
  disableCache: boolean;
  timeout: number;
  waitForIdle: boolean;
  filters: FilterConfig;
  redaction: RedactionConfig;
}
