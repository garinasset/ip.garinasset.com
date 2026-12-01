import { geoEquirectangular } from "d3-geo";

type Coordinates = [longitude: number, latitude: number];

export type MapSize = {
  width: number;
  height: number;
  screenWidth: number;
  screenHeight: number;
  anchorHeight: number;
  touch: boolean;
};

export function updateMapSize(previous: MapSize, next: Omit<MapSize, "anchorHeight">, visibleHeight: number): MapSize {
  const screenChanged = previous.width !== next.width || previous.screenWidth !== next.screenWidth
    || previous.screenHeight !== next.screenHeight || previous.touch !== next.touch;
  const anchorHeight = next.touch ? (screenChanged ? visibleHeight : previous.anchorHeight) : next.height;
  if (!screenChanged && previous.height === next.height && previous.anchorHeight === anchorHeight) {
    return previous;
  }
  return { ...next, anchorHeight };
}

export function getMapCoordinates(data: {
  longitude?: number | null;
  latitude?: number | null;
} | null): Coordinates | null {
  const longitude = data?.longitude;
  const latitude = data?.latitude;
  if (typeof longitude !== "number" || !Number.isFinite(longitude) || Math.abs(longitude) > 180
    || typeof latitude !== "number" || !Number.isFinite(latitude) || Math.abs(latitude) > 90) {
    return null;
  }
  return [longitude, latitude];
}

export function createMapProjection(
  coordinates: Coordinates | null,
  width: number,
  height: number,
  screen: { width: number; height: number } = { width, height },
) {
  const [longitude, latitude] = coordinates ?? [0, 0];
  const scale = Math.max(screen.width / (2 * Math.PI), screen.height / Math.PI);
  return geoEquirectangular()
    .rotate([-longitude, -latitude])
    .scale(scale)
    .translate([width / 2, height / 2]);
}
