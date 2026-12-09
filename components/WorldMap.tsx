"use client";

import { geoPath } from "d3-geo";
import type { FeatureCollection, Geometry } from "geojson";
import { useEffect, useId, useMemo, useRef, useState } from "react";

import type { IpInfo } from "@/lib/api";
import { createMapProjection, getMapCoordinates, updateMapSize } from "@/lib/map";

const MAP_CDN = "https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@v5.1.2/geojson/ne_110m_admin_0_countries.geojson";
const LOCAL_MAP = "/world-countries-110m.geojson";
const BOUNDARIES_CDN = "https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@v5.1.2/geojson/ne_50m_admin_1_states_provinces_lines.geojson";
const LOCAL_BOUNDARIES = "/world-admin1-lines-50m.geojson";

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

export default function WorldMap({
  data,
  loading,
  error,
}: {
  data: IpInfo | null;
  loading: boolean;
  error: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapId = useId();
  const [size, setSize] = useState({
    width: 1200, height: 800, screenWidth: 1200, screenHeight: 800, anchorHeight: 800, touch: false,
  });
  const [world, setWorld] = useState<FeatureCollection<Geometry> | null>(null);
  const [boundaries, setBoundaries] = useState<FeatureCollection<Geometry> | null>(null);
  const [mapError, setMapError] = useState(false);
  const [boundariesError, setBoundariesError] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const updateSize = (width: number, height: number) => {
      if (width <= 0 || height <= 0) return;
      const screenWidth = window.screen.width;
      const screenHeight = window.screen.height;
      const touch = window.matchMedia("(pointer: coarse)").matches;
      const visibleHeight = window.innerHeight;
      container.style.setProperty("--world-map-screen-height", `${screenHeight}px`);
      setSize((previous) => updateMapSize(previous, { width, height, screenWidth, screenHeight, touch }, visibleHeight));
    };
    const observer = new ResizeObserver(([entry]) => {
      updateSize(entry.contentRect.width, entry.contentRect.height);
    });
    const updateScreenSize = () => {
      const bounds = container.getBoundingClientRect();
      updateSize(bounds.width, bounds.height);
    };
    observer.observe(container);
    window.addEventListener("resize", updateScreenSize);
    window.screen.orientation?.addEventListener("change", updateScreenSize);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateScreenSize);
      window.screen.orientation?.removeEventListener("change", updateScreenSize);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const controllers: AbortController[] = [];
    const timers: number[] = [];

    async function loadLayer(cdn: string, local: string, geometryTypes: readonly string[]) {
      const cdnController = new AbortController();
      const localController = new AbortController();
      controllers.push(cdnController, localController);
      const timer = window.setTimeout(() => cdnController.abort(), 8000);
      timers.push(timer);
      try {
        return await fetchMap(cdn, cdnController.signal, geometryTypes);
      } catch (cdnError) {
        if (!active) throw cdnError;
        console.warn("CDN 地图加载失败，尝试本地地图。", cdnError);
        return await fetchMap(local, localController.signal, geometryTypes);
      } finally {
        window.clearTimeout(timer);
      }
    }

    void loadLayer(MAP_CDN, LOCAL_MAP, ["Polygon", "MultiPolygon"]).then(
      (map) => { if (active) setWorld(map); },
      (error) => {
        if (!active) return;
        console.error("地图加载失败。", error);
        setMapError(true);
      },
    );
    void loadLayer(BOUNDARIES_CDN, LOCAL_BOUNDARIES, ["LineString", "MultiLineString"]).then(
      (map) => { if (active) setBoundaries(map); },
      (error) => {
        if (!active) return;
        console.error("行政区边界加载失败。", error);
        setBoundariesError(true);
      },
    );
    return () => {
      active = false;
      timers.forEach((timer) => window.clearTimeout(timer));
      controllers.forEach((controller) => controller.abort());
    };
  }, []);

  const coordinates = useMemo(() => getMapCoordinates(data), [data]);
  const locating = loading || (!error && Boolean(coordinates) && !world && !mapError);
  const showMarker = !locating && Boolean(coordinates && world && !error);

  const map = useMemo(() => {
    const mapData = world;
    if (!mapData) return null;
    const createLayer = (position: [number, number] | null) => {
      const projection = createMapProjection(position, size.width, size.anchorHeight, {
        width: size.screenWidth,
        height: size.screenHeight,
      });
      const worldWidth = projection.scale() * 2 * Math.PI;
      const left = projection.translate()[0] - worldWidth / 2;
      const right = left + worldWidth;
      const first = Math.floor(-right / worldWidth);
      const last = Math.ceil((size.width - left) / worldWidth);
      return {
        path: geoPath(projection)(mapData),
        boundariesPath: boundaries ? geoPath(projection)(boundaries) : null,
        worldWidth,
        copies: Array.from({ length: last - first + 1 }, (_, index) => first + index),
      };
    };
    return {
      base: createLayer(null),
      result: showMarker && coordinates ? createLayer(coordinates) : null,
    };
  }, [world, boundaries, size, coordinates, showMarker]);
  const result = map?.result;

  const status = mapError
    ? "地图加载失败"
    : !loading && !error && world && !coordinates
      ? "暂无经纬度，无法显示位置"
      : boundariesError ? "行政区边界加载失败" : "";

  return (
    <div ref={containerRef} className="world-map pointer-events-none fixed inset-0 -z-10" aria-label="IP 地理位置地图">
      {map?.base.path && (
        <svg aria-hidden="true" className="absolute left-0 top-0" width={size.width} height={size.height} viewBox={`0 0 ${size.width} ${size.height}`}>
          <defs>
            <path id={mapId} d={map.base.path} />
            {map.base.boundariesPath && <path id={`${mapId}-boundaries`} d={map.base.boundariesPath} />}
            {result?.path && <path id={`${mapId}-result`} d={result.path} />}
            {result?.boundariesPath && <path id={`${mapId}-result-boundaries`} d={result.boundariesPath} />}
          </defs>
          {map.base.copies.map((copy) => (
            <g key={copy} transform={`translate(${copy * map.base.worldWidth}, 0)`}>
              <use href={`#${mapId}`} fill="#dfe4ea" stroke="#fff" strokeWidth="0.7" />
              {map.base.boundariesPath && <use href={`#${mapId}-boundaries`} fill="none" stroke="#b6c4d2" strokeWidth="0.6" />}
            </g>
          ))}
          {result?.path && (
            <g className="world-map-result">
              <rect width={size.width} height={size.height} fill="#f7f9fc" />
              {result.copies.map((copy) => (
                <g key={copy} transform={`translate(${copy * result.worldWidth}, 0)`}>
                  <use href={`#${mapId}-result`} fill="#dfe4ea" stroke="#fff" strokeWidth="0.7" />
                  {result.boundariesPath && <use href={`#${mapId}-result-boundaries`} fill="none" stroke="#b6c4d2" strokeWidth="0.6" />}
                </g>
              ))}
            </g>
          )}
        </svg>
      )}
      <div className={`world-map-radar${locating ? " is-active" : ""}`} style={{ top: size.anchorHeight / 2 }} aria-hidden="true">
        <span /><span /><span />
      </div>
      <div className={`world-map-marker${showMarker ? " is-visible" : ""}`} style={{ top: size.anchorHeight / 2 }} aria-hidden="true">
        <span className="world-map-marker-pulse" />
        <span className="world-map-marker-pulse" />
        <span className="world-map-marker-pulse" />
        <svg viewBox="0 0 16 16" className="world-map-marker-icon">
          <circle cx="8" cy="8" r="5" />
          <path d="M8 -1v5 M8 12v5 M-1 8h5 M12 8h5" />
          <circle cx="8" cy="8" r="1" />
        </svg>
      </div>
      {locating && <span role="status" className="sr-only">正在定位</span>}
      {status && <div role="status" className="world-map-status" style={{ top: size.anchorHeight / 2 + 24 }}>{status}</div>}
    </div>
  );
}
