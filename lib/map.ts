import { geoEquirectangular } from "d3-geo";

type Coordinates = [longitude: number, latitude: number];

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

export function createMapProjection(coordinates: Coordinates | null, width: number, height: number) {
  const [longitude, latitude] = coordinates ?? [0, 0];
  const scale = Math.max(width / (2 * Math.PI), height / Math.PI);
  return geoEquirectangular()
    .rotate([-longitude, -latitude])
    .scale(scale)
    .translate([width / 2, height / 2]);
}
