import assert from "node:assert/strict";
import test from "node:test";

import { loadMapLayer } from "../lib/map-data.ts";

const cdn = "https://example.test/map.geojson";
const local = "/map.geojson";
const geometryTypes = ["Polygon"];

function mapData(source) {
  return {
    type: "FeatureCollection",
    features: [{ type: "Feature", properties: { source }, geometry: { type: "Polygon", coordinates: [] } }],
  };
}

function mockRequests(t) {
  const requests = new Map();
  t.mock.method(globalThis, "fetch", (url, options) => new Promise((resolve, reject) => {
    requests.set(url, { resolve, signal: options.signal });
    options.signal.addEventListener("abort", () => reject(options.signal.reason), { once: true });
  }));
  return requests;
}

for (const winner of [cdn, local]) {
  test(`first valid map response wins: ${winner}`, async (t) => {
    const requests = mockRequests(t);
    const warnings = t.mock.method(console, "warn", () => {});
    const loading = loadMapLayer(cdn, local, geometryTypes, new AbortController().signal);
    assert.equal(requests.size, 2);

    requests.get(winner).resolve(Response.json(mapData(winner)));
    assert.deepEqual(await loading, mapData(winner));
    assert.equal(requests.get(winner === cdn ? local : cdn).signal.aborted, true);
    assert.equal(warnings.mock.callCount(), 0);
  });
}

test("an invalid first response does not prevent the other source from winning", async (t) => {
  const requests = mockRequests(t);
  const warnings = t.mock.method(console, "warn", () => {});
  const loading = loadMapLayer(cdn, local, geometryTypes, new AbortController().signal);

  requests.get(cdn).resolve(Response.json({ type: "FeatureCollection", features: [] }));
  await new Promise(setImmediate);
  requests.get(local).resolve(Response.json(mapData("local")));
  assert.deepEqual(await loading, mapData("local"));
  assert.equal(warnings.mock.callCount(), 1);
});

test("both failed sources report an error", async (t) => {
  const requests = mockRequests(t);
  t.mock.method(console, "warn", () => {});
  const loading = loadMapLayer(cdn, local, geometryTypes, new AbortController().signal);

  requests.get(cdn).resolve(new Response("not found", { status: 404 }));
  requests.get(local).resolve(new Response("unavailable", { status: 503 }));
  await assert.rejects(loading, (error) =>
    error instanceof AggregateError && error.errors.length === 2
    && error.errors.some((cause) => cause.message.includes("404"))
    && error.errors.some((cause) => cause.message.includes("503")));
});

test("cancelling the layer aborts both requests", async (t) => {
  const requests = mockRequests(t);
  const warnings = t.mock.method(console, "warn", () => {});
  const controller = new AbortController();
  const loading = loadMapLayer(cdn, local, geometryTypes, controller.signal);

  controller.abort();
  await assert.rejects(loading);
  assert.equal(requests.get(cdn).signal.aborted, true);
  assert.equal(requests.get(local).signal.aborted, true);
  assert.equal(warnings.mock.callCount(), 0);
});
