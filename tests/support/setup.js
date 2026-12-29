import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, expect } from "vitest";
import { server, takeUnknownRequests } from "./server";

// Browser features the UI components use and jsdom doesn't have
window.matchMedia ??= (query) => ({
  matches: false,
  media: query,
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
});
window.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
Element.prototype.scrollIntoView ??= () => {};
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.setPointerCapture ??= () => {};
Element.prototype.releasePointerCapture ??= () => {};
// The article editor measures text, which jsdom can't lay out
Range.prototype.getClientRects ??= () => [];
Range.prototype.getBoundingClientRect ??= () => new DOMRect(0, 0, 0, 0);

// jsdom has no layout, so every click would hit the editor's resize handle,
// which then keeps the clicked field from getting the focus
const getBoundingClientRect = Element.prototype.getBoundingClientRect;
Element.prototype.getBoundingClientRect = function () {
  return this.hasAttribute("data-panel-resize-handle-id")
    ? new DOMRect(-1000, -1000, 1, 1)
    : getBoundingClientRect.call(this);
};

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));

afterEach(async () => {
  // Let requests that were just sent reach the fake API
  await new Promise((resolve) => setTimeout(resolve));
  cleanup();
  server.resetHandlers();
  localStorage.clear();
  expect(takeUnknownRequests(), "requests the fake API doesn't know").toEqual(
    [],
  );
});

afterAll(() => server.close());
