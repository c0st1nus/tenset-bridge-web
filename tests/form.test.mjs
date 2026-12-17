import { test } from "node:test";
import assert from "node:assert/strict";
import { submitRequest, FORM_ENDPOINT } from "../js/form.js";
import { buildLead, leadKind, isBot } from "../js/lead.mjs";

const context = { page: "https://example.test/?utm_source=ya", search: "?utm_source=ya&utm_campaign=spring" };
const filled = { name: " Анна ", phone: "+7 700 000 00 00", from: "Алматы", to: "Москва", cargoType: "container",
  transport: "rail", comment: "Срочно" };

async function withFetch(impl, fn) {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => { calls.push({ url, init }); return impl(url, init); };
  try {
    return await fn(calls);
  } finally {
    globalThis.fetch = originalFetch;
  }
}

test("the form posts to our own proxy, not to the CRM", () => {
  assert.equal(FORM_ENDPOINT, "/lead");
});

test("no endpoint configured: nothing is sent and the caller is told why", async () => {
  await withFetch(async () => ({ ok: true }), async (calls) => {
    const r = await submitRequest({ name: "Анна" }, { endpoint: "", context });
    assert.deepEqual(r, { ok: false, reason: "no-endpoint" });
    assert.equal(calls.length, 0);
  });
});

test("rail request goes to /rail with a JSON lead", async () => {
  await withFetch(async () => ({ ok: true, status: 202 }), async (calls) => {
    const r = await submitRequest(filled, { endpoint: "/lead", context });
    assert.deepEqual(r, { ok: true });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, "/lead/rail");
    assert.equal(calls[0].init.method, "POST");
    assert.equal(calls[0].init.headers["Content-Type"], "application/json");
    const body = JSON.parse(calls[0].init.body);
    assert.equal(body.name, "Анна");
    assert.equal(body.cargo, "Контейнер");
    assert.equal(body.transport, "rail");
    assert.equal(body.utm_source, "ya");
    assert.equal(body.utm_campaign, "spring");
  });
});

test("road or unspecified transport goes to /auto", async () => {
  await withFetch(async () => ({ ok: true, status: 202 }), async (calls) => {
    await submitRequest({ ...filled, transport: "road" }, { endpoint: "/lead", context });
    await submitRequest({ ...filled, transport: "" }, { endpoint: "/lead", context });
    assert.deepEqual(calls.map((c) => c.url), ["/lead/auto", "/lead/auto"]);
  });
});

test("honeypot filled: the bot is thanked and nothing is sent", async () => {
  await withFetch(async () => ({ ok: true }), async (calls) => {
    const r = await submitRequest({ ...filled, website: "http://spam" }, { endpoint: "/lead", context });
    assert.deepEqual(r, { ok: true });
    assert.equal(calls.length, 0);
  });
});

test("CRM errors and network failures are reported, rate limit separately", async () => {
  await withFetch(async () => ({ ok: false, status: 502 }), async () => {
    assert.deepEqual(await submitRequest(filled, { endpoint: "/lead", context }), { ok: false, reason: "network" });
  });
  await withFetch(async () => ({ ok: false, status: 429 }), async () => {
    assert.deepEqual(await submitRequest(filled, { endpoint: "/lead", context }), { ok: false, reason: "busy" });
  });
  await withFetch(async () => { throw new TypeError("offline"); }, async () => {
    assert.deepEqual(await submitRequest(filled, { endpoint: "/lead", context }), { ok: false, reason: "network" });
  });
});

test("buildLead trims, clips long values and drops unknown cargo codes", () => {
  const lead = buildLead({ name: "x".repeat(500), phone: "1", from: "a", to: "b", cargoType: "<script>",
    comment: "c".repeat(5000) }, {});
  assert.equal(lead.name.length, 200);
  assert.equal(lead.comment.length, 2000);
  assert.equal(lead.cargo, "");
  assert.equal(lead.transport, "auto");
  assert.equal(lead.utm_source, "");
  assert.equal("website" in lead, false);
});

test("leadKind and isBot", () => {
  assert.equal(leadKind({ transport: "rail" }), "rail");
  assert.equal(leadKind({ transport: "road" }), "auto");
  assert.equal(isBot({ website: "" }), false);
  assert.equal(isBot({ website: "x" }), true);
});
