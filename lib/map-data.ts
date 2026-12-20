import type { FeatureCollection, Geometry } from "geojson";

function isMapData(value: unknown, geometryTypes: readonly string[]): value is FeatureCollection<Geometry> {
  if (!value || typeof value !== "object" || !("type" in value) || value.type !== "FeatureCollection"
    || !("features" in value) || !Array.isArray(value.features)) {
    return false;
  }
  return value.features.length > 0 && value.features.every((feature: unknown) =>
    typeof feature === "object" && feature !== null && "type" in feature
    && feature.type === "Feature" && "geometry" in feature
    && typeof feature.geometry === "object" && feature.geometry !== null
    && "type" in feature.geometry && "coordinates" in feature.geometry
    && typeof feature.geometry.type === "string" && geometryTypes.includes(feature.geometry.type)
    && Array.isArray(feature.geometry.coordinates),
  );
}

async function fetchMap(url: string, signal: AbortSignal, geometryTypes: readonly string[]) {
  const response = await fetch(url, {
    signal,
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  if (!response.ok) throw new Error(`地图请求失败: HTTP ${response.status}`);
  const data: unknown = await response.json();
  if (!isMapData(data, geometryTypes)) throw new Error("地图数据格式无效");
  return data;
}

export async function loadMapLayer(
  cdn: string,
  local: string,
  geometryTypes: readonly string[],
  signal: AbortSignal,
) {
  if (signal.aborted) throw signal.reason;

  const cdnController = new AbortController();
  const localController = new AbortController();
  const cancel = () => {
    cdnController.abort(signal.reason);
    localController.abort(signal.reason);
  };
  signal.addEventListener("abort", cancel, { once: true });
  const timer = setTimeout(() => cdnController.abort(), 8000);
  let finished = false;

  async function loadSource(url: string, sourceSignal: AbortSignal) {
    try {
      return await fetchMap(url, sourceSignal, geometryTypes);
    } catch (error) {
      if (!finished && !signal.aborted) console.warn(`地图数据源加载失败: ${url}`, error);
      throw error;
    }
  }

  try {
    return await Promise.any([
      loadSource(cdn, cdnController.signal),
      loadSource(local, localController.signal),
    ]);
  } finally {
    finished = true;
    clearTimeout(timer);
    signal.removeEventListener("abort", cancel);
    cdnController.abort();
    localController.abort();
  }
}
