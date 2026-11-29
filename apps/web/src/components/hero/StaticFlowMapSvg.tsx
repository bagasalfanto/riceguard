import { useMemo } from "react"
import type { GeoProjection } from "d3-geo"
import type { Geometry, Position } from "geojson"

import {
  createIndonesiaProjection,
  getProvinceProjectedCenter,
  MAP_SVG_HEIGHT,
  MAP_SVG_WIDTH,
  selectTopFlows,
} from "@/components/hero/indonesiaProjection"
import type { DistributionFlow, ProvinceGeoJSON, ProvinceRecord } from "@/features/map/mapData"
import type { StatusProvinsi } from "@/lib/status"
import { cn } from "@/lib/utils"

function ringsToSvgPath(rings: Position[][], projection: GeoProjection): string {
  let out = ""
  for (const ring of rings) {
    let first = true
    for (const coord of ring) {
      const pt = projection([coord[0], coord[1]])
      if (!pt || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) continue
      out += `${first ? "M" : "L"}${pt[0].toFixed(1)},${pt[1].toFixed(1)}`
      first = false
    }
    if (!first) out += "Z"
  }
  return out
}

function geometryToSvgPath(geometry: Geometry, projection: GeoProjection): string {
  if (geometry.type === "Polygon") {
    return ringsToSvgPath(geometry.coordinates, projection)
  }
  if (geometry.type === "MultiPolygon") {
    return geometry.coordinates.map((poly) => ringsToSvgPath(poly, projection)).join("")
  }
  return ""
}

export interface StaticFlowMapSvgProps {
  geoData: ProvinceGeoJSON | undefined
  provincesByCode: Map<string, ProvinceRecord>
  flows: DistributionFlow[]
  showFlows?: boolean
  maxFlows?: number
  interactive?: boolean
  onSelectProvince?: (kodeBps: string) => void
  className?: string
}

const STATUS_FILL_VAR: Record<StatusProvinsi, string> = {
  surplus: "var(--status-surplus)",
  balanced: "var(--status-balanced)",
  defisit: "var(--status-defisit)",
}

/**
 * Peta SVG 2D datar berwarna status (+ busur aliran statis berpanah pada mode fallback 2D).
 * Dipakai ganda: (1) placeholder instan sebelum WebGL selesai lazy-load,
 * dan (2) fallback aksesibel tanpa animasi pada perangkat tanpa WebGL / reduced-motion / low-spec.
 */
export function StaticFlowMapSvg({
  geoData,
  provincesByCode,
  flows,
  showFlows = true,
  maxFlows = 10,
  interactive = false,
  onSelectProvince,
  className,
}: StaticFlowMapSvgProps) {
  const computed = useMemo(() => {
    if (!geoData) return null
    const projection = createIndonesiaProjection(geoData)

    const featureByCode = new Map(geoData.features.map((f) => [f.properties.kode_bps, f]))
    const shapes = geoData.features.map((feature) => {
      const code = feature.properties.kode_bps
      const record = provincesByCode.get(code)
      const d = geometryToSvgPath(feature.geometry, projection)
      const status = record?.status
      return {
        code,
        name: record?.provinsi ?? feature.properties.provinsi,
        d,
        fill: status ? STATUS_FILL_VAR[status] : "var(--seq-3)",
      }
    })

    const topFlows = showFlows ? selectTopFlows(flows, maxFlows) : []
    const maxTon = topFlows[0]?.ton ?? 1

    const arcs = topFlows
      .map((flow) => {
        const fromPt = getProvinceProjectedCenter(
          featureByCode.get(flow.dari_kode),
          provincesByCode.get(flow.dari_kode),
          projection,
        )
        const toPt = getProvinceProjectedCenter(
          featureByCode.get(flow.ke_kode),
          provincesByCode.get(flow.ke_kode),
          projection,
        )
        if (!fromPt || !toPt) return null

        const mx = (fromPt[0] + toPt[0]) / 2
        const my = (fromPt[1] + toPt[1]) / 2
        const dist = Math.hypot(toPt[0] - fromPt[0], toPt[1] - fromPt[1])
        const lift = Math.min(82, Math.max(22, dist * 0.28))
        const cx = mx
        const cy = my - lift

        const ratio = Math.sqrt(flow.ton / maxTon)
        return {
          key: `${flow.dari_kode}-${flow.ke_kode}-${flow.urutan}`,
          d: `M ${fromPt[0].toFixed(1)} ${fromPt[1].toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${toPt[0].toFixed(1)} ${toPt[1].toFixed(1)}`,
          from: fromPt,
          to: toPt,
          strokeWidth: 1.3 + ratio * 1.9,
          opacity: 0.55 + ratio * 0.4,
        }
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)

    return { shapes, arcs }
  }, [geoData, provincesByCode, flows, showFlows, maxFlows])

  if (!computed) {
    return (
      <div
        aria-hidden="true"
        className={cn(
          "flex h-full w-full items-center justify-center text-xs text-muted-foreground",
          className,
        )}
      />
    )
  }

  return (
    <svg
      aria-hidden={interactive ? undefined : "true"}
      aria-label={interactive ? "Peta 2D neraca beras dan aliran alokasi potensial 38 provinsi Indonesia" : undefined}
      className={cn("h-full w-full select-none", className)}
      preserveAspectRatio="xMidYMid meet"
      role={interactive ? "img" : undefined}
      viewBox={`0 0 ${MAP_SVG_WIDTH} ${MAP_SVG_HEIGHT}`}
    >
      <defs>
        <marker
          id="riceguard-flow-arrow-2d"
          markerHeight="6"
          markerUnits="strokeWidth"
          markerWidth="6"
          orient="auto"
          refX="5"
          refY="3"
        >
          <path d="M 0 0.6 L 5.5 3 L 0 5.4 z" fill="var(--primary-deep)" />
        </marker>
      </defs>

      {/* 38 Poligon provinsi diwarnai sesuai status neraca */}
      <g>
        {computed.shapes.map((shape) => (
          <path
            className={cn(
              "transition-opacity duration-150",
              interactive ? "cursor-pointer hover:opacity-85" : "",
            )}
            d={shape.d}
            fill={shape.fill}
            fillOpacity={0.88}
            key={shape.code}
            onClick={interactive && onSelectProvince ? () => onSelectProvince(shape.code) : undefined}
            stroke="var(--background)"
            strokeLinejoin="round"
            strokeWidth={0.9}
          >
            {interactive ? <title>{shape.name}</title> : null}
          </path>
        ))}
      </g>

      {/* Garis aliran potensial statis dengan panah (untuk placeholder & fallback 2D) */}
      {showFlows && computed.arcs.length > 0 ? (
        <g className="pointer-events-none">
          {computed.arcs.map((arc) => (
            <g key={arc.key}>
              <path
                d={arc.d}
                fill="none"
                markerEnd="url(#riceguard-flow-arrow-2d)"
                stroke="var(--primary-deep)"
                strokeLinecap="round"
                strokeOpacity={arc.opacity * 0.62}
                strokeWidth={arc.strokeWidth}
              />
              <circle
                cx={arc.from[0]}
                cy={arc.from[1]}
                fill="var(--status-surplus)"
                r={2.8}
                stroke="var(--background)"
                strokeWidth={0.9}
              />
              <circle
                cx={arc.to[0]}
                cy={arc.to[1]}
                fill="var(--status-defisit)"
                r={2.8}
                stroke="var(--background)"
                strokeWidth={0.9}
              />
            </g>
          ))}
        </g>
      ) : null}
    </svg>
  )
}
