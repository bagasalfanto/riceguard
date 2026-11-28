import { Fragment, useMemo } from "react"
import L from "leaflet"
import { CircleMarker, Marker, Polyline, Tooltip } from "react-leaflet"

import type { DistributionFlow, ProvinceRecord } from "@/features/map/mapData"
import { formatKm, formatTon } from "@/lib/format"

const BEZIER_POINTS = 18
const ARROW_T = 0.52

type LatLngPoint = [number, number]

interface QuadraticBezierArc {
  positions: LatLngPoint[]
  arrowPos: LatLngPoint
  arrowAngleDeg: number
}

function buildQuadraticBezierArc(
  origin: LatLngPoint,
  dest: LatLngPoint,
  index: number,
): QuadraticBezierArc {
  const [lat0, lng0] = origin
  const [lat2, lng2] = dest
  const dLat = lat2 - lat0
  const dLng = lng2 - lng0
  const chordDistance = Math.hypot(dLat, dLng)

  if (chordDistance < 1e-6) {
    return {
      positions: [origin, dest],
      arrowPos: origin,
      arrowAngleDeg: 0,
    }
  }

  // Vektor tegak lurus deterministik ke arah utara/timur dengan variasi tipis antar-indeks
  let perpLat = -dLng / chordDistance
  let perpLng = dLat / chordDistance
  if (perpLat < 0 || (Math.abs(perpLat) < 1e-6 && perpLng < 0)) {
    perpLat = -perpLat
    perpLng = -perpLng
  }

  const baseOffset = Math.min(3.5, 0.18 * chordDistance)
  const indexFactor = 0.88 + (index % 3) * 0.12
  const offset = Math.min(3.5, baseOffset * indexFactor)

  const ctrlLat = (lat0 + lat2) / 2 + perpLat * offset
  const ctrlLng = (lng0 + lng2) / 2 + perpLng * offset

  const evalPoint = (t: number): LatLngPoint => {
    const oneMinusT = 1 - t
    const lat =
      oneMinusT * oneMinusT * lat0 +
      2 * oneMinusT * t * ctrlLat +
      t * t * lat2
    const lng =
      oneMinusT * oneMinusT * lng0 +
      2 * oneMinusT * t * ctrlLng +
      t * t * lng2
    return [lat, lng]
  }

  const positions: LatLngPoint[] = []
  const segments = BEZIER_POINTS - 1
  for (let i = 0; i <= segments; i += 1) {
    positions.push(evalPoint(i / segments))
  }

  const arrowPos = evalPoint(ARROW_T)
  const tanLat =
    2 * (1 - ARROW_T) * (ctrlLat - lat0) + 2 * ARROW_T * (lat2 - ctrlLat)
  const tanLng =
    2 * (1 - ARROW_T) * (ctrlLng - lng0) + 2 * ARROW_T * (lng2 - ctrlLng)
  const dx = tanLng * Math.cos((arrowPos[0] * Math.PI) / 180)
  const dy = tanLat
  const arrowAngleDeg = (Math.atan2(dx, dy) * 180) / Math.PI

  return { positions, arrowPos, arrowAngleDeg }
}

export interface FlowLinesProps {
  flows: DistributionFlow[]
  provincesByCode: Map<string, ProvinceRecord>
  selectedIndex?: number | null
  onSelectFlow?: (flow: DistributionFlow, index: number) => void
}

/**
 * Komponen lengkung Bezier alur alokasi dari provinsi surplus ke provinsi defisit (`/distribusi`).
 */
export function FlowLines({
  flows,
  provincesByCode,
  selectedIndex = null,
  onSelectFlow,
}: FlowLinesProps) {
  const maxTon = useMemo(
    () => flows.reduce((acc, item) => Math.max(acc, item.ton), 0),
    [flows],
  )

  const { originNodes, destNodes } = useMemo(() => {
    const origins = new Map<string, LatLngPoint>()
    const dests = new Map<string, LatLngPoint>()
    for (const flow of flows) {
      const origin = provincesByCode.get(flow.dari_kode)
      const dest = provincesByCode.get(flow.ke_kode)
      if (origin && !origins.has(flow.dari_kode)) {
        origins.set(flow.dari_kode, [origin.lat, origin.lng])
      }
      if (dest && !dests.has(flow.ke_kode)) {
        dests.set(flow.ke_kode, [dest.lat, dest.lng])
      }
    }
    return {
      originNodes: Array.from(origins.entries()),
      destNodes: Array.from(dests.entries()),
    }
  }, [flows, provincesByCode])

  const hasSelection = selectedIndex !== null

  return (
    <>
      {flows.map((flow, idx) => {
        const origin = provincesByCode.get(flow.dari_kode)
        const dest = provincesByCode.get(flow.ke_kode)
        if (!origin || !dest) return null

        const ratio = maxTon > 0 ? Math.sqrt(flow.ton) / Math.sqrt(maxTon) : 0.3
        const weight = Math.max(2, Math.min(10, Math.round((2 + ratio * 8) * 10) / 10))
        const isSelected = selectedIndex === idx

        const { positions, arrowPos, arrowAngleDeg } = buildQuadraticBezierArc(
          [origin.lat, origin.lng],
          [dest.lat, dest.lng],
          idx,
        )

        const arrowFill = isSelected ? "var(--accent-lime)" : "var(--primary)"
        const arrowStroke = isSelected
          ? "var(--accent-lime-foreground)"
          : "var(--card)"

        const arrowIcon = L.divIcon({
          className: "riceguard-flow-arrow",
          iconSize: [14, 14],
          iconAnchor: [7, 7],
          html: `<svg width="14" height="14" viewBox="0 0 14 14" style="transform: rotate(${arrowAngleDeg.toFixed(1)}deg);">
            <path d="M7 1 L12 11 L7 8.5 L2 11 Z" fill="${arrowFill}" stroke="${arrowStroke}" stroke-width="1.2"/>
          </svg>`,
        })

        const key = `${flow.dari_kode}-${flow.ke_kode}-${flow.urutan}`

        return (
          <Fragment key={key}>
            {isSelected ? (
              <Polyline
                interactive={false}
                pathOptions={{
                  color: "var(--accent-lime-foreground)",
                  weight: weight + 4,
                  opacity: 0.78,
                  lineCap: "round",
                }}
                positions={positions}
              />
            ) : null}

            <Polyline
              eventHandlers={
                onSelectFlow
                  ? {
                      click: () => onSelectFlow(flow, idx),
                    }
                  : undefined
              }
              pathOptions={{
                color: isSelected ? "var(--accent-lime)" : "var(--primary)",
                weight: isSelected ? weight + 1.5 : weight,
                opacity: isSelected ? 0.98 : hasSelection ? 0.36 : 0.74,
                lineCap: "round",
              }}
              positions={positions}
            >
              <Tooltip direction="top" sticky>
                <div className="space-y-0.5 text-xs">
                  <div className="text-[11px] font-medium text-muted-foreground">
                    Alur alokasi #{flow.urutan}
                  </div>
                  <div className="font-semibold">
                    {flow.dari} &rarr; {flow.ke}
                  </div>
                  <div className="tabular-nums">
                    Alokasi: {formatTon(flow.ton)} &middot; Jarak garis lurus:{" "}
                    {formatKm(flow.jarak_km)}
                  </div>
                </div>
              </Tooltip>
            </Polyline>

            <Marker icon={arrowIcon} interactive={false} position={arrowPos} />
          </Fragment>
        )
      })}

      {originNodes.map(([kode, center]) => (
        <Fragment key={`origin-node-${kode}`}>
          <CircleMarker
            center={center}
            interactive={false}
            pathOptions={{
              color: "var(--status-surplus)",
              fillColor: "var(--status-surplus)",
              fillOpacity: 0.25,
              opacity: 0.45,
              weight: 1,
            }}
            radius={8}
          />
          <CircleMarker
            center={center}
            interactive={false}
            pathOptions={{
              color: "var(--card)",
              fillColor: "var(--status-surplus)",
              fillOpacity: 0.95,
              weight: 1.2,
            }}
            radius={4}
          />
        </Fragment>
      ))}

      {destNodes.map(([kode, center]) => (
        <Fragment key={`dest-node-${kode}`}>
          <CircleMarker
            center={center}
            interactive={false}
            pathOptions={{
              color: "var(--status-defisit)",
              fillColor: "var(--status-defisit)",
              fillOpacity: 0.25,
              opacity: 0.45,
              weight: 1,
            }}
            radius={8}
          />
          <CircleMarker
            center={center}
            interactive={false}
            pathOptions={{
              color: "var(--card)",
              fillColor: "var(--status-defisit)",
              fillOpacity: 0.95,
              weight: 1.2,
            }}
            radius={4}
          />
        </Fragment>
      ))}
    </>
  )
}
