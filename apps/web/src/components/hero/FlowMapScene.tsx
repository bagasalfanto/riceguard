import { useEffect, useRef } from "react"
import type { GeoProjection } from "d3-geo"
import type { Position } from "geojson"
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  Line,
  LineBasicMaterial,
  LineSegments,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  Path,
  PerspectiveCamera,
  QuadraticBezierCurve3,
  Quaternion,
  Raycaster,
  Scene,
  Shape,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three"

import {
  computeExtrudeHeight,
  createIndonesiaProjection,
  getMaxAbsBalance,
  getProvinceProjectedCenter,
  svgPointToWorldXZ,
} from "@/components/hero/indonesiaProjection"
import type { FlowMapSceneStats } from "@/components/hero/RiceFlowHero"
import type { DistributionFlow, ProvinceGeoJSON, ProvinceRecord } from "@/features/map/mapData"
import type { StatusProvinsi } from "@/lib/status"

export interface HoveredProvinceEvent {
  kodeBps: string
  x: number
  y: number
}

export interface FlowMapSceneProps {
  geoData: ProvinceGeoJSON
  provinces: ProvinceRecord[]
  provincesByCode: Map<string, ProvinceRecord>
  flows: DistributionFlow[]
  isDark: boolean
  isMobile: boolean
  skipIntro?: boolean
  onReady?: (stats: FlowMapSceneStats) => void
  onHoverProvince?: (hovered: HoveredProvinceEvent | null) => void
  onSelectProvince?: (kodeBps: string) => void
  onLowFps?: () => void
}

const UP_VECTOR = new Vector3(0, 1, 0)
const ZERO_MATRIX_OBJ = new Object3D()
ZERO_MATRIX_OBJ.scale.set(0, 0, 0)
ZERO_MATRIX_OBJ.updateMatrix()

/** Konversi CSS custom property (termasuk oklch()) menjadi THREE.Color via canvas 1x1. */
function resolveCssTokenToColor(tokenName: string, fallbackHex: string): Color {
  const fallback = new Color(fallbackHex)
  if (typeof window === "undefined" || typeof document === "undefined") {
    return fallback
  }

  const raw = getComputedStyle(document.documentElement).getPropertyValue(tokenName).trim()
  if (!raw) return fallback

  try {
    const canvas = document.createElement("canvas")
    canvas.width = 1
    canvas.height = 1
    const ctx = canvas.getContext("2d", { willReadFrequently: true })
    if (!ctx) return fallback
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillStyle = raw
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
    if (a === 0) return fallback
    return new Color().setRGB(r / 255, g / 255, b / 255, SRGBColorSpace)
  } catch {
    return fallback
  }
}

function easeOutCubic(t: number): number {
  const k = 1 - Math.min(1, Math.max(0, t))
  return 1 - k * k * k
}

function projectRingToShapePoints(ring: Position[], projection: GeoProjection): Vector2[] {
  const pts: Vector2[] = []
  for (const coord of ring) {
    const projected = projection([coord[0], coord[1]])
    if (!projected || !Number.isFinite(projected[0]) || !Number.isFinite(projected[1])) continue
    const [wx, wz] = svgPointToWorldXZ(projected[0], projected[1])
    const prev = pts[pts.length - 1]
    if (prev && Math.abs(prev.x - wx) < 1e-4 && Math.abs(prev.y - -wz) < 1e-4) continue
    pts.push(new Vector2(wx, -wz))
  }
  if (pts.length > 2) {
    const first = pts[0]
    const last = pts[pts.length - 1]
    if (Math.abs(first.x - last.x) < 1e-4 && Math.abs(first.y - last.y) < 1e-4) {
      pts.pop()
    }
  }
  return pts
}

function buildShapeFromPolygonRings(rings: Position[][], projection: GeoProjection): Shape | null {
  if (rings.length === 0) return null
  const outer = projectRingToShapePoints(rings[0], projection)
  if (outer.length < 3) return null

  const shape = new Shape(outer)
  for (let i = 1; i < rings.length; i++) {
    const holePts = projectRingToShapePoints(rings[i], projection)
    if (holePts.length >= 3) {
      shape.holes.push(new Path(holePts))
    }
  }
  return shape
}

function buildTopBorderSegments(shapes: Shape[], height: number): Float32Array {
  let totalVerts = 0
  const loops: Vector2[][] = []
  for (const s of shapes) {
    const pts = s.getPoints(1)
    if (pts.length >= 2) {
      loops.push(pts)
      totalVerts += pts.length * 2
    }
  }
  const out = new Float32Array(totalVerts * 3)
  let idx = 0
  const yTop = height + 0.008
  for (const pts of loops) {
    const n = pts.length
    for (let i = 0; i < n; i++) {
      const a = pts[i]
      const b = pts[(i + 1) % n]
      out[idx++] = a.x
      out[idx++] = yTop
      out[idx++] = -a.y
      out[idx++] = b.x
      out[idx++] = yTop
      out[idx++] = -b.y
    }
  }
  return out
}

/**
 * Geometri 1 rumpun padi low-poly: 5 helai bilah runcing tipis yang mekar menyebar ke atas
 * (mirip rumpun padi asli, bukan bentuk bola/permen). Total hanya 10 segitiga per rumpun.
 */
function buildRiceTuftGeometry(): BufferGeometry {
  const blades = [
    { angle: 0.1, tilt: 0.28, height: 0.28, width: 0.036 },
    { angle: 1.35, tilt: 0.34, height: 0.24, width: 0.034 },
    { angle: 2.55, tilt: 0.26, height: 0.31, width: 0.038 },
    { angle: 3.85, tilt: 0.36, height: 0.23, width: 0.033 },
    { angle: 5.1, tilt: 0.3, height: 0.27, width: 0.035 },
  ]

  // Tiap helai = 2 segitiga (pangkal-tengah-ujung melengkung keluar sedikit)
  const positions = new Float32Array(blades.length * 2 * 3 * 3)
  let ptr = 0

  const pushTri = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number) => {
    positions[ptr++] = ax
    positions[ptr++] = ay
    positions[ptr++] = az
    positions[ptr++] = bx
    positions[ptr++] = by
    positions[ptr++] = bz
    positions[ptr++] = cx
    positions[ptr++] = cy
    positions[ptr++] = cz
  }

  for (const b of blades) {
    const dirX = Math.cos(b.angle)
    const dirZ = Math.sin(b.angle)
    const perpX = -dirZ
    const perpZ = dirX
    const hw = b.width * 0.5

    // Pangkal sedikit menyebar dari pusat rumpun
    const baseOff = 0.014
    const bx = dirX * baseOff
    const bz = dirZ * baseOff

    // Titik tengah helai
    const midY = b.height * 0.56
    const midOut = b.height * b.tilt * 0.45
    const mx = bx + dirX * midOut
    const mz = bz + dirZ * midOut
    const mhw = hw * 0.65

    // Ujung runcing melengkung keluar
    const tipY = b.height
    const tipOut = b.height * b.tilt * 1.15
    const tx = bx + dirX * tipOut
    const tz = bz + dirZ * tipOut

    // Segmen bawah (trapesium -> 1 segitiga kiri-tengah + 1 segitiga kanan-tengah, atau 1 bilah runcing penuh)
    // Gunakan 2 segitiga: pangkal-kiri -> pangkal-kanan -> tengah-kanan, dan pangkal-kiri -> tengah-kanan -> ujung
    pushTri(
      bx - perpX * hw,
      0,
      bz - perpZ * hw,
      bx + perpX * hw,
      0,
      bz + perpZ * hw,
      mx + perpX * mhw,
      midY,
      mz + perpZ * mhw,
    )
    pushTri(
      bx - perpX * hw,
      0,
      bz - perpZ * hw,
      mx + perpX * mhw,
      midY,
      mz + perpZ * mhw,
      tx,
      tipY,
      tz,
    )
  }

  const geo = new BufferGeometry()
  geo.setAttribute("position", new BufferAttribute(positions, 3))
  geo.computeVertexNormals()
  return geo
}

interface CloudPuffSpec {
  cloudIdx: number
  baseX: number
  y: number
  z: number
  offsetX: number
  offsetY: number
  offsetZ: number
  sx: number
  sy: number
  sz: number
  speed: number
}

interface ProvinceVertexSlice {
  kodeBps: string
  status: StatusProvinsi
  meshStartVertex: number
  meshVertexCount: number
  meshBaseY: Float32Array
  edgeStartVertex: number
  edgeVertexCount: number
  edgeBaseY: Float32Array
  westToEastT: number
  currentLift: number
}

interface RiceTuftSpec {
  kodeBps: string
  x: number
  baseY: number
  z: number
  rotY: number
  scale: number
  phase: number
  westToEastT: number
}

interface FlowArcEntry {
  flow: DistributionFlow
  rankIndex: number
  isTopDefault: boolean
  volumeNorm: number
  curve: QuadraticBezierCurve3
  line: Line<BufferGeometry, LineBasicMaterial>
  totalPoints: number
  baseOpacity: number
  endPoint: Vector3
  endQuat: Quaternion
}

interface BuiltFlowMapScene {
  scene: Scene
  camera: PerspectiveCamera
  target: Vector3
  mapGroup: Group
  statusMeshes: Mesh[]
  statusPosAttrs: Record<StatusProvinsi, BufferAttribute | null>
  edgePosAttr: BufferAttribute | null
  faceToCodeByMesh: Map<Mesh, string[]>
  provinceSlices: ProvinceVertexSlice[]
  sliceByCode: Map<string, ProvinceVertexSlice>
  riceTufts: RiceTuftSpec[]
  riceTuftMesh: InstancedMesh | null
  cloudPuffs: CloudPuffSpec[]
  cloudMesh: InstancedMesh | null
  arcEntries: FlowArcEntry[]
  arrowMesh: InstancedMesh | null
  particleMesh: InstancedMesh | null
  highlightColor: Color
  defaultArcColor: Color
  baseElevationRad: number
  baseAzimuthRad: number
  computeRadiusForAspect: (aspect: number) => number
  dispose: () => void
}

const MAX_PARTICLES_PER_ARC = 3

async function buildFlowMapScene(
  geoData: ProvinceGeoJSON,
  provinces: ProvinceRecord[],
  provincesByCode: Map<string, ProvinceRecord>,
  flows: DistributionFlow[],
  isDark: boolean,
  isMobile: boolean,
  aspect: number,
  isCancelled: () => boolean,
): Promise<BuiltFlowMapScene | null> {
  const scene = new Scene()
  const camera = new PerspectiveCamera(isMobile ? 38 : 32, aspect, 0.5, 160)
  const target = new Vector3(0, 0.12, isMobile ? 0.1 : 0.25)

  // Sudut isometrik ~48 derajat: bentuk pulau sangat bersih dan kedalaman relief terasa elegan
  const baseElevationRad = MathUtils.degToRad(48)
  const baseAzimuthRad = -0.03

  const computeRadiusForAspect = (currAspect: number): number => {
    const vFovRad = (camera.fov * Math.PI) / 180
    const halfTanV = Math.tan(vFovRad / 2)
    const halfTanH = halfTanV * Math.max(currAspect, 0.55)
    const distForWidth = (isMobile ? 10.2 : 10.4) / halfTanH
    const distForDepth = (isMobile ? 5.2 : 5.8) / halfTanV
    return Math.max(distForWidth, distForDepth)
  }

  const initRadius = computeRadiusForAspect(aspect)
  const initHoriz = initRadius * Math.cos(baseElevationRad)
  camera.position.set(
    target.x + Math.sin(baseAzimuthRad) * initHoriz,
    target.y + initRadius * Math.sin(baseElevationRad),
    target.z + Math.cos(baseAzimuthRad) * initHoriz,
  )
  camera.lookAt(target)

  // Pencahayaan editorial lembut (Hemisphere + 1 Directional, tanpa shadow map / HDR)
  const hemiLight = new HemisphereLight(
    isDark ? 0xd6efe3 : 0xfffdf5,
    isDark ? 0x162921 : 0x8ea896,
    isDark ? 0.88 : 1.06,
  )
  scene.add(hemiLight)

  const dirLight = new DirectionalLight(
    isDark ? 0xe5f7ec : 0xfff8e6,
    isDark ? 1.15 : 1.25,
  )
  dirLight.position.set(-8, 22, 14)
  scene.add(dirLight)

  // Palet warna 2-lapis (atap vs dinding samping) mengikuti token resmi RiceGuard
  const surplusTop = resolveCssTokenToColor("--surplus-top", "#2bb06a")
  const surplusBase = resolveCssTokenToColor("--surplus", "#1e9e5a")
  const balancedTop = resolveCssTokenToColor("--seimbang-top", "#edb52a")
  const balancedBase = resolveCssTokenToColor("--seimbang", "#e0a21a")
  const defisitTop = resolveCssTokenToColor("--defisit-top", "#e04b4b")
  const defisitBase = resolveCssTokenToColor("--defisit", "#d23a3a")
  const primaryColor = resolveCssTokenToColor("--primary", "#1b6b45")
  const primaryDeep = resolveCssTokenToColor("--primary-deep", "#0f4a2e")

  const statusTopColors: Record<StatusProvinsi, Color> = {
    surplus: surplusTop,
    balanced: balancedTop,
    defisit: defisitTop,
  }

  const statusSideColors: Record<StatusProvinsi, Color> = {
    surplus: surplusBase.clone().multiplyScalar(isDark ? 0.62 : 0.78),
    balanced: balancedBase.clone().multiplyScalar(isDark ? 0.62 : 0.78),
    defisit: defisitBase.clone().multiplyScalar(isDark ? 0.62 : 0.78),
  }

  const defaultArcColor = isDark
    ? primaryDeep.clone().lerp(new Color("#ffffff"), 0.25)
    : primaryDeep.clone()
  const highlightColor = isDark
    ? new Color("#9ce2bf")
    : primaryColor.clone()

  const projection = createIndonesiaProjection(geoData)
  const maxAbsBalance = getMaxAbsBalance(provinces)

  const provinceHeightByCode = new Map<string, number>()
  const provinceWorldCenterByCode = new Map<string, [number, number]>()
  const featureByCode = new Map(geoData.features.map((f) => [f.properties.kode_bps, f]))

  let minWorldX = Number.POSITIVE_INFINITY
  let maxWorldX = Number.NEGATIVE_INFINITY

  for (const feature of geoData.features) {
    const code = feature.properties.kode_bps
    const record = provincesByCode.get(code)
    const h = computeExtrudeHeight(record?.rice_balance_ton, maxAbsBalance)
    provinceHeightByCode.set(code, h)

    const projCenter = getProvinceProjectedCenter(feature, record, projection)
    if (projCenter) {
      const [wx, wz] = svgPointToWorldXZ(projCenter[0], projCenter[1])
      provinceWorldCenterByCode.set(code, [wx, wz])
      if (wx < minWorldX) minWorldX = wx
      if (wx > maxWorldX) maxWorldX = wx
    }
  }
  const worldSpanX = Math.max(maxWorldX - minWorldX, 1)

  interface RawProvincePiece {
    kodeBps: string
    status: StatusProvinsi
    meshGeo: BufferGeometry
    edgePositions: Float32Array
    westToEastT: number
  }

  const piecesByStatus: Record<StatusProvinsi, RawProvincePiece[]> = {
    surplus: [],
    balanced: [],
    defisit: [],
  }
  const allPieces: RawProvincePiece[] = []

  const yieldFrame = () => new Promise<void>((resolve) => globalThis.setTimeout(resolve, 0))
  const batchSize = isMobile ? 5 : 14

  for (let featIdx = 0; featIdx < geoData.features.length; featIdx++) {
    if (featIdx > 0 && featIdx % batchSize === 0) {
      await yieldFrame()
      if (isCancelled()) {
        for (const p of allPieces) p.meshGeo.dispose()
        return null
      }
    }

    const feature = geoData.features[featIdx]
    const code = feature.properties.kode_bps
    const record = provincesByCode.get(code)
    const status: StatusProvinsi = record?.status ?? "balanced"
    const height = provinceHeightByCode.get(code) ?? 0.08

    const shapes: Shape[] = []
    if (feature.geometry.type === "Polygon") {
      const s = buildShapeFromPolygonRings(feature.geometry.coordinates, projection)
      if (s) shapes.push(s)
    } else if (feature.geometry.type === "MultiPolygon") {
      for (const poly of feature.geometry.coordinates) {
        const s = buildShapeFromPolygonRings(poly, projection)
        if (s) shapes.push(s)
      }
    }
    if (shapes.length === 0) continue

    const extruded = new ExtrudeGeometry(shapes, {
      depth: height,
      bevelEnabled: false,
      curveSegments: 1,
      steps: 1,
    })
    extruded.rotateX(-Math.PI / 2)

    const nonIndexed = extruded.index ? extruded.toNonIndexed() : extruded
    nonIndexed.computeVertexNormals()
    const edgePositions = buildTopBorderSegments(shapes, height)

    if (nonIndexed !== extruded) {
      extruded.dispose()
    }

    const center = provinceWorldCenterByCode.get(code)
    const westToEastT = center ? MathUtils.clamp((center[0] - minWorldX) / worldSpanX, 0, 1) : 0.5

    const piece: RawProvincePiece = {
      kodeBps: code,
      status,
      meshGeo: nonIndexed,
      edgePositions,
      westToEastT,
    }
    piecesByStatus[status].push(piece)
    allPieces.push(piece)
  }

  const mapGroup = new Group()
  scene.add(mapGroup)

  const createdGeos: BufferGeometry[] = []
  const createdMats: Array<MeshLambertMaterial | MeshBasicMaterial | LineBasicMaterial> = []

  const statusMeshes: Mesh[] = []
  const statusPosAttrs: Record<StatusProvinsi, BufferAttribute | null> = {
    surplus: null,
    balanced: null,
    defisit: null,
  }
  const faceToCodeByMesh = new Map<Mesh, string[]>()
  const sliceMap = new Map<string, ProvinceVertexSlice>()

  // 1. Gabungkan 38 provinsi menjadi 3 Mesh ber-vertex-color (atap cerah vs dinding lebih dalam = 3 draw calls!)
  const statuses: StatusProvinsi[] = ["surplus", "balanced", "defisit"]
  for (const st of statuses) {
    const list = piecesByStatus[st]
    if (list.length === 0) continue

    let totalVerts = 0
    for (const p of list) {
      totalVerts += p.meshGeo.getAttribute("position").count
    }

    const positions = new Float32Array(totalVerts * 3)
    const normals = new Float32Array(totalVerts * 3)
    const colors = new Float32Array(totalVerts * 3)
    const faceToCode: string[] = Array.from({ length: Math.floor(totalVerts / 3) }, () => "")

    const topCol = statusTopColors[st]
    const sideCol = statusSideColors[st]

    let vCursor = 0
    for (const p of list) {
      const posAttr = p.meshGeo.getAttribute("position")
      const normAttr = p.meshGeo.getAttribute("normal")
      const vCount = posAttr.count
      const posArr = posAttr.array as Float32Array
      const normArr = normAttr.array as Float32Array

      positions.set(posArr, vCursor * 3)
      normals.set(normArr, vCursor * 3)

      const baseY = new Float32Array(vCount)
      for (let i = 0; i < vCount; i++) {
        baseY[i] = posArr[i * 3 + 1]
        // Atap (normal Y > 0.5) memakai warna permukaan cerah, dinding samping lebih dalam
        const ny = normArr[i * 3 + 1]
        const c = ny > 0.5 ? topCol : sideCol
        const cIdx = (vCursor + i) * 3
        colors[cIdx] = c.r
        colors[cIdx + 1] = c.g
        colors[cIdx + 2] = c.b
      }

      const fStart = Math.floor(vCursor / 3)
      const fCount = Math.floor(vCount / 3)
      for (let f = 0; f < fCount; f++) {
        faceToCode[fStart + f] = p.kodeBps
      }

      sliceMap.set(p.kodeBps, {
        kodeBps: p.kodeBps,
        status: st,
        meshStartVertex: vCursor,
        meshVertexCount: vCount,
        meshBaseY: baseY,
        edgeStartVertex: 0,
        edgeVertexCount: 0,
        edgeBaseY: new Float32Array(0),
        westToEastT: p.westToEastT,
        currentLift: 0,
      })

      vCursor += vCount
      p.meshGeo.dispose()
    }

    const merged = new BufferGeometry()
    const posAttr = new BufferAttribute(positions, 3)
    merged.setAttribute("position", posAttr)
    merged.setAttribute("normal", new BufferAttribute(normals, 3))
    merged.setAttribute("color", new BufferAttribute(colors, 3))

    const mat = new MeshLambertMaterial({
      color: 0xffffff,
      vertexColors: true,
      flatShading: true,
    })
    const mesh = new Mesh(merged, mat)
    mapGroup.add(mesh)

    createdGeos.push(merged)
    createdMats.push(mat)
    statusMeshes.push(mesh)
    statusPosAttrs[st] = posAttr
    faceToCodeByMesh.set(mesh, faceToCode)
  }

  // 2. Garis tepi batas atas 38 provinsi (1 draw call, bersih & halus)
  let edgePosAttr: BufferAttribute | null = null
  let totalEdgeVerts = 0
  for (const p of allPieces) {
    totalEdgeVerts += Math.floor(p.edgePositions.length / 3)
  }

  if (totalEdgeVerts > 0) {
    const edgePositions = new Float32Array(totalEdgeVerts * 3)
    let eCursor = 0
    for (const p of allPieces) {
      const arr = p.edgePositions
      const count = Math.floor(arr.length / 3)
      edgePositions.set(arr, eCursor * 3)

      const edgeBaseY = new Float32Array(count)
      for (let i = 0; i < count; i++) {
        edgeBaseY[i] = arr[i * 3 + 1]
      }

      const slice = sliceMap.get(p.kodeBps)
      if (slice) {
        slice.edgeStartVertex = eCursor
        slice.edgeVertexCount = count
        slice.edgeBaseY = edgeBaseY
      }

      eCursor += count
    }

    const mergedEdgeGeo = new BufferGeometry()
    edgePosAttr = new BufferAttribute(edgePositions, 3)
    mergedEdgeGeo.setAttribute("position", edgePosAttr)

    const edgeMat = new LineBasicMaterial({
      color: isDark ? 0xe5f7ee : 0x163826,
      transparent: true,
      opacity: isDark ? 0.3 : 0.34,
    })
    mapGroup.add(new LineSegments(mergedEdgeGeo, edgeMat))
    createdGeos.push(mergedEdgeGeo)
    createdMats.push(edgeMat)
  }

  const provinceSlices = Array.from(sliceMap.values())

  // 3. Aset Rumpun Padi Berhelai Runcing (1 InstancedMesh = 1 draw call) pada pulau sentra Surplus
  const surplusRanked = [...provinces]
    .filter((p) => p.status === "surplus" && p.rice_balance_ton > 0)
    .sort((a, b) => b.rice_balance_ton - a.rice_balance_ton)
    .slice(0, isMobile ? 8 : 13)

  const riceTufts: RiceTuftSpec[] = []
  const tuftOffsets: Array<[number, number]> = [
    [0.0, 0.0],
    [-0.24, 0.11],
    [0.26, -0.09],
    [-0.12, -0.16],
    [0.18, 0.17],
    [-0.32, -0.05],
  ]

  for (let sIdx = 0; sIdx < surplusRanked.length; sIdx++) {
    const prov = surplusRanked[sIdx]
    const center = provinceWorldCenterByCode.get(prov.kode_bps)
    const slice = sliceMap.get(prov.kode_bps)
    if (!center || !slice) continue

    const baseH = provinceHeightByCode.get(prov.kode_bps) ?? 0.2
    const tuftsPerProv = sIdx < 4 ? (isMobile ? 3 : 5) : isMobile ? 2 : 3
    for (let k = 0; k < tuftsPerProv; k++) {
      const [ox, oz] = tuftOffsets[k % tuftOffsets.length]
      const spread = sIdx < 4 ? 1.15 : 0.82
      riceTufts.push({
        kodeBps: prov.kode_bps,
        x: center[0] + ox * spread,
        baseY: baseH,
        z: center[1] + oz * spread,
        rotY: sIdx * 1.3 + k * 0.9,
        scale: (sIdx < 4 ? 1.05 : 0.88) + (k % 3) * 0.1,
        phase: sIdx * 1.1 + k * 0.7,
        westToEastT: slice.westToEastT,
      })
    }
  }

  let riceTuftMesh: InstancedMesh | null = null
  if (riceTufts.length > 0) {
    const tuftGeo = buildRiceTuftGeometry()
    const tuftMat = new MeshLambertMaterial({
      color: 0xffffff,
      side: DoubleSide,
      flatShading: true,
    })
    riceTuftMesh = new InstancedMesh(tuftGeo, tuftMat, riceTufts.length)
    riceTuftMesh.frustumCulled = false

    // Variasi warna alami seperti sawah padi: kuning keemasan matang + hijau-limau muda
    const tuftPalette = isDark
      ? [new Color("#e6c449"), new Color("#d4b43f"), new Color("#8ec957"), new Color("#f0d365")]
      : [new Color("#eab82e"), new Color("#d9a324"), new Color("#84bd3c"), new Color("#f2c94c")]

    for (let i = 0; i < riceTufts.length; i++) {
      riceTuftMesh.setMatrixAt(i, ZERO_MATRIX_OBJ.matrix)
      riceTuftMesh.setColorAt(i, tuftPalette[i % tuftPalette.length])
    }
    riceTuftMesh.instanceMatrix.needsUpdate = true
    if (riceTuftMesh.instanceColor) riceTuftMesh.instanceColor.needsUpdate = true
    mapGroup.add(riceTuftMesh)
    createdGeos.push(tuftGeo)
    createdMats.push(tuftMat)
  }

  // 3b. Awan Low-Poly Melayang Halus di atas lautan & tepi Nusantara (1 InstancedMesh = 1 draw call)
  const cloudDefs = [
    { x: -8.2, y: 1.9, z: -2.2, speed: 0.14, scale: 0.85 },
    { x: 6.4, y: 2.0, z: -2.6, speed: 0.13, scale: 0.9 },
    { x: 9.2, y: 1.75, z: 1.2, speed: 0.11, scale: 0.78 },
    { x: -7.8, y: 1.65, z: 3.1, speed: 0.12, scale: 0.8 },
    { x: 3.8, y: 1.7, z: 3.8, speed: 0.1, scale: 0.82 },
  ]
  const activeClouds = isMobile ? cloudDefs.slice(0, 3) : cloudDefs
  const cloudPuffs: CloudPuffSpec[] = []
  const puffOffsets: Array<[number, number, number, number, number, number]> = [
    [0, 0.06, 0, 1.22, 0.32, 0.68],
    [-0.64, -0.02, 0.06, 0.82, 0.24, 0.54],
    [0.62, -0.02, -0.05, 0.88, 0.26, 0.56],
    [0.12, 0.13, -0.1, 0.72, 0.23, 0.48],
  ]

  activeClouds.forEach((c, idx) => {
    for (const [ox, oy, oz, sx, sy, sz] of puffOffsets) {
      cloudPuffs.push({
        cloudIdx: idx,
        baseX: c.x,
        y: c.y,
        z: c.z,
        offsetX: ox * c.scale,
        offsetY: oy * c.scale,
        offsetZ: oz * c.scale,
        sx: sx * c.scale,
        sy: sy * c.scale,
        sz: sz * c.scale,
        speed: c.speed,
      })
    }
  })

  let cloudMesh: InstancedMesh | null = null
  if (cloudPuffs.length > 0) {
    const cloudGeo = new IcosahedronGeometry(0.52, 1)
    const cloudMat = new MeshLambertMaterial({
      color: isDark ? new Color("#9ec4d4") : new Color("#ffffff"),
      emissive: isDark ? new Color("#4f7486") : new Color("#f2f7f2"),
      emissiveIntensity: isDark ? 0.35 : 0.58,
      transparent: true,
      opacity: isDark ? 0.18 : 0.72,
      flatShading: true,
      depthWrite: false,
    })
    cloudMesh = new InstancedMesh(cloudGeo, cloudMat, cloudPuffs.length)
    cloudMesh.frustumCulled = false
    mapGroup.add(cloudMesh)
    createdGeos.push(cloudGeo)
    createdMats.push(cloudMat)
  }

  // 4. Jalur Aliran Beras (QuadraticBezierCurve3) — top 10 desktop / top 6 mobile
  const sortedFlows = [...flows]
    .filter((f) => Number.isFinite(f.ton) && f.ton > 0)
    .sort((a, b) => b.ton - a.ton)
  const topLimit = isMobile ? 6 : 10
  const maxFlowTon = sortedFlows[0]?.ton ?? 1

  const arcEntries: FlowArcEntry[] = []
  const arcSegments = 28

  for (let i = 0; i < sortedFlows.length; i++) {
    const flow = sortedFlows[i]
    const fromCenter =
      provinceWorldCenterByCode.get(flow.dari_kode) ??
      (() => {
        const pt = getProvinceProjectedCenter(
          featureByCode.get(flow.dari_kode),
          provincesByCode.get(flow.dari_kode),
          projection,
        )
        return pt ? svgPointToWorldXZ(pt[0], pt[1]) : null
      })()

    const toCenter =
      provinceWorldCenterByCode.get(flow.ke_kode) ??
      (() => {
        const pt = getProvinceProjectedCenter(
          featureByCode.get(flow.ke_kode),
          provincesByCode.get(flow.ke_kode),
          projection,
        )
        return pt ? svgPointToWorldXZ(pt[0], pt[1]) : null
      })()

    if (!fromCenter || !toCenter) continue

    const fromH = (provinceHeightByCode.get(flow.dari_kode) ?? 0.12) + 0.06
    const toH = (provinceHeightByCode.get(flow.ke_kode) ?? 0.12) + 0.06

    const startVec = new Vector3(fromCenter[0], fromH, fromCenter[1])
    const endVec = new Vector3(toCenter[0], toH, toCenter[1])
    const dist = startVec.distanceTo(endVec)
    const arcLift = MathUtils.clamp(dist * 0.28, 0.65, 2.75)

    const midVec = new Vector3(
      (startVec.x + endVec.x) / 2,
      Math.max(fromH, toH) + arcLift,
      (startVec.z + endVec.z) / 2,
    )

    const curve = new QuadraticBezierCurve3(startVec, midVec, endVec)
    const points = curve.getPoints(arcSegments)
    const arcGeo = new BufferGeometry().setFromPoints(points)

    const volumeNorm = Math.sqrt(flow.ton / maxFlowTon)
    const baseOpacity = isDark ? 0.42 + volumeNorm * 0.35 : 0.24 + volumeNorm * 0.31
    const isTopDefault = i < topLimit

    const arcMat = new LineBasicMaterial({
      color: defaultArcColor.clone(),
      transparent: true,
      opacity: baseOpacity,
    })

    const line = new Line(arcGeo, arcMat)
    line.visible = isTopDefault
    mapGroup.add(line)
    createdGeos.push(arcGeo)
    createdMats.push(arcMat)

    const endPoint = curve.getPointAt(0.95)
    const endTangent = curve.getTangentAt(0.95).normalize()
    const endQuat = new Quaternion().setFromUnitVectors(UP_VECTOR, endTangent)

    arcEntries.push({
      flow,
      rankIndex: i,
      isTopDefault,
      volumeNorm,
      curve,
      line,
      totalPoints: points.length,
      baseOpacity,
      endPoint,
      endQuat,
    })
  }

  // 5. Kepala Panah di ujung setiap aliran (1 InstancedMesh)
  let arrowMesh: InstancedMesh | null = null
  if (arcEntries.length > 0) {
    const arrowGeo = new ConeGeometry(0.095, 0.26, 6)
    const arrowMat = new MeshBasicMaterial({
      color: isDark ? highlightColor : defaultArcColor,
      transparent: true,
      opacity: 0.94,
    })
    arrowMesh = new InstancedMesh(arrowGeo, arrowMat, arcEntries.length)
    arrowMesh.frustumCulled = false
    for (let i = 0; i < arcEntries.length; i++) {
      arrowMesh.setMatrixAt(i, ZERO_MATRIX_OBJ.matrix)
    }
    arrowMesh.instanceMatrix.needsUpdate = true
    mapGroup.add(arrowMesh)
    createdGeos.push(arrowGeo)
    createdMats.push(arrowMat)
  }

  // 6. Partikel Beras Bergerak Sepanjang Kurva (1 InstancedMesh, desktop saja)
  let particleMesh: InstancedMesh | null = null
  if (!isMobile && arcEntries.length > 0) {
    const maxParticles = arcEntries.length * MAX_PARTICLES_PER_ARC
    const particleGeo = new IcosahedronGeometry(0.075, 0)
    const particleMat = new MeshBasicMaterial({
      color: isDark ? new Color("#9ce2bf") : new Color("#0f4a2e"),
    })
    particleMesh = new InstancedMesh(particleGeo, particleMat, maxParticles)
    particleMesh.frustumCulled = false
    for (let i = 0; i < maxParticles; i++) {
      particleMesh.setMatrixAt(i, ZERO_MATRIX_OBJ.matrix)
    }
    particleMesh.instanceMatrix.needsUpdate = true
    mapGroup.add(particleMesh)
    createdGeos.push(particleGeo)
    createdMats.push(particleMat)
  }

  return {
    scene,
    camera,
    target,
    mapGroup,
    statusMeshes,
    statusPosAttrs,
    edgePosAttr,
    faceToCodeByMesh,
    provinceSlices,
    sliceByCode: sliceMap,
    riceTufts,
    riceTuftMesh,
    cloudPuffs,
    cloudMesh,
    arcEntries,
    arrowMesh,
    particleMesh,
    highlightColor,
    defaultArcColor,
    baseElevationRad,
    baseAzimuthRad,
    computeRadiusForAspect,
    dispose: () => {
      for (const g of createdGeos) g.dispose()
      for (const m of createdMats) m.dispose()
    },
  }
}

export function FlowMapScene({
  geoData,
  provinces,
  provincesByCode,
  flows,
  isDark,
  isMobile,
  skipIntro = false,
  onReady,
  onHoverProvince,
  onSelectProvince,
  onLowFps,
}: FlowMapSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const hasPlayedIntroRef = useRef(false)
  const onReadyRef = useRef(onReady)
  const onHoverRef = useRef(onHoverProvince)
  const onSelectRef = useRef(onSelectProvince)
  const onLowFpsRef = useRef(onLowFps)

  onReadyRef.current = onReady
  onHoverRef.current = onHoverProvince
  onSelectRef.current = onSelectProvince
  onLowFpsRef.current = onLowFps

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let disposed = false
    let cleanupInner: (() => void) | null = null

    const initRaf = window.requestAnimationFrame(() => {
      void (async () => {
        if (disposed) return

        const width = Math.max(container.clientWidth, 1)
        const height = Math.max(container.clientHeight, 1)

        const built = await buildFlowMapScene(
          geoData,
          provinces,
          provincesByCode,
          flows,
          isDark,
          isMobile,
          width / height,
          () => disposed,
        )
        if (!built || disposed) {
          built?.dispose()
          return
        }

        await new Promise<void>((resolve) => globalThis.setTimeout(resolve, 0))
        if (disposed) {
          built.dispose()
          return
        }

        let renderer: WebGLRenderer
        try {
          renderer = new WebGLRenderer({
            alpha: true,
            antialias: !isMobile,
            powerPreference: "low-power",
          })
        } catch {
          built.dispose()
          onLowFpsRef.current?.()
          return
        }

        renderer.outputColorSpace = SRGBColorSpace
        renderer.setClearColor(0x000000, 0)
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25))
        renderer.setSize(width, height, false)

        const canvas = renderer.domElement
        canvas.style.width = "100%"
        canvas.style.height = "100%"
        canvas.style.display = "block"
        canvas.style.cursor = "default"
        container.replaceChildren(canvas)

        // State ringan: mikro-parallax kursor (tanpa OrbitControls / pinch berat), hover/klik, intro, & FPS guard
        let isVisible = true
        let hoveredCode: string | null = null
        let pointerTargetX = 0
        let pointerTargetY = 0
        let pointerCurrX = 0
        let pointerCurrY = 0
        let rafId: number | null = null
        let lastFrameTime = performance.now()
        let lastRenderTime = 0
        let elapsedAnim = 0

        const INTRO_TOTAL = 1.15
        const shouldSkipIntro = skipIntro || hasPlayedIntroRef.current
        let introElapsed = shouldSkipIntro ? INTRO_TOTAL : 0
        let introComplete = shouldSkipIntro
        delete container.dataset.introDone

        let benchActive = !isMobile
        let benchStart = 0
        let benchFrames = 0
        let capped30Fps = false

        const raycaster = new Raycaster()
        const pointerNdc = new Vector2()
        const tempObj = new Object3D()
        const tempPt = new Vector3()
        const hasContinuousAnim = !isMobile

        const applyProvinceAndRiceHeights = (dt: number): boolean => {
          let anyChanged = false
          const statusDirty: Record<StatusProvinsi, boolean> = {
            surplus: false,
            balanced: false,
            defisit: false,
          }
          let edgeDirty = false

          for (const slice of built.provinceSlices) {
            const growT = introComplete
              ? 1
              : easeOutCubic((introElapsed - slice.westToEastT * 0.42) / 0.43)
            const targetLift = slice.kodeBps === hoveredCode ? 0.15 : 0
            const prevLift = slice.currentLift
            const liftAlpha = 1 - Math.exp(-14 * dt)
            const nextLift =
              Math.abs(targetLift - prevLift) < 0.002
                ? targetLift
                : prevLift + (targetLift - prevLift) * liftAlpha
            const liftMoved = Math.abs(nextLift - prevLift) > 1e-4
            slice.currentLift = nextLift

            if (!introComplete || liftMoved) {
              anyChanged = true
              statusDirty[slice.status] = true
              edgeDirty = true

              const posAttr = built.statusPosAttrs[slice.status]
              if (posAttr) {
                const arr = posAttr.array as Float32Array
                for (let i = 0; i < slice.meshVertexCount; i++) {
                  const by = slice.meshBaseY[i]
                  arr[(slice.meshStartVertex + i) * 3 + 1] =
                    by > 0.001 ? by * growT + nextLift : nextLift
                }
              }

              if (built.edgePosAttr && slice.edgeVertexCount > 0) {
                const eArr = built.edgePosAttr.array as Float32Array
                for (let i = 0; i < slice.edgeVertexCount; i++) {
                  const by = slice.edgeBaseY[i]
                  eArr[(slice.edgeStartVertex + i) * 3 + 1] =
                    by > 0.001 ? by * growT + nextLift : nextLift
                }
              }
            }
          }

          if (statusDirty.surplus && built.statusPosAttrs.surplus) {
            built.statusPosAttrs.surplus.needsUpdate = true
          }
          if (statusDirty.balanced && built.statusPosAttrs.balanced) {
            built.statusPosAttrs.balanced.needsUpdate = true
          }
          if (statusDirty.defisit && built.statusPosAttrs.defisit) {
            built.statusPosAttrs.defisit.needsUpdate = true
          }
          if (edgeDirty && built.edgePosAttr) {
            built.edgePosAttr.needsUpdate = true
          }

          // Update posisi rumpun padi berhelai runcing (tumbuh bersama ekstrusi & bergoyang halus)
          if (built.riceTuftMesh && built.riceTufts.length > 0) {
            for (let i = 0; i < built.riceTufts.length; i++) {
              const tuft = built.riceTufts[i]
              const slice = built.sliceByCode.get(tuft.kodeBps)
              const lift = slice?.currentLift ?? 0
              const growT = introComplete
                ? 1
                : easeOutCubic((introElapsed - tuft.westToEastT * 0.42 - 0.14) / 0.36)
              const surfaceY =
                tuft.baseY *
                  (introComplete
                    ? 1
                    : easeOutCubic((introElapsed - tuft.westToEastT * 0.42) / 0.43)) +
                lift

              if (growT <= 0.01) {
                built.riceTuftMesh.setMatrixAt(i, ZERO_MATRIX_OBJ.matrix)
                continue
              }

              const breeze = isMobile ? 0 : Math.sin(elapsedAnim * 1.7 + tuft.phase) * 0.07
              const s = tuft.scale * growT

              tempObj.position.set(tuft.x, surfaceY, tuft.z)
              tempObj.rotation.set(breeze * 0.5, tuft.rotY, breeze)
              tempObj.scale.setScalar(s)
              tempObj.updateMatrix()
              built.riceTuftMesh.setMatrixAt(i, tempObj.matrix)
            }
            built.riceTuftMesh.instanceMatrix.needsUpdate = true
          }

          // Update awan low-poly melayang sangat pelan ke timur melintasi lautan Nusantara
          if (built.cloudMesh && built.cloudPuffs.length > 0) {
            for (let i = 0; i < built.cloudPuffs.length; i++) {
              const cp = built.cloudPuffs[i]
              const drift = isMobile ? 0 : elapsedAnim * cp.speed
              // Wrap melingkar halus dari -11 ke +11 di atas peta
              const wrappedX = ((((cp.baseX + drift + 11.5) % 23) + 23) % 23) - 11.5
              const bobY = isMobile ? 0 : Math.sin(elapsedAnim * 0.55 + cp.cloudIdx * 1.4) * 0.06
              tempObj.position.set(wrappedX + cp.offsetX, cp.y + cp.offsetY + bobY, cp.z + cp.offsetZ)
              tempObj.rotation.set(0, cp.cloudIdx * 0.4, 0)
              tempObj.scale.set(cp.sx, cp.sy, cp.sz)
              tempObj.updateMatrix()
              built.cloudMesh.setMatrixAt(i, tempObj.matrix)
            }
            built.cloudMesh.instanceMatrix.needsUpdate = true
          }

          return anyChanged
        }

        const updateFlowsAndParticles = () => {
          const hasHover = hoveredCode !== null
          let particleIdx = 0

          for (let i = 0; i < built.arcEntries.length; i++) {
            const entry = built.arcEntries[i]
            const isRelated =
              hasHover &&
              (entry.flow.dari_kode === hoveredCode || entry.flow.ke_kode === hoveredCode)
            const shouldShow = entry.isTopDefault || isRelated

            let drawProgress = 1
            if (!introComplete) {
              const rankOrder = Math.min(entry.rankIndex, 9)
              const arcStart = 0.52 + rankOrder * 0.036
              drawProgress = easeOutCubic((introElapsed - arcStart) / 0.24)
            }

            const visibleNow = shouldShow && drawProgress > 0.01
            entry.line.visible = visibleNow

            if (visibleNow) {
              const drawCount = Math.max(2, Math.round(entry.totalPoints * drawProgress))
              entry.line.geometry.setDrawRange(0, drawCount)

              if (isRelated) {
                entry.line.material.color.copy(built.highlightColor)
                entry.line.material.opacity = 0.96
              } else if (hasHover) {
                entry.line.material.color.copy(built.defaultArcColor)
                entry.line.material.opacity = 0.14
              } else {
                entry.line.material.color.copy(built.defaultArcColor)
                entry.line.material.opacity = entry.baseOpacity
              }
            }

            if (built.arrowMesh) {
              if (visibleNow && drawProgress >= 0.88) {
                const pulse = isRelated
                  ? 1.24 + Math.sin(elapsedAnim * 6) * 0.1
                  : 0.85 + entry.volumeNorm * 0.32
                const dimScale = hasHover && !isRelated ? 0.55 : 1.0
                tempObj.position.copy(entry.endPoint)
                tempObj.quaternion.copy(entry.endQuat)
                tempObj.scale.setScalar(pulse * dimScale)
                tempObj.updateMatrix()
                built.arrowMesh.setMatrixAt(i, tempObj.matrix)
              } else {
                built.arrowMesh.setMatrixAt(i, ZERO_MATRIX_OBJ.matrix)
              }
            }

            if (built.particleMesh) {
              const showParticles = visibleNow && drawProgress >= 0.95 && (!hasHover || isRelated)
              const speed = 0.22 + entry.volumeNorm * 0.12
              for (let p = 0; p < MAX_PARTICLES_PER_ARC; p++) {
                if (showParticles) {
                  const t = (elapsedAnim * speed + p / MAX_PARTICLES_PER_ARC + i * 0.13) % 1
                  entry.curve.getPointAt(t, tempPt)
                  const envelope = Math.sin(t * Math.PI)
                  const size =
                    (0.65 + entry.volumeNorm * 0.42) *
                    (isRelated ? 1.24 : 1.0) *
                    (0.45 + 0.65 * envelope)
                  tempObj.position.copy(tempPt)
                  tempObj.rotation.set(0, 0, 0)
                  tempObj.scale.setScalar(size)
                  tempObj.updateMatrix()
                  built.particleMesh.setMatrixAt(particleIdx, tempObj.matrix)
                } else {
                  built.particleMesh.setMatrixAt(particleIdx, ZERO_MATRIX_OBJ.matrix)
                }
                particleIdx++
              }
            }
          }

          if (built.arrowMesh) built.arrowMesh.instanceMatrix.needsUpdate = true
          if (built.particleMesh) built.particleMesh.instanceMatrix.needsUpdate = true
        }

        const renderScene = () => {
          renderer.render(built.scene, built.camera)
        }

        const scheduleLoop = () => {
          if (disposed || !isVisible || document.hidden) return
          if (rafId === null) {
            lastFrameTime = performance.now()
            rafId = window.requestAnimationFrame(step)
          }
        }

        const stopLoop = () => {
          if (rafId !== null) {
            window.cancelAnimationFrame(rafId)
            rafId = null
          }
        }

        const pickProvinceAt = (clientX: number, clientY: number): { code: string; rx: number; ry: number } | null => {
          const rect = canvas.getBoundingClientRect()
          if (rect.width <= 0 || rect.height <= 0) return null
          const rx = clientX - rect.left
          const ry = clientY - rect.top
          pointerNdc.x = (rx / rect.width) * 2 - 1
          pointerNdc.y = -(ry / rect.height) * 2 + 1
          raycaster.setFromCamera(pointerNdc, built.camera)

          const hits = raycaster.intersectObjects(built.statusMeshes, false)
          if (hits.length === 0) return null
          const first = hits[0]
          if (first.faceIndex === undefined || first.faceIndex === null) return null
          const lookup = built.faceToCodeByMesh.get(first.object as Mesh)
          const code = lookup?.[first.faceIndex]
          if (!code) return null
          return { code, rx, ry }
        }

        // Mikro-parallax halus mengikuti kursor di seluruh hero (tanpa drag/pinch berat)
        const heroSection = container.closest("section") ?? container
        const handleSectionPointerMove = (e: PointerEvent) => {
          if (isMobile || e.pointerType === "touch") return
          const rect = heroSection.getBoundingClientRect()
          if (rect.width <= 0 || rect.height <= 0) return
          const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1
          const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1
          pointerTargetX = MathUtils.clamp(nx, -1, 1)
          pointerTargetY = MathUtils.clamp(ny, -1, 1)
          scheduleLoop()
        }

        const handleSectionPointerLeave = () => {
          pointerTargetX = 0
          pointerTargetY = 0
          if (hoveredCode !== null) {
            hoveredCode = null
            canvas.style.cursor = "default"
            onHoverRef.current?.(null)
          }
          scheduleLoop()
        }

        const handleCanvasPointerMove = (e: PointerEvent) => {
          if (isMobile || e.pointerType === "touch") return
          const picked = pickProvinceAt(e.clientX, e.clientY)
          const nextCode = picked?.code ?? null
          if (nextCode !== hoveredCode) {
            hoveredCode = nextCode
            canvas.style.cursor = nextCode ? "pointer" : "default"
            scheduleLoop()
          }
          if (picked) {
            onHoverRef.current?.({ kodeBps: picked.code, x: picked.rx, y: picked.ry })
          } else {
            onHoverRef.current?.(null)
          }
        }

        const handleCanvasClick = (e: MouseEvent) => {
          const picked = pickProvinceAt(e.clientX, e.clientY)
          if (picked) {
            onSelectRef.current?.(picked.code)
          }
        }

        if (!isMobile) {
          heroSection.addEventListener("pointermove", handleSectionPointerMove, { passive: true })
          heroSection.addEventListener("pointerleave", handleSectionPointerLeave, { passive: true })
          canvas.addEventListener("pointermove", handleCanvasPointerMove, { passive: true })
        }
        canvas.addEventListener("click", handleCanvasClick)

        applyProvinceAndRiceHeights(0.016)
        updateFlowsAndParticles()
        renderScene()

        const initialStats: FlowMapSceneStats = {
          calls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
        }
        container.dataset.drawCalls = String(initialStats.calls)
        container.dataset.triangles = String(initialStats.triangles)
        onReadyRef.current?.(initialStats)

        const step = (now: number) => {
          rafId = null
          if (disposed || !isVisible || document.hidden) return

          const highRateMode = !capped30Fps && (!introComplete || benchActive)
          const minInterval = highRateMode ? 0 : 1000 / 30
          if (now - lastRenderTime < minInterval) {
            rafId = window.requestAnimationFrame(step)
            return
          }

          const rawDeltaMs = now - lastFrameTime
          const dt = Math.min(rawDeltaMs / 1000, 0.08)
          lastFrameTime = now
          lastRenderTime = now
          elapsedAnim += dt

          if (!introComplete) {
            introElapsed += dt
            if (introElapsed >= INTRO_TOTAL) {
              introElapsed = INTRO_TOTAL
              introComplete = true
              hasPlayedIntroRef.current = true
            }
          }

          // Mikro-parallax halus mengikuti kursor + nafas halus ±1° saat idle (desktop saja)
          let parallaxMoving = false
          if (!isMobile) {
            const prevX = pointerCurrX
            const prevY = pointerCurrY
            const alpha = 1 - Math.exp(-4.5 * dt)
            pointerCurrX += (pointerTargetX - pointerCurrX) * alpha
            pointerCurrY += (pointerTargetY - pointerCurrY) * alpha
            const subtleSway = Math.sin(elapsedAnim * 0.45) * 0.018
            built.mapGroup.rotation.y = pointerCurrX * 0.055 + subtleSway
            built.mapGroup.rotation.x = pointerCurrY * 0.032
            if (Math.abs(pointerCurrX - prevX) > 0.0004 || Math.abs(pointerCurrY - prevY) > 0.0004) {
              parallaxMoving = true
            }
          }

          const heightsMoving = applyProvinceAndRiceHeights(dt)
          updateFlowsAndParticles()
          renderScene()

          if (introComplete && container.dataset.introDone !== "1") {
            container.dataset.introDone = "1"
            container.dataset.drawCalls = String(renderer.info.render.calls)
            container.dataset.triangles = String(renderer.info.render.triangles)
          }

          if (benchActive) {
            // Jeda > 400ms (mis. pindah tab / hidrasi halaman) tidak dihitung sebagai FPS rendah
            if (benchStart === 0 || rawDeltaMs > 400) {
              benchStart = now
              benchFrames = 0
            } else {
              benchFrames++
              const elapsedBench = now - benchStart
              if (elapsedBench >= 2000) {
                const avgFps = (benchFrames * 1000) / elapsedBench
                benchActive = false
                container.dataset.avgFps = String(Math.round(avgFps))
                if (avgFps < 15) {
                  onLowFpsRef.current?.()
                  return
                }
                if (avgFps < 40) {
                  capped30Fps = true
                  container.dataset.fpsCap = "30"
                  if (avgFps < 25) {
                    renderer.setPixelRatio(1)
                    renderer.setSize(
                      Math.max(container.clientWidth, 1),
                      Math.max(container.clientHeight, 1),
                      false,
                    )
                  }
                }
              }
            }
          }

          const needsNext = hasContinuousAnim || !introComplete || heightsMoving || parallaxMoving
          if (needsNext) {
            rafId = window.requestAnimationFrame(step)
          }
        }

        const io = new IntersectionObserver(
          (entries) => {
            isVisible = Boolean(entries[0]?.isIntersecting)
            if (isVisible) {
              if (benchActive) {
                benchStart = 0
                benchFrames = 0
              }
              if (hasContinuousAnim || !introComplete) {
                scheduleLoop()
              }
            } else {
              stopLoop()
            }
          },
          { threshold: 0.02 },
        )
        io.observe(container)

        const handleVisibility = () => {
          if (document.hidden) {
            stopLoop()
          } else if (isVisible && (hasContinuousAnim || !introComplete)) {
            if (benchActive) {
              benchStart = 0
              benchFrames = 0
            }
            scheduleLoop()
          }
        }
        document.addEventListener("visibilitychange", handleVisibility)

        const resizeObserver = new ResizeObserver((entries) => {
          const entry = entries[0]
          if (!entry) return
          const nextW = Math.max(Math.floor(entry.contentRect.width), 1)
          const nextH = Math.max(Math.floor(entry.contentRect.height), 1)
          const nextAspect = nextW / nextH
          built.camera.aspect = nextAspect
          const r = built.computeRadiusForAspect(nextAspect)
          const horiz = r * Math.cos(built.baseElevationRad)
          built.camera.position.set(
            built.target.x + Math.sin(built.baseAzimuthRad) * horiz,
            built.target.y + r * Math.sin(built.baseElevationRad),
            built.target.z + Math.cos(built.baseAzimuthRad) * horiz,
          )
          built.camera.lookAt(built.target)
          built.camera.updateProjectionMatrix()
          renderer.setSize(nextW, nextH, false)
          renderScene()
        })
        resizeObserver.observe(container)

        if (hasContinuousAnim || !introComplete) {
          scheduleLoop()
        }

        cleanupInner = () => {
          stopLoop()
          io.disconnect()
          resizeObserver.disconnect()
          document.removeEventListener("visibilitychange", handleVisibility)
          if (!isMobile) {
            heroSection.removeEventListener("pointermove", handleSectionPointerMove)
            heroSection.removeEventListener("pointerleave", handleSectionPointerLeave)
            canvas.removeEventListener("pointermove", handleCanvasPointerMove)
          }
          canvas.removeEventListener("click", handleCanvasClick)
          built.dispose()
          renderer.dispose()
          if (canvas.parentNode === container) {
            container.removeChild(canvas)
          }
        }
      })()
    })

    return () => {
      disposed = true
      window.cancelAnimationFrame(initRaf)
      cleanupInner?.()
    }
  }, [geoData, provinces, provincesByCode, flows, isDark, isMobile, skipIntro])

  return <div className="h-full w-full" ref={containerRef} />
}
