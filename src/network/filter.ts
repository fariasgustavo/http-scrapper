import { FilterConfig } from '../types';

/**
 * Check if a URL should be processed based on domain filters
 */
export function shouldProcess(url: string, config: FilterConfig): boolean {
  try {
    const domain = new URL(url).hostname;
    
    // Exclude takes priority
    if (config.excludedDomains.some(excluded => domainMatches(domain, excluded))) {
      return false;
    }
    
    // If include list exists, must match at least one
    if (config.includedDomains.length > 0) {
      return config.includedDomains.some(included => domainMatches(domain, included));
    }
    
    // No filters = include all
    return true;
  } catch (error) {
    // Invalid URL - exclude by default
    return false;
  }
}

/**
 * Check if a domain matches a pattern (exact match or subdomain)
 */
function domainMatches(domain: string, pattern: string): boolean {
  if (domain === pattern) {
    return true;
  }
  // Check if domain is a subdomain of pattern
  if (domain.endsWith('.' + pattern)) {
    return true;
  }
  return false;
}

/**
 * Parse comma-separated domain list
 */
export function parseDomainList(domains: string | undefined): string[] {
  if (!domains) {
    return [];
  }
  return domains
    .split(',')
    .map(d => d.trim())
    .filter(d => d.length > 0);
}

