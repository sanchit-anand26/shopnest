import test from "node:test";
import assert from "node:assert/strict";
import { checkPincode } from "../src/lib/pincode.js";

test("rejects malformed PIN codes", () => {
  for (const bad of ["", "12345", "1234567", "abcdef", "012345", null, undefined]) assert.equal(checkPincode(bad).valid, false, String(bad));
});

test("classifies zones", () => {
  assert.equal(checkPincode("110001").zone, "metro");
  assert.equal(checkPincode("411001").zone, "metro");
  assert.equal(checkPincode("302001").zone, "regional");
  assert.equal(checkPincode("790001").zone, "remote");
  assert.equal(checkPincode("190001").zone, "remote");
});

test("remote areas: slower, no express, no COD", () => {
  const r = checkPincode("790001");
  assert.equal(r.expressAvailable, false);
  assert.equal(r.cod, false);
  assert.ok(r.standard[0] > checkPincode("110001").standard[0]);
});

test("9xxxxx PIN codes are not serviceable", () => {
  const r = checkPincode("900001");
  assert.equal(r.valid, true);
  assert.equal(r.serviceable, false);
});
