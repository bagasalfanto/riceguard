import { useEffect, useRef, useState, type ReactNode } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import { Check, ChevronDown, Layers, RotateCcw } from "lucide-react"
import { MapContainer, TileLayer, ZoomControl, useMap } from "react-leaflet"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { BasemapId } from "@/features/map/mapData"
import { useTema } from "@/hooks/useTema"
import { cn } from "@/lib/utils"

const INDONESIA_CENTER: L.LatLngExpression = [-2.5, 118]
const INDONESIA_ZOOM = 5
const INDONESIA_BOUNDS: L.LatLngBoundsExpression = [
  [-13, 92],
  [10, 144],
]

export const BASEMAP_DEFAULT: BasemapId = "esri-dark"

export const BASEMAP_OPTIONS: Array<{ id: BasemapId; label: string }> = [
  { id: "esri-dark", label: "Esri Dark Gray" },
  { id: "esri-light", label: "Esri Light Gray" },
  { id: "satellite", label: "Esri Satelit" },
  { id: "osm", label: "OpenStreetMap" },
  { id: "minimal", label: "Canvas Polos" },
  { id: "auto", label: "Otomatis (ikut tema)" },
]

type TileSpec = {
  url: string
  attribution: string
  maxZoom: number
}

const TILE_SPECS: Record<Exclude<BasemapId, "auto" | "minimal">, TileSpec> = {
  "esri-light": {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    attribution: "&copy; Esri - Light Gray Canvas",
    maxZoom: 16,
  },
  "esri-dark": {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    attribution: "&copy; Esri - Dark Gray Canvas",
    maxZoom: 16,
  },
  osm: {
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  },
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "&copy; Esri, Maxar, Earthstar Geographics",
    maxZoom: 18,
  },
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
}

export interface MapFocusTarget {
  lat: number
  lng: number
  zoom?: number
  nonce: number
}

export interface MapViewState {
  lat: number
  lng: number
  zoom: number
}

function MapAutoResize() {
  const map = useMap()

  useEffect(() => {
    const container = map.getContainer()
    const observer = new ResizeObserver(() => {
      map.invalidateSize({ animate: false })
    })
    observer.observe(container)
    return () => observer.disconnect()
  }, [map])

  return null
}

function MapFlyController({ focusTarget }: { focusTarget: MapFocusTarget | null }) {
  const map = useMap()

  useEffect(() => {
    if (!focusTarget) return
    if (!Number.isFinite(focusTarget.lat) || !Number.isFinite(focusTarget.lng)) return
    const targetZoom =
      typeof focusTarget.zoom === "number" && Number.isFinite(focusTarget.zoom)
        ? focusTarget.zoom
        : 6.5
    if (prefersReducedMotion()) {
      map.setView([focusTarget.lat, focusTarget.lng], targetZoom, { animate: false })
      return
    }
    map.flyTo([focusTarget.lat, focusTarget.lng], targetZoom, {
      duration: 0.85,
    })
  }, [map, focusTarget])

  return null
}

function MapSyncController({
  syncView,
  onViewChange,
}: {
  syncView?: MapViewState | null
  onViewChange?: (view: MapViewState) => void
}) {
  const map = useMap()
  const isSyncingRef = useRef(false)
  const onViewChangeRef = useRef(onViewChange)
  onViewChangeRef.current = onViewChange

  useEffect(() => {
    const emitView = () => {
      if (isSyncingRef.current) return
      const cb = onViewChangeRef.current
      if (!cb) return
      const center = map.getCenter()
      cb({
        lat: center.lat,
        lng: center.lng,
        zoom: map.getZoom(),
      })
    }

    map.on("move", emitView)
    map.on("zoomend", emitView)
    return () => {
      map.off("move", emitView)
      map.off("zoomend", emitView)
    }
  }, [map])

  useEffect(() => {
    if (!syncView) return
    const center = map.getCenter()
    const zoom = map.getZoom()
    const sameCenter =
      Math.abs(center.lat - syncView.lat) < 1e-6 &&
      Math.abs(center.lng - syncView.lng) < 1e-6
    const sameZoom = Math.abs(zoom - syncView.zoom) < 1e-6
    if (sameCenter && sameZoom) return

    isSyncingRef.current = true
    try {
      map.setView([syncView.lat, syncView.lng], syncView.zoom, { animate: false })
    } finally {
      isSyncingRef.current = false
    }
  }, [map, syncView])

  return null
}

function ResetViewControl({ onReset }: { onReset?: () => void }) {
  const map = useMap()

  return (
    <div className="pointer-events-auto absolute right-12 bottom-3 z-[450]">
      <Button
        aria-label="Reset tampilan peta ke seluruh Indonesia"
        className="h-9 gap-1.5 rounded-full border-(--hud-border) bg-(--hud-bg) px-3 text-xs font-medium text-foreground shadow-(--hud-shadow) backdrop-blur-md hover:bg-card"
        onClick={() => {
          map.setView(INDONESIA_CENTER, INDONESIA_ZOOM, {
            animate: !prefersReducedMotion(),
          })
          onReset?.()
        }}
        size="sm"
        type="button"
        variant="outline"
      >
        <RotateCcw aria-hidden="true" className="size-3.5 text-primary" />
        <span className="hidden sm:inline">Seluruh Indonesia</span>
      </Button>
    </div>
  )
}

/** Pemilih tema peta. Dipakai langsung oleh BaseMap dan oleh HUD kustom halaman Peta. */
export function BasemapSelect({
  value,
  onChange,
  className,
}: {
  value: BasemapId
  onChange: (value: BasemapId) => void
  className?: string
}) {
  const activeLabel = BASEMAP_OPTIONS.find((opt) => opt.id === value)?.label ?? "Pilih tema peta"

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          aria-label="Pilih tema peta"
          className={cn(
            "inline-flex h-9 items-center gap-2 rounded-full border border-(--hud-border) bg-(--hud-bg) px-3 text-xs font-medium text-foreground shadow-(--hud-shadow) backdrop-blur-md transition-colors hover:bg-card focus-visible:outline-2 focus-visible:outline-ring",
            className,
          )}
          type="button"
        >
          <Layers aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
          <span className="truncate">{activeLabel}</span>
          <ChevronDown aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="z-[500] w-48">
        {BASEMAP_OPTIONS.map((opt) => {
          const selected = opt.id === value
          return (
            <DropdownMenuItem
              className={cn(
                "flex items-center justify-between text-xs",
                selected && "bg-accent font-semibold text-accent-foreground",
              )}
              key={opt.id}
              onClick={() => onChange(opt.id)}
            >
              <span>{opt.label}</span>
              {selected ? <Check aria-hidden="true" className="size-3.5 text-primary" /> : null}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export interface BaseMapProps {
  basemap?: BasemapId
  onBasemapChange?: (value: BasemapId) => void
  showBasemapSelector?: boolean
  focusTarget?: MapFocusTarget | null
  syncView?: MapViewState | null
  onViewChange?: (view: MapViewState) => void
  ariaLabel?: string
  className?: string
  hideDefaultBorder?: boolean
  showReset?: boolean
  overlay?: ReactNode
  onResetView?: () => void
  children?: ReactNode
}

export function BaseMap({
  basemap,
  onBasemapChange,
  showBasemapSelector = true,
  focusTarget = null,
  syncView = null,
  onViewChange,
  ariaLabel = "Peta interaktif keseimbangan beras Indonesia",
  className = "h-[520px] w-full",
  hideDefaultBorder = false,
  showReset = true,
  overlay,
  onResetView,
  children,
}: BaseMapProps) {
  const { tema } = useTema()
  const [internalBasemap, setInternalBasemap] = useState<BasemapId>(BASEMAP_DEFAULT)

  const activeBasemap = basemap ?? internalBasemap
  const setBasemap = (value: BasemapId) => {
    setInternalBasemap(value)
    onBasemapChange?.(value)
  }

  const resolvedBasemap: Exclude<BasemapId, "auto"> =
    activeBasemap === "auto" ? (tema === "gelap" ? "esri-dark" : "esri-light") : activeBasemap

  const tileSpec = resolvedBasemap === "minimal" ? null : TILE_SPECS[resolvedBasemap]

  return (
    <div
      aria-label={ariaLabel}
      className={cn(
        "relative isolate z-0 overflow-hidden bg-muted/40",
        !hideDefaultBorder && "rounded-xl border",
        className,
      )}
      role="region"
    >
      <MapContainer
        attributionControl
        center={INDONESIA_CENTER}
        className="h-full w-full"
        maxBounds={INDONESIA_BOUNDS}
        maxBoundsViscosity={0.85}
        maxZoom={10}
        minZoom={4}
        zoom={INDONESIA_ZOOM}
        zoomControl={false}
      >
        {tileSpec ? (
          <TileLayer
            attribution={tileSpec.attribution}
            key={resolvedBasemap}
            maxZoom={tileSpec.maxZoom}
            url={tileSpec.url}
          />
        ) : null}

        <ZoomControl position="bottomright" />
        <MapAutoResize />
        <MapFlyController focusTarget={focusTarget} />
        <MapSyncController onViewChange={onViewChange} syncView={syncView} />
        {showReset ? <ResetViewControl onReset={onResetView} /> : null}
        {children}
      </MapContainer>

      {showBasemapSelector ? (
        <div className="pointer-events-auto absolute top-3 right-3 z-[450]">
          <BasemapSelect onChange={setBasemap} value={activeBasemap} />
        </div>
      ) : null}

      {overlay}
    </div>
  )
}
