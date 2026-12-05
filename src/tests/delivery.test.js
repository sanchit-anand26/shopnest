import { describe, it, expect } from "vitest";
import { checkPincode } from "../utils/pincode.js";
import { codBlockReason, deliveryInfo, optionsForZone, COD_LIMIT } from "../utils/delivery.js";
import { paymentLabel, trackingEvents, validTrackingId, withEvent } from "../utils/shipment.js";

describe("checkPincode", () => {
  it("validates format", () => {
    expect(checkPincode("12345").valid).toBe(false);
    expect(checkPincode("012345").valid).toBe(false);
  });
  it("classifies zones and blocks unserviceable PINs", () => {
    expect(checkPincode("560001").zone).toBe("metro");
    expect(checkPincode("302001").zone).toBe("regional");
    expect(checkPincode("790001").zone).toBe("remote");
    expect(checkPincode("900001").serviceable).toBe(false);
  });
});

describe("optionsForZone", () => {
  it("uses the zone's day ranges", () => {
    const [standard, express] = optionsForZone("metro");
    expect([standard.minDays, standard.maxDays]).toEqual([2, 4]);
    expect([express.minDays, express.maxDays]).toEqual([1, 2]);
  });
  it("disables express in remote areas", () => {
    const [standard, express] = optionsForZone("remote");
    expect(standard.available).toBe(true);
    expect(express.available).toBe(false);
  });
});

describe("codBlockReason", () => {
  it("allows COD in normal zones under the limit", () => {
    expect(codBlockReason(checkPincode("411001"), 999)).toBe(null);
  });
  it("blocks COD in remote zones and above the limit", () => {
    expect(codBlockReason(checkPincode("790001"), 999) !== null).toBe(true);
    expect(codBlockReason(checkPincode("411001"), COD_LIMIT + 1) !== null).toBe(true);
    expect(codBlockReason(checkPincode("411001"), COD_LIMIT)).toBe(null);
  });
});

describe("deliveryInfo with zones", () => {
  it("uses stored day ranges for API orders", () => {
    const info = deliveryInfo({ date: "2026-11-30T00:00:00", delivery: { id: "standard", minDays: 7, maxDays: 10 } });
    expect(info.label).toBe("Standard delivery");
    expect(info.estimate.includes("–")).toBe(true);
  });
});

describe("shipment helpers", () => {
  it("validates tracking ids", () => {
    expect(validTrackingId("DL1234567")).toBe(true);
    expect(validTrackingId("a b")).toBe(false);
    expect(validTrackingId("123")).toBe(false);
  });
  it("adds events without mutating the order", () => {
    const o = { status: "Packed", date: "2026-11-30T00:00:00" };
    const n = withEvent(o, "Shipped", "note");
    expect(o.events).toBe(undefined);
    expect(n.events.length).toBe(1);
    expect(n.events[0].note).toBe("note");
  });
  it("lists history newest first, with a fallback for old orders", () => {
    const o = { status: "Shipped", date: "2026-11-30T00:00:00", events: [{ status: "Placed", date: "a" }, { status: "Shipped", date: "b" }] };
    expect(trackingEvents(o)[0].status).toBe("Shipped");
    expect(trackingEvents({ status: "Placed", date: "d" }).length).toBe(1);
  });
  it("labels payment states", () => {
    expect(paymentLabel({ paymentStatus: "Paid" })).toBe("Paid ✓");
    expect(paymentLabel({})).toBe(null);
  });
});
