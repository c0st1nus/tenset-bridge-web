import { test } from "node:test";
import assert from "node:assert/strict";
import { validateRequest } from "../js/validate.mjs";

const good = {
  name: "Анна", phone: "+7 (701) 123-45-67",
  from: "Алматы", to: "Астана",
  cargoType: "", transport: "road", comment: "",
};

test("valid request passes", () => {
  assert.deepEqual(validateRequest(good), { ok: true, errors: {} });
});

test("required fields must not be blank", () => {
  const r = validateRequest({ ...good, name: "   ", from: "" });
  assert.equal(r.ok, false);
  assert.ok(r.errors.name);
  assert.ok(r.errors.from);
});

test("phone with letters or too few digits is rejected", () => {
  assert.ok(validateRequest({ ...good, phone: "abc" }).errors.phone);
  assert.ok(validateRequest({ ...good, phone: "123" }).errors.phone);
});

test("transport must be road, rail or empty", () => {
  assert.ok(validateRequest({ ...good, transport: "sea" }).errors.transport);
  assert.equal(validateRequest({ ...good, transport: "" }).ok, true);
});

test("phone made only of separators is rejected", () => {
  for (const phone of ["---", "+", "( )", " - "]) {
    assert.ok(validateRequest({ ...good, phone }).errors.phone, phone);
  }
});
