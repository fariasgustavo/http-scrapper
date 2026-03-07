/**
 * Detect if content is HTML or JavaScript based on content-type header
 */
export function isHTML(contentType: string): boolean {
  const normalized = contentType.toLowerCase();
  return (
    normalized.includes("text/html") || normalized.includes("application/xhtml")
  );
}

export function isJavaScript(contentType: string): boolean {
  const normalized = contentType.toLowerCase();
  return (
    normalized.includes("javascript") ||
    normalized.includes("ecmascript") ||
    normalized.includes("application/json") // Some APIs return JSON as JS
  );
}

export function isJSON(contentType: string): boolean {
  const normalized = contentType.toLowerCase();
  return (
    normalized.includes("application/json") ||
    normalized.includes("text/json") ||
    normalized.includes("+json")
  );
}

export function isJavaScriptContentType(contentType: string): boolean {
  const normalized = contentType.toLowerCase();
  // Check for explicit JavaScript content-types (not JSON)
  // This is used to catch misclassified script resources
  return (
    normalized.includes("application/javascript") ||
    normalized.includes("text/javascript") ||
    normalized.includes("application/ecmascript") ||
    normalized.includes("text/ecmascript")
  );
}

export function shouldSaveResponse(
  resourceType: string,
  contentType: string,
  url?: string
): boolean {
  // Save document (HTML) resources with HTML content-type
  if (resourceType === "document") {
    return isHTML(contentType);
  }
  // Save API responses with JSON content-type
  if (resourceType === "xhr" || resourceType === "fetch") {
    return isJSON(contentType);
  }
  // Save script resources with JS content-type (including JSON for script resources)
  if (resourceType === "script") {
    return isJavaScript(contentType);
  }
  // Also save any resource with explicit JavaScript content-type (in case resourceType is misclassified)
  // This catches JS files that might be classified as 'other' or other types
  // But exclude JSON to avoid saving API responses from xhr/fetch
  if (isJavaScriptContentType(contentType)) {
    return true;
  }
  // Fallback: check URL extension for .js files (in case content-type is missing or incorrect)
  if (url) {
    try {
      const urlObj = new URL(url);
      const pathname = urlObj.pathname.toLowerCase();
      if (pathname.endsWith(".js") || pathname.endsWith(".mjs")) {
        return true;
      }
    } catch {
      // Invalid URL, check raw string
      if (
        url.toLowerCase().includes(".js") ||
        url.toLowerCase().includes(".mjs")
      ) {
        return true;
      }
    }
  }
  return false;
}
