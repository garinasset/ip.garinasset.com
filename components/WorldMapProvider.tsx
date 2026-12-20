"use client";

import type { FeatureCollection, Geometry } from "geojson";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import { loadMapLayer } from "@/lib/map-data";

const MAP_CDN = "https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@v5.1.2/geojson/ne_110m_admin_0_countries.geojson";
const LOCAL_MAP = "/world-countries-110m.geojson";
const BOUNDARIES_CDN = "https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@v5.1.2/geojson/ne_50m_admin_1_states_provinces_lines.geojson";
const LOCAL_BOUNDARIES = "/world-admin1-lines-50m.geojson";
const WORLD_GEOMETRY = ["Polygon", "MultiPolygon"];
const BOUNDARY_GEOMETRY = ["LineString", "MultiLineString"];

function useMapLayer(cdn: string, local: string, geometryTypes: readonly string[], errorMessage: string) {
  const [data, setData] = useState<FeatureCollection<Geometry> | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    if (error) {
      setError(false);
      setAttempt((previous) => previous + 1);
    }
  }, [error]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    void loadMapLayer(cdn, local, geometryTypes, controller.signal).then(
      (map) => { if (active) setData(map); },
      (loadError) => {
        if (!active) return;
        console.error(errorMessage, loadError);
        setError(true);
      },
    );
    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt, cdn, local, geometryTypes, errorMessage]);

  return { data, error, retry };
}

type WorldMapState = {
  world: FeatureCollection<Geometry> | null;
  boundaries: FeatureCollection<Geometry> | null;
  mapError: boolean;
  boundariesError: boolean;
  retryFailed: () => void;
};

const WorldMapContext = createContext<WorldMapState | null>(null);

export function WorldMapProvider({ children }: { children: ReactNode }) {
  const world = useMapLayer(MAP_CDN, LOCAL_MAP, WORLD_GEOMETRY, "地图加载失败。");
  const boundaries = useMapLayer(BOUNDARIES_CDN, LOCAL_BOUNDARIES, BOUNDARY_GEOMETRY, "行政区边界加载失败。");
  const { retry: retryWorld } = world;
  const { retry: retryBoundaries } = boundaries;
  const retryFailed = useCallback(() => {
    retryWorld();
    retryBoundaries();
  }, [retryWorld, retryBoundaries]);

  return (
    <WorldMapContext.Provider value={{
      world: world.data,
      boundaries: boundaries.data,
      mapError: world.error,
      boundariesError: boundaries.error,
      retryFailed,
    }}>
      {children}
    </WorldMapContext.Provider>
  );
}

export function useWorldMap() {
  const state = useContext(WorldMapContext);
  if (!state) throw new Error("WorldMapProvider is missing");
  return state;
}
