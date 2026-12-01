import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { geoContains, geoPath } from "d3-geo";
import { createMapProjection, getMapCoordinates } from "../lib/map.ts";

test("valid coordinates, including zero and the poles, project to the center", () => {
  for (const [width, height] of [[1200, 800], [375, 812], [2400, 300]]) {
    for (const [longitude, latitude] of [[116.4, 39.9], [-122.4, 37.8], [0, 0], [180, -90], [-180, 90], [45, 90], [-60, -90]]) {
      const coordinates = getMapCoordinates({ longitude, latitude });
      assert.deepEqual(coordinates, [longitude, latitude]);
      const point = createMapProjection(coordinates, width, height)(coordinates);
      assert.ok(point);
      assert.ok(Math.abs(point[0] - width / 2) < 1e-8);
      assert.ok(Math.abs(point[1] - height / 2) < 1e-8);
    }
  }
});

test("missing and invalid coordinates do not create a position", () => {
  for (const value of [
    null,
    { latitude: null, longitude: 0 },
    { latitude: 0 },
    { latitude: 91, longitude: 0 },
    { latitude: 0, longitude: -181 },
    { latitude: NaN, longitude: 0 },
  ]) {
    assert.equal(getMapCoordinates(value), null);
  }
});

test("locations across the date line remain adjacent", () => {
  const projection = createMapProjection([179, 0], 1200, 800);
  const [center] = projection([179, 0]);
  const [acrossDateLine] = projection([-179, 0]);
  assert.ok(Math.abs(acrossDateLine - center - projection.scale() * 2 * Math.PI / 180) < 1e-8);
});

test("rotated map covers the viewport even at the poles", () => {
  for (const [width, height] of [[1200, 800], [375, 812], [2400, 300]]) {
    for (const latitude of [-90, -40, 0, 40, 90]) {
      const projection = createMapProjection([116, latitude], width, height);
      assert.ok(projection.scale() * 2 * Math.PI >= width - 1e-8);
      assert.ok(projection.scale() * Math.PI >= height - 1e-8);
    }
  }
});

test("local Natural Earth fallback contains Beijing in China", async () => {
  const world = JSON.parse(await readFile(new URL("../public/world-countries-110m.geojson", import.meta.url), "utf8"));
  const china = world.features.find((feature) => feature.properties.ADMIN === "China");
  assert.ok(china);
  assert.equal(geoContains(china, [116.4, 39.9]), true);
});

test("local administrative boundaries include China and render on the rotated map", async () => {
  const boundaries = JSON.parse(await readFile(new URL("../public/world-admin1-lines-50m.geojson", import.meta.url), "utf8"));
  const china = boundaries.features.filter((feature) => feature.properties.ADM0_A3 === "CHN");
  assert.ok(china.length > 0);
  assert.ok(china.every((feature) => ["LineString", "MultiLineString"].includes(feature.geometry.type)));
  const path = geoPath(createMapProjection([116.4, 39.9], 1200, 800))({
    type: "FeatureCollection",
    features: china,
  });
  assert.ok(path);
  assert.doesNotMatch(path, /NaN|Infinity/);
});
