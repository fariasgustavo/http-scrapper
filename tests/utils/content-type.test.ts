import {
  isHTML,
  isJavaScript,
  isJSON,
  shouldSaveResponse,
} from "../../src/utils/content-type";

describe("Content Type Detection", () => {
  describe("isHTML", () => {
    it("should detect text/html", () => {
      expect(isHTML("text/html")).toBe(true);
      expect(isHTML("text/html; charset=utf-8")).toBe(true);
    });

    it("should detect application/xhtml", () => {
      expect(isHTML("application/xhtml+xml")).toBe(true);
    });

    it("should not detect other types", () => {
      expect(isHTML("application/javascript")).toBe(false);
      expect(isHTML("text/plain")).toBe(false);
      expect(isHTML("application/json")).toBe(false);
    });

    it("should be case-insensitive", () => {
      expect(isHTML("TEXT/HTML")).toBe(true);
      expect(isHTML("Application/XHTML+XML")).toBe(true);
    });
  });

  describe("isJavaScript", () => {
    it("should detect application/javascript", () => {
      expect(isJavaScript("application/javascript")).toBe(true);
      expect(isJavaScript("application/javascript; charset=utf-8")).toBe(true);
    });

    it("should detect text/javascript", () => {
      expect(isJavaScript("text/javascript")).toBe(true);
    });

    it("should detect application/ecmascript", () => {
      expect(isJavaScript("application/ecmascript")).toBe(true);
    });

    it("should detect application/json (for API responses)", () => {
      expect(isJavaScript("application/json")).toBe(true);
    });

    it("should not detect other types", () => {
      expect(isJavaScript("text/html")).toBe(false);
      expect(isJavaScript("text/plain")).toBe(false);
      expect(isJavaScript("image/png")).toBe(false);
    });

    it("should be case-insensitive", () => {
      expect(isJavaScript("APPLICATION/JAVASCRIPT")).toBe(true);
      expect(isJavaScript("Application/ECMAScript")).toBe(true);
    });
  });

  describe("isJSON", () => {
    it("should detect application/json", () => {
      expect(isJSON("application/json")).toBe(true);
      expect(isJSON("application/json; charset=utf-8")).toBe(true);
    });

    it("should detect custom +json content types", () => {
      expect(isJSON("application/ld+json")).toBe(true);
      expect(isJSON("application/problem+json")).toBe(true);
    });

    it("should not detect non-JSON content types", () => {
      expect(isJSON("text/html")).toBe(false);
      expect(isJSON("application/javascript")).toBe(false);
    });
  });

  describe("shouldSaveResponse", () => {
    it("should save document resources with HTML content-type", () => {
      expect(shouldSaveResponse("document", "text/html")).toBe(true);
      expect(shouldSaveResponse("document", "application/xhtml+xml")).toBe(
        true
      );
    });

    it("should save script resources with JS content-type", () => {
      expect(shouldSaveResponse("script", "application/javascript")).toBe(true);
      expect(shouldSaveResponse("script", "text/javascript")).toBe(true);
      expect(shouldSaveResponse("script", "application/json")).toBe(true);
    });

    it("should not save document resources with non-HTML content-type", () => {
      expect(shouldSaveResponse("document", "application/json")).toBe(false);
      expect(shouldSaveResponse("document", "text/plain")).toBe(false);
    });

    it("should not save script resources with non-JS content-type", () => {
      expect(shouldSaveResponse("script", "text/html")).toBe(false);
      expect(shouldSaveResponse("script", "text/css")).toBe(false);
    });

    it("should not save other resource types", () => {
      expect(shouldSaveResponse("stylesheet", "text/css")).toBe(false);
      expect(shouldSaveResponse("image", "image/png")).toBe(false);
      expect(shouldSaveResponse("xhr", "application/json")).toBe(true);
      expect(shouldSaveResponse("fetch", "application/json")).toBe(true);
    });
  });
});
