import { generateFilename } from "../../src/utils/filename-gen";

describe("Filename Generation", () => {
  it("should generate filename for root URL", () => {
    const filename = generateFilename("https://example.com/", 1, "text/html");
    expect(filename).toMatch(/^0001_example_com_index\.html$/);
  });

  it("should generate filename with path", () => {
    const filename = generateFilename(
      "https://example.com/page",
      2,
      "text/html"
    );
    expect(filename).toMatch(/^0002_example_com_page\.html$/);
  });

  it("should generate filename for JS files", () => {
    const filename = generateFilename(
      "https://cdn.example.com/app.js",
      3,
      "application/javascript"
    );
    expect(filename).toMatch(/^0003_cdn_example_com_app\.js$/);
  });

  it("should generate filename for JSON responses", () => {
    const filename = generateFilename(
      "https://api.example.com/v1/data",
      8,
      "application/json"
    );
    expect(filename).toMatch(/^0008_api_example_com_data\.json$/);
  });

  it("should handle subdomains", () => {
    const filename = generateFilename(
      "https://api.example.com/v1/data",
      4,
      "application/javascript"
    );
    expect(filename).toMatch(/^0004_api_example_com_data\.js$/);
  });

  it("should sanitize special characters in domain", () => {
    const filename = generateFilename(
      "https://example-test.com/page",
      5,
      "text/html"
    );
    expect(filename).toMatch(/^0005_example_test_com_page\.html$/);
  });

  it("should sanitize special characters in path", () => {
    const filename = generateFilename(
      "https://example.com/page-name_123",
      6,
      "text/html"
    );
    expect(filename).toMatch(/^0006_example_com_page-name_123\.html$/);
  });

  it("should handle query parameters", () => {
    const filename = generateFilename(
      "https://example.com/page?param=value",
      7,
      "text/html"
    );
    expect(filename).toMatch(/^0007_example_com_page\.html$/);
  });

  it("should pad sequence numbers", () => {
    const filename1 = generateFilename("https://example.com/", 1, "text/html");
    const filename42 = generateFilename(
      "https://example.com/",
      42,
      "text/html"
    );
    const filename999 = generateFilename(
      "https://example.com/",
      999,
      "text/html"
    );

    expect(filename1).toMatch(/^0001_/);
    expect(filename42).toMatch(/^0042_/);
    expect(filename999).toMatch(/^0999_/);
  });

  it("should handle invalid URLs gracefully", () => {
    const filename = generateFilename("not-a-url", 1, "text/html");
    expect(filename).toMatch(/^0001_unknown_0001\.html$/);
  });

  it("should limit path length", () => {
    const longPath = "a".repeat(100);
    const filename = generateFilename(
      `https://example.com/${longPath}`,
      1,
      "text/html"
    );
    // Should be truncated to 50 chars
    expect(filename.length).toBeLessThan(100);
  });
});
