import { geoMercator, geoPath, type GeoPermissibleObjects, type GeoProjection } from "d3-geo"
import type { Feature, Geometry, Position } from "geojson"

import type {
  DistributionFlow,
  ProvinceGeoJSON,
  ProvinceGeoProperties,
  ProvinceRecord,
} from "@/features/map/mapData"

export const MAP_SVG_WIDTH = 960
export const MAP_SVG_HEIGHT = 400
const MAP_SVG_PADDING = 20

/** Lebar peta 3D di ruang dunia Three.js (terpusat di 0,0,0). */
const MAP_WORLD_WIDTH = 18.2
const MAP_WORLD_SCALE = MAP_WORLD_WIDTH / MAP_SVG_WIDTH

/** Tinggi ekstrusi proporsional & elegan agar Jawa & pulau kecil tetap halus, tidak bergerigi. */
const EXTRUDE_MIN_HEIGHT = 0.08
const EXTRUDE_MAX_HEIGHT = 0.42

export function createIndonesiaProjection(geoData: ProvinceGeoJSON): GeoProjection {
  // Hitung bounding box lon/lat langsung dari koordinat agar kebal terhadap
  // perbedaan winding order RFC 7946 vs konvensi sferis d3-geo fitExtent.
  let minLon = Number.POSITIVE_INFINITY
  let maxLon = Number.NEGATIVE_INFINITY
  let minLat = Number.POSITIVE_INFINITY
  let maxLat = Number.NEGATIVE_INFINITY

  const visit = (coords: unknown) => {
    if (!Array.isArray(coords) || coords.length === 0) return
    if (typeof coords[0] === "number" && typeof coords[1] === "number") {
      const lon = coords[0]
      const lat = coords[1]
      if (lon < minLon) minLon = lon
      if (lon > maxLon) maxLon = lon
      if (lat < minLat) minLat = lat
      if (lat > maxLat) maxLat = lat
      return
    }
    for (const child of coords) visit(child)
  }

  for (const feature of geoData.features) {
    if ("coordinates" in feature.geometry) {
      visit(feature.geometry.coordinates)
    }
  }

  if (!Number.isFinite(minLon) || !Number.isFinite(minLat)) {
    minLon = 95.0
    maxLon = 141.1
    minLat = -11.0
    maxLat = 6.0
  }

  const centerLon = (minLon + maxLon) / 2
  const centerLat = (minLat + maxLat) / 2

  // Proyeksikan sudut bounding box pada scale=1 untuk menghitung skala tepat fitExtent
  const unitProj = geoMercator().center([centerLon, centerLat]).scale(1).translate([0, 0])
  const nw = unitProj([minLon, maxLat]) ?? [-0.4, -0.15]
  const se = unitProj([maxLon, minLat]) ?? [0.4, 0.15]
  const rawW = Math.max(Math.abs(se[0] - nw[0]), 1e-4)
  const rawH = Math.max(Math.abs(se[1] - nw[1]), 1e-4)

  const availW = MAP_SVG_WIDTH - MAP_SVG_PADDING * 2
  const availH = MAP_SVG_HEIGHT - MAP_SVG_PADDING * 2
  const scale = Math.min(availW / rawW, availH / rawH)

  const proj = geoMercator()
    .center([centerLon, centerLat])
    .scale(scale)
    .translate([MAP_SVG_WIDTH / 2, MAP_SVG_HEIGHT / 2])

  // Koreksi offset vertikal halus akibat non-linearitas Mercator terhadap centerLat
  const pNW = proj([minLon, maxLat])
  const pSE = proj([maxLon, minLat])
  if (pNW && pSE) {
    const midX = (pNW[0] + pSE[0]) / 2
    const midY = (pNW[1] + pSE[1]) / 2
    proj.translate([
      MAP_SVG_WIDTH / 2 + (MAP_SVG_WIDTH / 2 - midX),
      MAP_SVG_HEIGHT / 2 + (MAP_SVG_HEIGHT / 2 - midY),
    ])
  }

  return proj
}

/** Konversi koordinat SVG 2D (px, py) -> koordinat bidang XZ 3D (x, z). */
export function svgPointToWorldXZ(px: number, py: number): [number, number] {
  return [(px - MAP_SVG_WIDTH / 2) * MAP_WORLD_SCALE, (py - MAP_SVG_HEIGHT / 2) * MAP_WORLD_SCALE]
}

/**
 * Ambil titik pusat proyeksi [px, py] untuk sebuah provinsi:
 * 1) centroid referensi `provinces-reference-serlin.csv` (dari record API / properti GeoJSON),
 * 2) fallback centroid geometri d3-geo bila koordinat kosong.
 */
export function getProvinceProjectedCenter(
  feature: Feature<Geometry, ProvinceGeoProperties> | undefined,
  record: ProvinceRecord | undefined,
  projection: GeoProjection,
): [number, number] | null {
  const lng = record?.lng ?? feature?.properties.lng
  const lat = record?.lat ?? feature?.properties.lat
  if (typeof lng === "number" && typeof lat === "number" && Number.isFinite(lng) && Number.isFinite(lat)) {
    const pt = projection([lng, lat])
    if (pt && Number.isFinite(pt[0]) && Number.isFinite(pt[1])) {
      return [pt[0], pt[1]]
    }
  }

  if (feature) {
    const pathGen = geoPath(projection)
    const c = pathGen.centroid(feature as unknown as GeoPermissibleObjects)
    if (Number.isFinite(c[0]) && Number.isFinite(c[1])) {
      return [c[0], c[1]]
    }
  }

  return null
}

/**
 * Tinggi ekstrusi proporsional terhadap akar kuadrat |rice_balance_ton|
 * agar provinsi bervolume kecil tetap terbaca dan provinsi terbesar tetap proporsional.
 */
export function computeExtrudeHeight(balanceTon: number | undefined, maxAbsBalance: number): number {
  if (balanceTon === undefined || !Number.isFinite(balanceTon) || maxAbsBalance <= 0) {
    return EXTRUDE_MIN_HEIGHT
  }
  const normalized = Math.min(1, Math.max(0, Math.abs(balanceTon) / maxAbsBalance))
  return EXTRUDE_MIN_HEIGHT + Math.sqrt(normalized) * (EXTRUDE_MAX_HEIGHT - EXTRUDE_MIN_HEIGHT)
}

export function getMaxAbsBalance(provinces: ProvinceRecord[]): number {
  let max = 0
  for (const p of provinces) {
    if (Number.isFinite(p.rice_balance_ton)) {
      const abs = Math.abs(p.rice_balance_ton)
      if (abs > max) max = abs
    }
  }
  return max
}

export function selectTopFlows(flows: DistributionFlow[], limit: number): DistributionFlow[] {
  return [...flows]
    .filter((f) => Number.isFinite(f.ton) && f.ton > 0)
    .sort((a, b) => b.ton - a.ton)
    .slice(0, limit)
}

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

export function geometryToSvgPath(geometry: Geometry, projection: GeoProjection): string {
  if (geometry.type === "Polygon") return ringsToSvgPath(geometry.coordinates, projection)
  if (geometry.type === "MultiPolygon") {
    return geometry.coordinates.map((poly) => ringsToSvgPath(poly, projection)).join("")
  }
  return ""
}
