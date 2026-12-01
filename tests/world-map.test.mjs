import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { geoContains, geoPath } from "d3-geo";
import { createMapProjection, getMapCoordinates, updateMapSize } from "../lib/map.ts";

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

test("resizing a window within the screen keeps the map scale and location centered", () => {
  for (const screen of [{ width: 1920, height: 1080 }, { width: 390, height: 844 }]) {
    for (const coordinates of [[116.4, 39.9], [0, 0], [180, -90]]) {
      const full = createMapProjection(coordinates, screen.width, screen.height, screen);
      const width = screen.width / 2;
      const height = screen.height / 2;
      const smaller = createMapProjection(coordinates, width, height, screen);
      assert.equal(smaller.scale(), full.scale());
      const [x, y] = smaller(coordinates);
      assert.ok(Math.abs(x - width / 2) < 1e-8);
      assert.ok(Math.abs(y - height / 2) < 1e-8);
      const [fullX, fullY] = full([0, 0]);
      const [smallX, smallY] = smaller([0, 0]);
      assert.ok(Math.abs(fullX - screen.width / 2 - (smallX - width / 2)) < 1e-8);
      assert.ok(Math.abs(fullY - screen.height / 2 - (smallY - height / 2)) < 1e-8);
    }
  }
});

test("a viewport larger than the reported screen does not change the map scale", () => {
  const screen = { width: 1280, height: 720 };
  const full = createMapProjection([0, 0], screen.width, screen.height, screen);
  const larger = createMapProjection([0, 0], 2400, 1600, screen);
  assert.equal(larger.scale(), full.scale());
  assert.deepEqual(larger([0, 0]), [1200, 800]);
});

test("touch viewport height changes keep the anchor until the screen orientation changes", () => {
  const previous = { width: 390, height: 960, screenWidth: 390, screenHeight: 960, anchorHeight: 760, touch: true };
  const withToolbarHidden = { width: 390, height: 960, screenWidth: 390, screenHeight: 960, touch: true };
  assert.equal(updateMapSize(previous, withToolbarHidden, 844).anchorHeight, 760);
  const rotated = { width: 760, height: 390, screenWidth: 960, screenHeight: 390, touch: true };
  assert.equal(updateMapSize(previous, rotated, 390).anchorHeight, 390);
});

test("desktop resizing updates the anchor to the new window center", () => {
  const previous = { width: 1200, height: 800, screenWidth: 1920, screenHeight: 1080, anchorHeight: 800, touch: false };
  const resized = { width: 1200, height: 600, screenWidth: 1920, screenHeight: 1080, touch: false };
  assert.equal(updateMapSize(previous, resized, 600).anchorHeight, 600);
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
