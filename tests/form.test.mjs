import { test } from "node:test";
import assert from "node:assert/strict";
import { submitRequest, FORM_ENDPOINT } from "../js/form.js";

test("no endpoint configured: nothing is sent and the caller is told why", async () => {
  assert.equal(FORM_ENDPOINT, "");
  const originalFetch = globalThis.fetch;
  let called = false;
  globalThis.fetch = async () => { called = true; return { ok: true }; };
  try {
    const r = await submitRequest({ name: "Анна" });
    assert.deepEqual(r, { ok: false, reason: "no-endpoint" });
    assert.equal(called, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
