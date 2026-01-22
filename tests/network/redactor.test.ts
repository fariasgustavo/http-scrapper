import { redactHeaders, redactPostData } from '../../src/network/redactor';
import { RedactionConfig } from '../../src/types';

describe('Redactor', () => {
  describe('redactHeaders', () => {
    it('should redact default sensitive headers when enabled', () => {
      const config: RedactionConfig = {
        enabled: true,
        headers: [],
      };
      const headers = {
        'authorization': 'Bearer token123',
        'cookie': 'session=abc123',
        'accept': 'application/json',
        'content-type': 'application/json',
      };
      
      const redacted = redactHeaders(headers, config);
      
      expect(redacted['authorization']).toBe('[REDACTED]');
      expect(redacted['cookie']).toBe('[REDACTED]');
      expect(redacted['accept']).toBe('application/json');
      expect(redacted['content-type']).toBe('application/json');
    });

    it('should redact custom headers', () => {
      const config: RedactionConfig = {
        enabled: true,
        headers: ['x-api-key', 'x-auth-token'],
      };
      const headers = {
        'x-api-key': 'secret-key',
        'x-auth-token': 'token123',
        'accept': 'application/json',
      };
      
      const redacted = redactHeaders(headers, config);
      
      expect(redacted['x-api-key']).toBe('[REDACTED]');
      expect(redacted['x-auth-token']).toBe('[REDACTED]');
      expect(redacted['accept']).toBe('application/json');
    });

    it('should be case-insensitive', () => {
      const config: RedactionConfig = {
        enabled: true,
        headers: [],
      };
      const headers = {
        'Authorization': 'Bearer token123',
        'COOKIE': 'session=abc123',
      };
      
      const redacted = redactHeaders(headers, config);
      
      expect(redacted['Authorization']).toBe('[REDACTED]');
      expect(redacted['COOKIE']).toBe('[REDACTED]');
    });

    it('should not redact when disabled', () => {
      const config: RedactionConfig = {
        enabled: false,
        headers: [],
      };
      const headers = {
        'authorization': 'Bearer token123',
        'cookie': 'session=abc123',
      };
      
      const redacted = redactHeaders(headers, config);
      
      expect(redacted['authorization']).toBe('Bearer token123');
      expect(redacted['cookie']).toBe('session=abc123');
    });

    it('should handle empty headers object', () => {
      const config: RedactionConfig = {
        enabled: true,
        headers: [],
      };
      const headers = {};
      
      const redacted = redactHeaders(headers, config);
      
      expect(redacted).toEqual({});
    });
  });

  describe('redactPostData', () => {
    it('should return postData unchanged regardless of sensitive patterns', () => {
      const config: RedactionConfig = {
        enabled: true,
        headers: [],
      };
      
      const sensitiveData1 = '{"username":"user","password":"secret"}';
      const sensitiveData2 = 'token=abc123';
      const sensitiveData3 = 'api_key=secret';
      
      expect(redactPostData(sensitiveData1, config)).toBe(sensitiveData1);
      expect(redactPostData(sensitiveData2, config)).toBe(sensitiveData2);
      expect(redactPostData(sensitiveData3, config)).toBe(sensitiveData3);
    });

    it('should return normal postData unchanged', () => {
      const config: RedactionConfig = {
        enabled: true,
        headers: [],
      };
      
      const normalData = '{"name":"John","age":30}';
      expect(redactPostData(normalData, config)).toBe(normalData);
    });

    it('should return null for null input', () => {
      const config: RedactionConfig = {
        enabled: true,
        headers: [],
      };
      
      expect(redactPostData(null, config)).toBeNull();
    });

    it('should return postData unchanged when redaction is disabled', () => {
      const config: RedactionConfig = {
        enabled: false,
        headers: [],
      };
      
      const sensitiveData = '{"password":"secret"}';
      expect(redactPostData(sensitiveData, config)).toBe(sensitiveData);
    });
  });
});

