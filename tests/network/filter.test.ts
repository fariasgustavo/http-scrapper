import { shouldProcess, parseDomainList } from '../../src/network/filter';
import { FilterConfig } from '../../src/types';

describe('Filter', () => {
  describe('shouldProcess', () => {
    it('should include all domains when no filters are set', () => {
      const config: FilterConfig = {
        includedDomains: [],
        excludedDomains: [],
      };
      expect(shouldProcess('https://example.com/page', config)).toBe(true);
      expect(shouldProcess('https://other.com/page', config)).toBe(true);
    });

    it('should exclude domains in exclude list', () => {
      const config: FilterConfig = {
        includedDomains: [],
        excludedDomains: ['google-analytics.com'],
      };
      expect(shouldProcess('https://example.com/page', config)).toBe(true);
      expect(shouldProcess('https://google-analytics.com/track', config)).toBe(false);
    });

    it('should exclude subdomains of excluded domains', () => {
      const config: FilterConfig = {
        includedDomains: [],
        excludedDomains: ['example.com'],
      };
      expect(shouldProcess('https://api.example.com/data', config)).toBe(false);
      expect(shouldProcess('https://cdn.example.com/asset', config)).toBe(false);
    });

    it('should include only domains in include list when set', () => {
      const config: FilterConfig = {
        includedDomains: ['example.com'],
        excludedDomains: [],
      };
      expect(shouldProcess('https://example.com/page', config)).toBe(true);
      expect(shouldProcess('https://api.example.com/data', config)).toBe(true);
      expect(shouldProcess('https://other.com/page', config)).toBe(false);
    });

    it('should exclude take priority over include', () => {
      const config: FilterConfig = {
        includedDomains: ['example.com'],
        excludedDomains: ['api.example.com'],
      };
      expect(shouldProcess('https://example.com/page', config)).toBe(true);
      expect(shouldProcess('https://api.example.com/data', config)).toBe(false);
    });

    it('should handle invalid URLs gracefully', () => {
      const config: FilterConfig = {
        includedDomains: [],
        excludedDomains: [],
      };
      expect(shouldProcess('not-a-url', config)).toBe(false);
    });

    it('should handle IP addresses', () => {
      const config: FilterConfig = {
        includedDomains: [],
        excludedDomains: [],
      };
      expect(shouldProcess('http://192.168.1.1/page', config)).toBe(true);
    });

    it('should handle localhost', () => {
      const config: FilterConfig = {
        includedDomains: [],
        excludedDomains: [],
      };
      expect(shouldProcess('http://localhost:3000/page', config)).toBe(true);
    });
  });

  describe('parseDomainList', () => {
    it('should parse comma-separated domains', () => {
      const result = parseDomainList('example.com,api.example.com,cdn.example.com');
      expect(result).toEqual(['example.com', 'api.example.com', 'cdn.example.com']);
    });

    it('should handle spaces', () => {
      const result = parseDomainList('example.com, api.example.com , cdn.example.com');
      expect(result).toEqual(['example.com', 'api.example.com', 'cdn.example.com']);
    });

    it('should return empty array for undefined', () => {
      const result = parseDomainList(undefined);
      expect(result).toEqual([]);
    });

    it('should filter empty strings', () => {
      const result = parseDomainList('example.com,,cdn.example.com');
      expect(result).toEqual(['example.com', 'cdn.example.com']);
    });
  });
});

