import * as path from "path";

/**
 * Generate a safe filename from a URL
 * Format: {sequence}_{sanitized-domain}_{sanitized-path}.{ext}
 */
export function generateFilename(
  url: string,
  sequence: number,
  contentType: string
): string {
  try {
    const urlObj = new URL(url);
    const domain = sanitizeDomain(urlObj.hostname);
    const pathPart = sanitizePath(urlObj.pathname);
    const ext = getExtension(contentType);
    const seq = String(sequence).padStart(4, "0");

    return `${seq}_${domain}_${pathPart}.${ext}`;
  } catch (error) {
    // Fallback for invalid URLs
    const seq = String(sequence).padStart(4, "0");
    const ext = getExtension(contentType);
    return `${seq}_unknown_${seq}.${ext}`;
  }
}

function sanitizeDomain(domain: string): string {
  return domain
    .replace(/\./g, "_")
    .replace(/-/g, "_")
    .replace(/[^a-zA-Z0-9_]/g, "")
    .substring(0, 50);
}

function sanitizePath(pathname: string): string {
  if (!pathname || pathname === "/") {
    return "index";
  }

  // Get the last path segment
  const segments = pathname.split("/").filter((s) => s);
  const lastSegment = segments[segments.length - 1] || "index";

  // Remove extension if present, sanitize, limit length
  const withoutExt = lastSegment.split(".")[0];
  return withoutExt.replace(/[^a-zA-Z0-9_-]/g, "_").substring(0, 50) || "index";
}

function getExtension(contentType: string): string {
  const normalized = contentType.toLowerCase();
  if (normalized.includes("html")) {
    return "html";
  }
  if (
    normalized.includes("application/json") ||
    normalized.includes("text/json") ||
    normalized.includes("+json")
  ) {
    return "json";
  }
  if (normalized.includes("javascript") || normalized.includes("ecmascript")) {
    return "js";
  }
  // Default to js for script resources
  return "js";
}
