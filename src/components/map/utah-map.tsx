"use client";

import * as React from "react";
import Map, {
  Source,
  Layer,
  NavigationControl,
  type MapRef,
  type LayerProps,
  type MapMouseEvent,
} from "react-map-gl/mapbox";
import "mapbox-gl/dist/mapbox-gl.css";
import { SECTOR_COLORS, type Startup } from "@/lib/startup";

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN!;

type Props = {
  startups: Startup[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
};

const UTAH_CENTER = { latitude: 39.6, longitude: -111.5, zoom: 6.4 };
const WASATCH_CLOSEUP = { latitude: 40.55, longitude: -111.8, zoom: 9.2 };

function domainOf(website: string | null): string | null {
  if (!website) return null;
  return (
    website
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split("/")[0]
      .trim()
      .toLowerCase() || null
  );
}

function logoIconId(s: Startup): string {
  return `logo-${s.id}`;
}

export function UtahMap({ startups, selectedId, onSelect }: Props) {
  const mapRef = React.useRef<MapRef | null>(null);
  const [mapLoaded, setMapLoaded] = React.useState(false);
  const loadedIconsRef = React.useRef<Set<string>>(new Set());
  // Bumping this state value forces the symbol layer to re-evaluate
  // icon-image after we've registered new icons with the map.
  const [, forceRepaint] = React.useReducer((n: number) => n + 1, 0);

  /**
   * Load each startup's favicon (Google Favicon API) into the Mapbox image
   * registry. Once loaded, the symbol layer can reference it via
   * `icon-image`. Done lazily after map's "load" event.
   */
  React.useEffect(() => {
    if (!mapLoaded) return;
    const map = mapRef.current?.getMap();
    if (!map) return;

    let cancelled = false;
    async function loadIcons() {
      // Use Mapbox's loadImage which goes through its own CORS-aware fetch
      const loadImg = (url: string) =>
        new Promise<ImageBitmap | HTMLImageElement | null>((resolve) => {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = url;
        });

      for (const s of startups) {
        if (cancelled) return;
        const id = logoIconId(s);
        if (loadedIconsRef.current.has(id)) continue;
        const domain = domainOf(s.website);
        if (!domain) continue;

        const url = `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;
        const img = await loadImg(url);
        if (!img || cancelled) continue;
        try {
          if (!map!.hasImage(id)) {
            map!.addImage(id, img as HTMLImageElement, { pixelRatio: 2 });
          }
          loadedIconsRef.current.add(id);
          forceRepaint();
        } catch {
          // ignore
        }
      }
    }
    loadIcons();
    return () => {
      cancelled = true;
    };
  }, [mapLoaded, startups]);

  // Convert startups into GeoJSON for the Mapbox cluster source
  const geojson = React.useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features: startups.map((s) => {
        const domain = domainOf(s.website);
        return {
          type: "Feature" as const,
          properties: {
            id: s.id,
            name: s.name,
            sector: s.sector,
            color: SECTOR_COLORS[s.sector],
            isHiring: s.is_hiring,
            isSelected: s.id === selectedId,
            iconId: domain ? logoIconId(s) : "",
          },
          geometry: {
            type: "Point" as const,
            coordinates: [s.lng, s.lat],
          },
        };
      }),
    }),
    [startups, selectedId]
  );

  // When selectedId changes from outside (e.g., URL deep link), fly to it.
  React.useEffect(() => {
    if (!selectedId) return;
    const s = startups.find((x) => x.id === selectedId);
    if (!s) return;
    mapRef.current?.flyTo({
      center: [s.lng, s.lat],
      zoom: 12,
      duration: 1200,
      easing: easeOutCubic,
    });
  }, [selectedId, startups]);

  const handleClick = React.useCallback(
    (e: MapMouseEvent) => {
      const map = mapRef.current?.getMap();
      if (!map) return;

      const features = map.queryRenderedFeatures(e.point, {
        layers: ["clusters", "unclustered-point", "logo-symbol", "fallback-point"],
      });
      if (!features.length) {
        onSelect(null);
        return;
      }
      const f = features[0];
      if (f.layer?.id === "clusters") {
        const clusterId = f.properties?.cluster_id as number;
        const source = map.getSource("startups") as unknown as {
          getClusterExpansionZoom: (
            id: number,
            cb: (err: Error | null, zoom?: number) => void
          ) => void;
        };
        source.getClusterExpansionZoom(clusterId, (err, zoom) => {
          if (err || zoom === undefined) return;
          const [lng, lat] = (f.geometry as GeoJSON.Point).coordinates;
          mapRef.current?.flyTo({
            center: [lng, lat],
            zoom: Math.min(zoom + 0.5, 13),
            duration: 700,
            easing: easeOutCubic,
          });
        });
      } else {
        const id = f.properties?.id as string;
        onSelect(id ?? null);
      }
    },
    [onSelect]
  );

  return (
    <Map
      ref={mapRef}
      mapboxAccessToken={MAPBOX_TOKEN}
      mapStyle="mapbox://styles/mapbox/dark-v11"
      initialViewState={UTAH_CENTER}
      style={{ width: "100%", height: "100%" }}
      interactiveLayerIds={[
        "clusters",
        "unclustered-point",
        "logo-symbol",
        "fallback-point",
      ]}
      onClick={handleClick}
      onLoad={() => {
        setMapLoaded(true);
        // Pleasant introductory zoom: start statewide, then settle on the
        // Wasatch Front (where ~90% of startups are).
        setTimeout(() => {
          mapRef.current?.flyTo({
            ...WASATCH_CLOSEUP_FLY,
            duration: 2400,
            easing: easeOutCubic,
          });
        }, 350);
      }}
    >
      <NavigationControl position="top-right" showCompass={false} />

      <Source
        id="startups"
        type="geojson"
        data={geojson}
        cluster
        clusterMaxZoom={11}
        clusterRadius={42}
      >
        <Layer {...clusterCircleLayer} />
        <Layer {...clusterCountLayer} />
        <Layer {...hiringHaloLayer} />
        <Layer {...sectorRingLayer} />
        <Layer {...logoSymbolLayer} />
        <Layer {...fallbackPointLayer} />
        <Layer {...selectedRingLayer} />
      </Source>
    </Map>
  );
}

const WASATCH_CLOSEUP_FLY = {
  center: [WASATCH_CLOSEUP.longitude, WASATCH_CLOSEUP.latitude] as [number, number],
  zoom: WASATCH_CLOSEUP.zoom,
};

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

const clusterCircleLayer: LayerProps = {
  id: "clusters",
  type: "circle",
  source: "startups",
  filter: ["has", "point_count"],
  paint: {
    "circle-color": "#00A24C",
    "circle-opacity": 0.9,
    "circle-radius": [
      "step",
      ["get", "point_count"],
      18,
      10, 24,
      30, 32,
      80, 42,
    ],
    "circle-stroke-width": 2,
    "circle-stroke-color": "#0A192E",
  },
};

const clusterCountLayer: LayerProps = {
  id: "cluster-count",
  type: "symbol",
  source: "startups",
  filter: ["has", "point_count"],
  layout: {
    "text-field": "{point_count_abbreviated}",
    "text-font": ["DIN Pro Bold", "Arial Unicode MS Bold"],
    "text-size": 13,
  },
  paint: {
    "text-color": "#FFFFFF",
  },
};

// Sector-colored RING (sits behind the logo symbol). Rendered for every
// unclustered point regardless of whether the logo loaded.
const sectorRingLayer: LayerProps = {
  id: "unclustered-point",
  type: "circle",
  source: "startups",
  filter: ["!", ["has", "point_count"]],
  paint: {
    // White interior so the favicon (which often has a white bg) blends in
    "circle-color": "#FFFFFF",
    "circle-radius": [
      "interpolate",
      ["linear"],
      ["zoom"],
      6, 3.5,
      8, 6,
      11, 9,
      14, 13,
    ],
    "circle-stroke-width": [
      "interpolate",
      ["linear"],
      ["zoom"],
      6, 1.2,
      11, 2.4,
      14, 3,
    ],
    "circle-stroke-color": ["get", "color"],
    "circle-opacity": 1,
  },
};

// Logo symbol layer — references the per-startup iconId. If the icon
// hasn't loaded yet, Mapbox silently renders nothing (the ring fills the gap).
const logoSymbolLayer: LayerProps = {
  id: "logo-symbol",
  type: "symbol",
  source: "startups",
  filter: ["all", ["!", ["has", "point_count"]], ["!=", ["get", "iconId"], ""]],
  layout: {
    "icon-image": ["get", "iconId"],
    "icon-size": [
      "interpolate",
      ["linear"],
      ["zoom"],
      6, 0.12,
      8, 0.18,
      11, 0.28,
      14, 0.4,
    ],
    "icon-allow-overlap": true,
    "icon-ignore-placement": true,
  },
};

// Fallback dot for startups with no website domain
const fallbackPointLayer: LayerProps = {
  id: "fallback-point",
  type: "circle",
  source: "startups",
  filter: ["all", ["!", ["has", "point_count"]], ["==", ["get", "iconId"], ""]],
  paint: {
    "circle-color": ["get", "color"],
    "circle-radius": [
      "interpolate",
      ["linear"],
      ["zoom"],
      6, 2,
      8, 3.5,
      11, 5,
      14, 7,
    ],
    "circle-opacity": 1,
  },
};

const hiringHaloLayer: LayerProps = {
  id: "hiring-halo",
  type: "circle",
  source: "startups",
  filter: ["all", ["!", ["has", "point_count"]], ["==", ["get", "isHiring"], true]],
  paint: {
    "circle-color": "rgba(0,0,0,0)",
    "circle-radius": [
      "interpolate",
      ["linear"],
      ["zoom"],
      6, 6,
      8, 9,
      11, 12,
      14, 16,
    ],
    "circle-stroke-width": 2,
    "circle-stroke-color": "#13DF81",
    "circle-stroke-opacity": 0.55,
  },
};

const selectedRingLayer: LayerProps = {
  id: "selected-ring",
  type: "circle",
  source: "startups",
  filter: ["all", ["!", ["has", "point_count"]], ["==", ["get", "isSelected"], true]],
  paint: {
    "circle-color": "rgba(0,0,0,0)",
    "circle-radius": 16,
    "circle-stroke-width": 3,
    "circle-stroke-color": "#13DF81",
  },
};
