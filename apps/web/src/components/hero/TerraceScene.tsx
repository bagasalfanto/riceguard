import { useEffect, useRef } from "react"
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Fog,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  Line,
  LineDashedMaterial,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  QuadraticBezierCurve3,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three"
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js"

import type { TerraceSceneStats } from "@/components/hero/RiceTerraceHero"

export interface TerraceSceneProps {
  isDark: boolean
  isMobile: boolean
  onReady?: (stats: TerraceSceneStats) => void
  onLowFps?: () => void
}

/**
 * Konversi nilai CSS custom property (termasuk oklch()) menjadi THREE.Color
 * menggunakan canvas 1x1 milik browser agar 100% sinkron dengan token :root / .dark.
 */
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

interface Palette {
  fog: Color
  hemiSky: Color
  hemiGround: Color
  sunColor: Color
  sunIntensity: number
  hemiIntensity: number
  mountainFar: Color
  mountainMid: Color
  mountainNear: Color
  soilBase: Color
  terraceWall: Color
  bundColor: Color
  waterColor: Color
  pathColor: Color
  paddyShades: Color[]
  trunkColor: Color
  foliageShades: Color[]
  leafShades: Color[]
  hutWall: Color
  hutRoof: Color
  statusSurplus: Color
  statusBalanced: Color
  statusDefisit: Color
  arcColor: Color
}

function buildPalette(isDark: boolean): Palette {
  const primary = resolveCssTokenToColor("--primary", "#1f6b43")
  const seq1 = resolveCssTokenToColor("--seq-1", "#e2f0e4")
  const seq2 = resolveCssTokenToColor("--seq-2", "#beddc5")
  const seq3 = resolveCssTokenToColor("--seq-3", "#8ec39c")
  const seq4 = resolveCssTokenToColor("--seq-4", "#5aa173")
  const seq5 = resolveCssTokenToColor("--seq-5", "#2f7b50")
  const accentLime = resolveCssTokenToColor("--accent-lime", "#b6e047")
  const statusSurplus = resolveCssTokenToColor("--status-surplus", "#2b8a57")
  const statusBalanced = resolveCssTokenToColor("--status-balanced", "#d9a426")
  const statusDefisit = resolveCssTokenToColor("--status-defisit", "#d6453a")

  if (isDark) {
    const nightFog = new Color("#132533")
    return {
      fog: nightFog,
      hemiSky: new Color("#5886a6"),
      hemiGround: new Color("#16261d"),
      sunColor: new Color("#bedcf0"),
      sunIntensity: 1.15,
      hemiIntensity: 0.78,
      mountainFar: new Color("#1f3a4d"),
      mountainMid: new Color("#214346"),
      mountainNear: new Color("#1f4536"),
      soilBase: new Color("#162319"),
      terraceWall: new Color("#2c3f2a"),
      bundColor: new Color("#3c5434"),
      waterColor: new Color("#2e7382"),
      pathColor: new Color("#615642"),
      paddyShades: [
        new Color("#245236"),
        new Color("#2f6840"),
        new Color("#3f7b46"),
        new Color("#5c873f"),
        new Color("#81903a"),
        new Color("#a3953e"),
      ],
      trunkColor: new Color("#523e2c"),
      foliageShades: [new Color("#215437"), new Color("#2f6b40"), new Color("#438049")],
      leafShades: [accentLime.clone(), new Color("#6bb56e"), new Color("#d9c25b")],
      hutWall: new Color("#785e43"),
      hutRoof: new Color("#4f3a25"),
      statusSurplus,
      statusBalanced,
      statusDefisit,
      arcColor: new Color("#e2efe5"),
    }
  }

  // Mode terang: kabut pegunungan pagi cerah agar judul --primary di belakang gunung kontras tajam
  const skyFog = seq1.clone().lerp(seq2, 0.22)
  const mistyFar = seq2.clone().lerp(seq1, 0.45)
  const mistyMid = seq3.clone().lerp(seq1, 0.34)
  const mistyNear = seq4.clone().lerp(seq2, 0.36)

  const paddyGold = statusBalanced.clone().lerp(accentLime, 0.36)
  const paddyYoung = accentLime.clone().lerp(seq2, 0.35)
  const paddyMid = seq4.clone().lerp(accentLime, 0.25)
  const paddyDeep = seq5.clone().lerp(primary, 0.22)
  const paddyRipe = statusBalanced.clone().lerp(new Color("#edd166"), 0.48)

  return {
    fog: skyFog,
    hemiSky: seq1.clone().lerp(new Color("#ffffff"), 0.62),
    hemiGround: new Color("#7b6a4e"),
    sunColor: new Color("#fff8e8"),
    sunIntensity: 1.52,
    hemiIntensity: 1.08,
    mountainFar: mistyFar,
    mountainMid: mistyMid,
    mountainNear: mistyNear,
    soilBase: new Color("#5e4f38"),
    terraceWall: new Color("#7a684a"),
    bundColor: new Color("#94815b"),
    waterColor: new Color("#5cb6bf"),
    pathColor: new Color("#d8c8a5"),
    paddyShades: [paddyDeep, seq4.clone(), paddyMid, paddyYoung, paddyGold, paddyRipe],
    trunkColor: new Color("#7f5d3f"),
    foliageShades: [primary.clone(), seq5.clone(), paddyMid.clone()],
    leafShades: [accentLime.clone(), paddyMid.clone(), paddyGold.clone()],
    hutWall: new Color("#c29768"),
    hutRoof: new Color("#855c36"),
    statusSurplus,
    statusBalanced,
    statusDefisit,
    arcColor: primary.clone().lerp(new Color("#ffffff"), 0.28),
  }
}

interface LeafParticle {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  rotX: number
  rotY: number
  rotZ: number
  vRot: number
  phase: number
  scale: number
}

interface AnimatedMarker {
  mesh: Mesh
  baseY: number
  phase: number
}

interface BuiltScene {
  scene: Scene
  camera: PerspectiveCamera
  target: Vector3
  worldGroup: Group
  leavesMesh: InstancedMesh | null
  leafParticles: LeafParticle[]
  markers: AnimatedMarker[]
  dispose: () => void
}

function buildTerraceScene(isDark: boolean, isMobile: boolean, aspect: number): BuiltScene {
  const palette = buildPalette(isDark)
  const scene = new Scene()
  scene.fog = new Fog(palette.fog, 19, 54)

  // Kamera disetel agar puncak gunung menyentuh ~20-30% kaki "RiceGuard" (tetap terbaca utuh)
  // sementara terasering memenuhi penuh dari tepi kiri ke kanan hingga tepi bawah hero.
  const camera = new PerspectiveCamera(isMobile ? 46 : 38, aspect, 0.5, 130)
  camera.position.set(0, 5.25, isMobile ? 16.5 : 15.6)
  const target = new Vector3(0, 1.25, -1.5)
  camera.lookAt(target)

  const geometries: BufferGeometry[] = []
  const materials: Array<MeshLambertMaterial | MeshBasicMaterial | LineDashedMaterial> = []

  const trackGeo = <T extends BufferGeometry>(geo: T): T => {
    geometries.push(geo)
    return geo
  }
  const trackMat = <T extends MeshLambertMaterial | MeshBasicMaterial | LineDashedMaterial>(
    mat: T,
  ): T => {
    materials.push(mat)
    return mat
  }

  // Pencahayaan ringan: 1 directional light + 1 hemisphere light (tanpa shadow map / HDR)
  const hemiLight = new HemisphereLight(palette.hemiSky, palette.hemiGround, palette.hemiIntensity)
  scene.add(hemiLight)

  const dirLight = new DirectionalLight(palette.sunColor, palette.sunIntensity)
  dirLight.position.set(11, 16, 13)
  scene.add(dirLight)

  const worldGroup = new Group()
  scene.add(worldGroup)

  // 1. Pegunungan latar berkabut: lebar penuh memenuhi cakrawala kiri-kanan,
  //    puncak tepat di y ~4.1-4.8 agar membingkai & berlapis di bagian bawah huruf "RiceGuard"
  const mountMatFar = trackMat(
    new MeshLambertMaterial({ color: palette.mountainFar, flatShading: true }),
  )
  const mountMatMid = trackMat(
    new MeshLambertMaterial({ color: palette.mountainMid, flatShading: true }),
  )
  const mountMatNear = trackMat(
    new MeshLambertMaterial({ color: palette.mountainNear, flatShading: true }),
  )

  const mountGeoLeft = trackGeo(new ConeGeometry(11.5, 7.6, 7))
  const mountLeft = new Mesh(mountGeoLeft, mountMatFar)
  mountLeft.position.set(-10.8, 0.7, -15.5)
  mountLeft.rotation.y = 0.35
  worldGroup.add(mountLeft)

  const mountGeoCenter = trackGeo(new ConeGeometry(12.2, 8.2, 7))
  const mountCenter = new Mesh(mountGeoCenter, mountMatMid)
  mountCenter.position.set(2.4, 0.75, -16.8)
  mountCenter.rotation.y = 0.9
  worldGroup.add(mountCenter)

  const mountGeoRight = trackGeo(new IcosahedronGeometry(8.8, 1))
  const mountRight = new Mesh(mountGeoRight, mountMatNear)
  mountRight.position.set(14.5, -1.2, -13.5)
  mountRight.scale.set(1.55, 0.72, 1.0)
  worldGroup.add(mountRight)

  // Bukit penutup sisi kiri jauh agar tak ada celah langit saat kamera di-orbit +25 deg
  const mountGeoFarLeft = trackGeo(new IcosahedronGeometry(8.2, 1))
  const mountFarLeft = new Mesh(mountGeoFarLeft, mountMatNear)
  mountFarLeft.position.set(-18.5, -1.4, -12.0)
  mountFarLeft.scale.set(1.4, 0.68, 1.0)
  worldGroup.add(mountFarLeft)

  // 2. Alas lembah lebar penuh di bawah terasering (mencegah celah saat drag ±25 deg)
  const baseGeo = trackGeo(new BoxGeometry(76, 6.0, 42))
  const baseMat = trackMat(new MeshLambertMaterial({ color: palette.soilBase, flatShading: true }))
  const baseMesh = new Mesh(baseGeo, baseMat)
  baseMesh.position.set(0, -4.4, 1.0)
  worldGroup.add(baseMesh)

  // 3. Terasering 7 undakan penuh kiri-ke-kanan sampai tepi bawah layar (5 segmen per undakan = 35 petak)
  const unitBox = trackGeo(new BoxGeometry(1, 1, 1))
  const paddyMat = trackMat(new MeshLambertMaterial({ color: 0xffffff, flatShading: true }))
  const wallMat = trackMat(new MeshLambertMaterial({ color: palette.terraceWall, flatShading: true }))
  const bundMat = trackMat(new MeshLambertMaterial({ color: palette.bundColor, flatShading: true }))

  const tierConfigs = [
    { y: 2.25, z: -8.6, depth: 2.8, totalWidth: 44.0, curveOffset: 0.75 },
    { y: 1.68, z: -6.0, depth: 2.9, totalWidth: 46.0, curveOffset: 0.6 },
    { y: 1.12, z: -3.4, depth: 2.9, totalWidth: 48.0, curveOffset: 0.48 },
    { y: 0.56, z: -0.75, depth: 3.0, totalWidth: 50.0, curveOffset: 0.36 },
    { y: 0.0, z: 1.95, depth: 3.1, totalWidth: 52.0, curveOffset: 0.24 },
    { y: -0.56, z: 4.75, depth: 3.3, totalWidth: 54.0, curveOffset: 0.14 },
    { y: -1.12, z: 7.75, depth: 3.8, totalWidth: 58.0, curveOffset: 0.06 },
  ]

  const segmentsPerTier = 5
  const paddyCount = tierConfigs.length * segmentsPerTier
  const paddyInst = new InstancedMesh(unitBox, paddyMat, paddyCount)
  const wallInst = new InstancedMesh(unitBox, wallMat, paddyCount)
  const bundInst = new InstancedMesh(unitBox, bundMat, paddyCount)

  // Pola warna sawah tropis (hijau subur, hijau muda tunas, kuning padi matang)
  const shadePattern = [
    [0, 1, 2, 1, 0],
    [1, 3, 4, 2, 1],
    [2, 4, 5, 3, 2],
    [1, 0, 2, 4, 3],
    [3, 5, 1, 3, 2],
    [4, 2, 3, 0, 5],
    [2, 4, 0, 2, 1],
  ]

  const dummy = new Object3D()
  let pIdx = 0

  for (let t = 0; t < tierConfigs.length; t++) {
    const cfg = tierConfigs[t]
    const segW = cfg.totalWidth / segmentsPerTier

    for (let s = 0; s < segmentsPerTier; s++) {
      // s: 0..4 -> offset -2, -1, 0, +1, +2
      const rel = s - 2
      const x = rel * segW * 0.94
      const zCurve = rel * rel * cfg.curveOffset * 0.32 - cfg.curveOffset * 0.45
      const rotY = -rel * 0.045
      const w = segW * 1.07

      // Permukaan petak sawah
      dummy.position.set(x, cfg.y, cfg.z + zCurve)
      dummy.rotation.set(0, rotY, 0)
      dummy.scale.set(w, 0.34, cfg.depth)
      dummy.updateMatrix()
      paddyInst.setMatrixAt(pIdx, dummy.matrix)
      const shadeIdx = shadePattern[t][s] % palette.paddyShades.length
      paddyInst.setColorAt(pIdx, palette.paddyShades[shadeIdx])

      // Dinding tanah terasering
      const wallHeight = cfg.y + 2.4
      dummy.position.set(x, cfg.y - wallHeight / 2 - 0.12, cfg.z + zCurve + 0.05)
      dummy.rotation.set(0, rotY, 0)
      dummy.scale.set(w * 0.99, wallHeight, cfg.depth * 0.96)
      dummy.updateMatrix()
      wallInst.setMatrixAt(pIdx, dummy.matrix)

      // Pematang tepi depan
      dummy.position.set(x, cfg.y + 0.21, cfg.z + zCurve + cfg.depth * 0.47)
      dummy.rotation.set(0, rotY, 0)
      dummy.scale.set(w * 1.01, 0.15, 0.22)
      dummy.updateMatrix()
      bundInst.setMatrixAt(pIdx, dummy.matrix)

      pIdx++
    }
  }
  paddyInst.instanceMatrix.needsUpdate = true
  if (paddyInst.instanceColor) paddyInst.instanceColor.needsUpdate = true
  wallInst.instanceMatrix.needsUpdate = true
  bundInst.instanceMatrix.needsUpdate = true
  worldGroup.add(wallInst, paddyInst, bundInst)

  // 4. Jalur irigasi air bertangga (kiri) & jalan setapak petani (kanan)
  const waterMat = trackMat(
    new MeshLambertMaterial({ color: palette.waterColor, flatShading: true }),
  )
  const waterInst = new InstancedMesh(unitBox, waterMat, tierConfigs.length)
  const pathMat = trackMat(new MeshLambertMaterial({ color: palette.pathColor, flatShading: true }))
  const pathInst = new InstancedMesh(unitBox, pathMat, tierConfigs.length)

  for (let t = 0; t < tierConfigs.length; t++) {
    const cfg = tierConfigs[t]
    dummy.position.set(-2.6 - t * 0.16, cfg.y + 0.2, cfg.z - cfg.curveOffset * 0.15)
    dummy.rotation.set(0, 0.06, 0)
    dummy.scale.set(0.58, 0.09, cfg.depth * 1.07)
    dummy.updateMatrix()
    waterInst.setMatrixAt(t, dummy.matrix)

    dummy.position.set(3.2 + t * 0.14, cfg.y + 0.21, cfg.z - cfg.curveOffset * 0.15)
    dummy.rotation.set(0, -0.05, 0)
    dummy.scale.set(0.72, 0.1, cfg.depth * 1.07)
    dummy.updateMatrix()
    pathInst.setMatrixAt(t, dummy.matrix)
  }
  waterInst.instanceMatrix.needsUpdate = true
  pathInst.instanceMatrix.needsUpdate = true
  worldGroup.add(waterInst, pathInst)

  // 5. Gubuk sawah tradisional (Saung): 2 box + 1 piramida atap
  const hutGroup = new Group()
  hutGroup.position.set(4.15, 1.32, -3.3)
  hutGroup.rotation.y = -0.34

  const hutDeckGeo = trackGeo(new BoxGeometry(1.42, 0.28, 1.2))
  const hutWallMat = trackMat(
    new MeshLambertMaterial({ color: palette.hutWall, flatShading: true }),
  )
  const hutDeck = new Mesh(hutDeckGeo, hutWallMat)
  hutDeck.position.y = 0.14
  hutGroup.add(hutDeck)

  const hutBodyGeo = trackGeo(new BoxGeometry(1.08, 0.7, 0.94))
  const hutBody = new Mesh(hutBodyGeo, hutWallMat)
  hutBody.position.y = 0.63
  hutGroup.add(hutBody)

  const hutRoofGeo = trackGeo(new ConeGeometry(1.22, 0.8, 4))
  const hutRoofMat = trackMat(
    new MeshLambertMaterial({ color: palette.hutRoof, flatShading: true }),
  )
  const hutRoof = new Mesh(hutRoofGeo, hutRoofMat)
  hutRoof.position.y = 1.34
  hutRoof.rotation.y = Math.PI / 4
  hutGroup.add(hutRoof)
  worldGroup.add(hutGroup)

  // 6. Pohon palem/kelapa & peneduh (InstancedMesh: maks 12 desktop, 6 mobile = 2 draw calls)
  const allTreeSpecs = [
    // 6 pohon utama (tampil di desktop maupun mobile)
    { x: -6.4, y: 2.38, z: -8.3, h: 2.25, r: 0.74, lean: 0.12, palm: true },
    { x: 2.4, y: 2.38, z: -8.4, h: 2.3, r: 0.76, lean: -0.1, palm: true },
    { x: -5.6, y: 1.25, z: -3.2, h: 2.0, r: 0.68, lean: 0.14, palm: true },
    { x: 6.4, y: 1.82, z: -5.8, h: 1.85, r: 0.72, lean: -0.09, palm: false },
    { x: -7.8, y: 0.7, z: -0.6, h: 1.85, r: 0.66, lean: 0.1, palm: false },
    { x: 7.4, y: 0.7, z: -0.5, h: 2.0, r: 0.68, lean: -0.12, palm: true },
    // 6 pohon pelengkap (desktop saja)
    { x: -3.2, y: 2.38, z: -8.6, h: 1.75, r: 0.62, lean: -0.07, palm: false },
    { x: 6.2, y: 2.38, z: -8.1, h: 1.95, r: 0.7, lean: 0.08, palm: true },
    { x: -10.2, y: 1.82, z: -5.5, h: 2.05, r: 0.74, lean: 0.09, palm: true },
    { x: 10.6, y: 1.25, z: -2.9, h: 1.9, r: 0.7, lean: -0.09, palm: false },
    { x: -9.4, y: 0.15, z: 2.2, h: 1.7, r: 0.64, lean: 0.08, palm: true },
    { x: 9.2, y: 0.15, z: 2.3, h: 1.85, r: 0.66, lean: -0.11, palm: true },
  ]
  const treeSpecs = isMobile ? allTreeSpecs.slice(0, 6) : allTreeSpecs

  const trunkGeo = trackGeo(new CylinderGeometry(0.065, 0.13, 1, 5))
  const trunkMat = trackMat(
    new MeshLambertMaterial({ color: palette.trunkColor, flatShading: true }),
  )
  const crownGeo = trackGeo(new IcosahedronGeometry(0.65, 0))
  const crownMat = trackMat(new MeshLambertMaterial({ color: 0xffffff, flatShading: true }))

  const trunkInst = new InstancedMesh(trunkGeo, trunkMat, treeSpecs.length)
  const crownInst = new InstancedMesh(crownGeo, crownMat, treeSpecs.length * 2)

  for (let i = 0; i < treeSpecs.length; i++) {
    const tr = treeSpecs[i]
    dummy.position.set(tr.x, tr.y + tr.h * 0.5, tr.z)
    dummy.rotation.set(0, i * 0.7, tr.lean)
    dummy.scale.set(1, tr.h, 1)
    dummy.updateMatrix()
    trunkInst.setMatrixAt(i, dummy.matrix)

    const topX = tr.x - Math.sin(tr.lean) * tr.h * 0.45
    const topY = tr.y + tr.h + 0.15

    dummy.position.set(topX, topY, tr.z)
    dummy.rotation.set(i * 0.3, i * 0.8, 0)
    if (tr.palm) {
      dummy.scale.set(tr.r * 1.48, tr.r * 0.5, tr.r * 1.48)
    } else {
      dummy.scale.set(tr.r * 1.05, tr.r * 0.92, tr.r * 1.05)
    }
    dummy.updateMatrix()
    crownInst.setMatrixAt(i * 2, dummy.matrix)
    crownInst.setColorAt(i * 2, palette.foliageShades[i % palette.foliageShades.length])

    dummy.position.set(topX + (tr.palm ? 0.08 : -0.18), topY + (tr.palm ? 0.24 : 0.34), tr.z + 0.06)
    dummy.rotation.set(0.4, i * 1.1, 0.2)
    dummy.scale.set(tr.r * 0.78, tr.r * (tr.palm ? 0.38 : 0.72), tr.r * 0.78)
    dummy.updateMatrix()
    crownInst.setMatrixAt(i * 2 + 1, dummy.matrix)
    crownInst.setColorAt(i * 2 + 1, palette.foliageShades[(i + 1) % palette.foliageShades.length])
  }
  trunkInst.instanceMatrix.needsUpdate = true
  crownInst.instanceMatrix.needsUpdate = true
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true
  worldGroup.add(trunkInst, crownInst)

  // 7. 3 Marker Status Melayang (Surplus hijau, Seimbang kuning, Defisit merah) + garis putus-putus alokasi
  const markerPoints = [
    { pos: new Vector3(-4.0, 2.25, -3.1), groundY: 1.25, color: palette.statusSurplus }, // Surplus
    { pos: new Vector3(-0.25, 2.75, -5.6), groundY: 1.82, color: palette.statusBalanced }, // Seimbang
    { pos: new Vector3(3.95, 1.65, -0.5), groundY: 0.7, color: palette.statusDefisit }, // Defisit
  ]

  const markerGeo = trackGeo(new IcosahedronGeometry(0.28, 0))
  const pinStemGeo = trackGeo(new CylinderGeometry(0.025, 0.025, 1, 5))
  const pinStemMat = trackMat(
    new MeshBasicMaterial({ color: palette.arcColor, transparent: true, opacity: 0.56 }),
  )
  const stemInst = new InstancedMesh(pinStemGeo, pinStemMat, markerPoints.length)
  const markers: AnimatedMarker[] = []

  markerPoints.forEach((mp, idx) => {
    const markerMat = trackMat(
      new MeshLambertMaterial({
        color: mp.color,
        emissive: mp.color,
        emissiveIntensity: isDark ? 0.42 : 0.18,
        flatShading: true,
      }),
    )
    const orb = new Mesh(markerGeo, markerMat)
    orb.position.copy(mp.pos)
    orb.rotation.set(0.3, idx * 0.8, 0.2)
    worldGroup.add(orb)
    markers.push({ mesh: orb, baseY: mp.pos.y, phase: idx * 1.8 })

    const stemH = mp.pos.y - mp.groundY
    dummy.position.set(mp.pos.x, mp.groundY + stemH / 2, mp.pos.z)
    dummy.rotation.set(0, 0, 0)
    dummy.scale.set(1, stemH, 1)
    dummy.updateMatrix()
    stemInst.setMatrixAt(idx, dummy.matrix)
  })
  stemInst.instanceMatrix.needsUpdate = true
  worldGroup.add(stemInst)

  // Garis putus-putus tipis melengkung: isyarat "alokasi dari surplus ke defisit"
  const arcMat = trackMat(
    new LineDashedMaterial({
      color: palette.arcColor,
      dashSize: 0.34,
      gapSize: 0.22,
      transparent: true,
      opacity: isDark ? 0.74 : 0.66,
    }),
  )

  const curveSurplusToDeficit = new QuadraticBezierCurve3(
    markerPoints[0].pos.clone(),
    new Vector3(0.0, 4.15, -1.8),
    markerPoints[2].pos.clone(),
  )
  const arcGeo1 = trackGeo(new BufferGeometry().setFromPoints(curveSurplusToDeficit.getPoints(28)))
  const arcLine1 = new Line(arcGeo1, arcMat)
  arcLine1.computeLineDistances()
  worldGroup.add(arcLine1)

  const curveSurplusToBalanced = new QuadraticBezierCurve3(
    markerPoints[0].pos.clone(),
    new Vector3(-2.15, 3.55, -4.45),
    markerPoints[1].pos.clone(),
  )
  const arcGeo2 = trackGeo(new BufferGeometry().setFromPoints(curveSurplusToBalanced.getPoints(20)))
  const arcLine2 = new Line(arcGeo2, arcMat)
  arcLine2.computeLineDistances()
  worldGroup.add(arcLine2)

  // 8. Partikel daun padi melayang pelan (maks 12 instance di desktop; ditiadakan di mobile)
  let leavesMesh: InstancedMesh | null = null
  const leafParticles: LeafParticle[] = []

  if (!isMobile) {
    const leafCount = 12
    const leafGeo = trackGeo(new PlaneGeometry(0.24, 0.1))
    const leafMat = trackMat(
      new MeshLambertMaterial({
        color: 0xffffff,
        side: DoubleSide,
        flatShading: true,
      }),
    )
    leavesMesh = new InstancedMesh(leafGeo, leafMat, leafCount)

    for (let i = 0; i < leafCount; i++) {
      // Distribusi deterministik melintasi diorama agar rapi sejak frame pertama
      const t = i / leafCount
      const particle: LeafParticle = {
        x: -10 + t * 20 + ((i % 3) - 1) * 1.4,
        y: 1.2 + (i % 5) * 0.92,
        z: -5.5 + (i % 4) * 3.1,
        vx: 0.42 + (i % 3) * 0.14,
        vy: -0.12 - (i % 2) * 0.05,
        vz: 0.08 + (i % 3) * 0.04,
        rotX: i * 0.7,
        rotY: i * 1.1,
        rotZ: i * 0.5,
        vRot: 0.65 + (i % 3) * 0.25,
        phase: i * 0.9,
        scale: 0.75 + (i % 4) * 0.18,
      }
      leafParticles.push(particle)

      dummy.position.set(particle.x, particle.y, particle.z)
      dummy.rotation.set(particle.rotX, particle.rotY, particle.rotZ)
      dummy.scale.setScalar(particle.scale)
      dummy.updateMatrix()
      leavesMesh.setMatrixAt(i, dummy.matrix)
      leavesMesh.setColorAt(i, palette.leafShades[i % palette.leafShades.length])
    }
    leavesMesh.instanceMatrix.needsUpdate = true
    if (leavesMesh.instanceColor) leavesMesh.instanceColor.needsUpdate = true
    worldGroup.add(leavesMesh)
  }

  return {
    scene,
    camera,
    target,
    worldGroup,
    leavesMesh,
    leafParticles,
    markers,
    dispose: () => {
      for (const geo of geometries) geo.dispose()
      for (const mat of materials) mat.dispose()
    },
  }
}

export function TerraceScene({ isDark, isMobile, onReady, onLowFps }: TerraceSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const onReadyRef = useRef(onReady)
  const onLowFpsRef = useRef(onLowFps)
  onReadyRef.current = onReady
  onLowFpsRef.current = onLowFps

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let disposed = false
    let cleanupInner: (() => void) | null = null

    // Tunggu 1 rAF agar class `.dark` dari TemaProvider sudah pasti tersinkronisasi di <html>
    // sebelum getComputedStyle membaca token OKLCH :root / .dark.
    const initRaf = window.requestAnimationFrame(() => {
      if (disposed) return

      const width = Math.max(container.clientWidth, 1)
      const height = Math.max(container.clientHeight, 1)

      let renderer: WebGLRenderer
      try {
        renderer = new WebGLRenderer({
          alpha: true,
          antialias: !isMobile,
          powerPreference: "low-power",
        })
      } catch {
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
      // Di mobile izinkan scroll vertikal halaman lancar sementara drag horizontal memutar scene
      canvas.style.touchAction = isMobile ? "pan-y" : "none"
      canvas.style.cursor = isMobile ? "grab" : "grab"
      container.replaceChildren(canvas)

      const built = buildTerraceScene(isDark, isMobile, width / height)

      // OrbitControls terbatas: tanpa zoom & tanpa pan, azimuth ±25° (±0.45 rad), polar sempit
      const controls = new OrbitControls(built.camera, canvas)
      controls.target.copy(built.target)
      controls.enableZoom = false
      controls.enablePan = false
      controls.enableDamping = true
      controls.dampingFactor = 0.06
      controls.rotateSpeed = isMobile ? 0.55 : 0.48
      controls.minAzimuthAngle = -0.45
      controls.maxAzimuthAngle = 0.45
      controls.update()

      const basePolar = controls.getPolarAngle()
      if (isMobile) {
        // Mobile: drag horizontal saja
        controls.minPolarAngle = basePolar
        controls.maxPolarAngle = basePolar
      } else {
        controls.minPolarAngle = Math.max(0.85, basePolar - 0.075)
        controls.maxPolarAngle = Math.min(Math.PI / 2 - 0.08, basePolar + 0.075)
      }

      const baseOffset = built.camera.position.clone().sub(built.target)
      const baseRadius = Math.hypot(baseOffset.x, baseOffset.z)
      const baseCamY = built.camera.position.y

      // State interaksi, sway, parallax, visibility & frameloop="demand"
      let isVisible = true
      let isDragging = false
      let userHasInteracted = false
      let dampingFramesLeft = 0
      let pointerTargetX = 0
      let pointerTargetY = 0
      let pointerCurrX = 0
      let pointerCurrY = 0
      let rafId: number | null = null
      let lastFrameTime = performance.now()
      let lastRenderTime = 0
      let elapsedAnim = 0

      // Benchmark 2 detik pertama untuk fallback otomatis bila FPS rata-rata < 40
      let benchActive = !isMobile
      let benchStart = 0
      let benchFrames = 0

      const leafDummy = new Object3D()
      const hasContinuousAnim = !isMobile

      const handleControlStart = () => {
        isDragging = true
        userHasInteracted = true
        dampingFramesLeft = 90
        canvas.style.cursor = "grabbing"
        scheduleLoop()
      }

      const handleControlEnd = () => {
        isDragging = false
        dampingFramesLeft = 75
        canvas.style.cursor = "grab"
        scheduleLoop()
      }

      const handleControlChange = () => {
        if (isDragging) {
          dampingFramesLeft = 75
        }
        scheduleLoop()
      }

      controls.addEventListener("start", handleControlStart)
      controls.addEventListener("end", handleControlEnd)
      controls.addEventListener("change", handleControlChange)

      // Parallax pointer halus (desktop saja, mendengarkan pointer di hero ancestor)
      const heroSection = container.closest("section") ?? container
      const handlePointerMove = (e: PointerEvent) => {
        if (isMobile || e.pointerType === "touch") return
        const rect = heroSection.getBoundingClientRect()
        if (rect.width <= 0 || rect.height <= 0) return
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1
        pointerTargetX = MathUtils.clamp(nx, -1, 1)
        pointerTargetY = MathUtils.clamp(ny, -1, 1)
        scheduleLoop()
      }

      const handlePointerLeave = () => {
        pointerTargetX = 0
        pointerTargetY = 0
        scheduleLoop()
      }

      if (!isMobile) {
        heroSection.addEventListener("pointermove", handlePointerMove, { passive: true })
        heroSection.addEventListener("pointerleave", handlePointerLeave, { passive: true })
      }

      const renderScene = () => {
        renderer.render(built.scene, built.camera)
      }

      // Render pertama segera agar canvas siap & metrik renderer.info akurat
      renderScene()
      const stats: TerraceSceneStats = {
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
      }
      container.dataset.drawCalls = String(stats.calls)
      container.dataset.triangles = String(stats.triangles)
      onReadyRef.current?.(stats)

      const step = (now: number) => {
        rafId = null
        if (disposed || !isVisible || document.hidden) return

        const highRateMode = isDragging || dampingFramesLeft > 0 || benchActive
        // Throttle: ~30 fps saat idle, 60 fps saat drag / damping / benchmark awal 2 detik
        const minInterval = highRateMode ? 0 : 1000 / 30
        if (now - lastRenderTime < minInterval) {
          rafId = window.requestAnimationFrame(step)
          return
        }

        const dt = Math.min((now - lastFrameTime) / 1000, 0.08)
        lastFrameTime = now
        lastRenderTime = now
        elapsedAnim += dt

        // 1. Auto-sway pelan saat idle di desktop; berhenti saat user drag
        if (!isMobile && !userHasInteracted) {
          const swayAzimuth = Math.sin(elapsedAnim * 0.34) * 0.095
          const swayBobY = Math.sin(elapsedAnim * 0.24) * 0.14
          built.camera.position.x = built.target.x + Math.sin(swayAzimuth) * baseRadius
          built.camera.position.z = built.target.z + Math.cos(swayAzimuth) * baseRadius
          built.camera.position.y = baseCamY + swayBobY
          built.camera.lookAt(built.target)
        } else {
          controls.update()
        }

        if (!isDragging && dampingFramesLeft > 0) {
          dampingFramesLeft--
        }

        // 2. Parallax pointer lembut di desktop
        let parallaxMoving = false
        if (!isMobile) {
          const prevX = pointerCurrX
          const prevY = pointerCurrY
          const lerpAlpha = 1 - Math.exp(-5.5 * dt)
          pointerCurrX += (pointerTargetX - pointerCurrX) * lerpAlpha
          pointerCurrY += (pointerTargetY - pointerCurrY) * lerpAlpha
          built.worldGroup.rotation.y = pointerCurrX * 0.038
          built.worldGroup.rotation.x = pointerCurrY * 0.016
          if (Math.abs(pointerCurrX - prevX) > 0.0004 || Math.abs(pointerCurrY - prevY) > 0.0004) {
            parallaxMoving = true
          }
        }

        // 3. Partikel daun padi melayang pelan & bobbing halus marker status (desktop saja)
        if (!isMobile && built.leavesMesh) {
          for (let i = 0; i < built.leafParticles.length; i++) {
            const p = built.leafParticles[i]
            p.x += p.vx * dt
            p.y += (p.vy + Math.sin(elapsedAnim * 1.4 + p.phase) * 0.14) * dt
            p.z += p.vz * dt
            p.rotX += p.vRot * 0.7 * dt
            p.rotY += p.vRot * dt
            p.rotZ += p.vRot * 0.5 * dt

            if (p.x > 13.5 || p.y < -0.4) {
              p.x = -13.5 - (i % 3) * 0.8
              p.y = 3.2 + (i % 5) * 0.65
              p.z = -5.8 + (i % 4) * 3.0
            }

            leafDummy.position.set(p.x, p.y, p.z)
            leafDummy.rotation.set(p.rotX, p.rotY, p.rotZ)
            leafDummy.scale.setScalar(p.scale)
            leafDummy.updateMatrix()
            built.leavesMesh.setMatrixAt(i, leafDummy.matrix)
          }
          built.leavesMesh.instanceMatrix.needsUpdate = true
        }

        if (!isMobile) {
          for (const mk of built.markers) {
            mk.mesh.position.y = mk.baseY + Math.sin(elapsedAnim * 1.55 + mk.phase) * 0.075
            mk.mesh.rotation.y += 0.32 * dt
          }
        }

        renderScene()

        // 4. Evaluasi FPS 2 detik pertama: bila < 40 fps, otomatis turun ke mode foto statis
        if (benchActive) {
          if (benchStart === 0) {
            benchStart = now
            benchFrames = 0
          } else {
            benchFrames++
            const benchElapsed = now - benchStart
            if (benchElapsed >= 2000) {
              const avgFps = (benchFrames * 1000) / benchElapsed
              benchActive = false
              container.dataset.avgFps = String(Math.round(avgFps))
              if (avgFps < 40) {
                onLowFpsRef.current?.()
                return
              }
            }
          }
        }

        // frameloop="demand": lanjutkan rAF hanya jika memang ada sesuatu yang bergerak
        const needsNextFrame =
          hasContinuousAnim || isDragging || dampingFramesLeft > 0 || parallaxMoving
        if (needsNextFrame) {
          rafId = window.requestAnimationFrame(step)
        }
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

      // Berhenti total saat hero keluar dari viewport
      const io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0]
          isVisible = Boolean(entry?.isIntersecting)
          if (isVisible) {
            if (benchActive) {
              benchStart = 0
              benchFrames = 0
            }
            if (hasContinuousAnim || dampingFramesLeft > 0) {
              scheduleLoop()
            }
          } else {
            stopLoop()
          }
        },
        { threshold: 0.02 },
      )
      io.observe(container)

      // Berhenti total saat tab browser tidak aktif
      const handleVisibility = () => {
        if (document.hidden) {
          stopLoop()
        } else if (isVisible) {
          if (benchActive) {
            benchStart = 0
            benchFrames = 0
          }
          if (hasContinuousAnim || dampingFramesLeft > 0) {
            scheduleLoop()
          }
        }
      }
      document.addEventListener("visibilitychange", handleVisibility)

      // Resize observer untuk aspek rasio presisi
      const resizeObserver = new ResizeObserver((entries) => {
        const entry = entries[0]
        if (!entry) return
        const nextW = Math.max(Math.floor(entry.contentRect.width), 1)
        const nextH = Math.max(Math.floor(entry.contentRect.height), 1)
        built.camera.aspect = nextW / nextH
        built.camera.updateProjectionMatrix()
        renderer.setSize(nextW, nextH, false)
        renderScene()
      })
      resizeObserver.observe(container)

      if (hasContinuousAnim) {
        scheduleLoop()
      }

      cleanupInner = () => {
        stopLoop()
        io.disconnect()
        resizeObserver.disconnect()
        document.removeEventListener("visibilitychange", handleVisibility)
        controls.removeEventListener("start", handleControlStart)
        controls.removeEventListener("end", handleControlEnd)
        controls.removeEventListener("change", handleControlChange)
        if (!isMobile) {
          heroSection.removeEventListener("pointermove", handlePointerMove)
          heroSection.removeEventListener("pointerleave", handlePointerLeave)
        }
        controls.dispose()
        built.dispose()
        renderer.dispose()
        if (canvas.parentNode === container) {
          container.removeChild(canvas)
        }
      }
    })

    return () => {
      disposed = true
      window.cancelAnimationFrame(initRaf)
      cleanupInner?.()
    }
  }, [isDark, isMobile])

  return <div className="h-full w-full" ref={containerRef} />
}
