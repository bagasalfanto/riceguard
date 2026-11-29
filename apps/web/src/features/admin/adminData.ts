import { useQuery, type QueryClient } from "@tanstack/react-query"

import type {
  ValidationRuleItem,
  ValidationRuleStatus,
} from "@/features/data/dataTransparencyData"
import { apiGet } from "@/lib/api"
import type { ContentItem, ProvinceItem, RecommendationItem } from "@/lib/tipe-api"

export type VersionStatus = "draft" | "published" | "archived"

export interface AdminVersionItem {
  id: string
  tahun: number
  version_no: number
  status: VersionStatus
  notes: string | null
  created_by: string | null
  created_at: string
  published_by: string | null
  published_by_nama: string | null
  published_at: string | null
  lulus_validasi: boolean
}

export interface AdminVersionsResponse {
  items: AdminVersionItem[]
}

export interface AdminProvinceRow extends ProvinceItem {
  is_edited?: boolean
}

export interface AdminEditItem {
  id?: string | number
  kode_bps: string
  provinsi?: string | null
  field: string
  old_value: number | string | null
  new_value: number | string | null
  reason: string
  edited_by?: string | null
  edited_by_nama?: string | null
  edited_at?: string | null
  actor?: string | null
  actor_nama?: string | null
  created_at?: string | null
}

export interface AdminRingkasan {
  produksi_beras_ton?: number
  kebutuhan_beras_ton?: number
  rice_balance_ton?: number
  rasio_swasembada?: number | null
  jumlah_status?: {
    surplus: number
    balanced: number
    defisit: number
  }
  total_dialokasikan_ton?: number
  [key: string]: unknown
}

export interface AdminValidationResult {
  lulus: boolean
  aturan: ValidationRuleItem[]
}

export interface AdminValidateResponse {
  validasi: AdminValidationResult
  pratinjau: AdminProvinceRow[]
  ringkasan: AdminRingkasan
  rekomendasi: RecommendationItem[]
}

export interface AdminCreateVersionResponse {
  version: AdminVersionItem
  validasi: AdminValidationResult
  ringkasan: AdminRingkasan
}

export interface AdminVersionDetailResponse {
  version: AdminVersionItem
  validasi: AdminValidationResult
  ringkasan: AdminRingkasan
  source_files: Record<string, string> | Array<{ key: string; nama_file: string }> | null
  edits: AdminEditItem[]
}

export interface AdminVersionProvincesResponse {
  version_id: string
  tahun: number
  status: VersionStatus
  items: AdminProvinceRow[]
}

export interface AdminVersionRecommendationsResponse {
  version_id: string
  tahun: number
  items: RecommendationItem[]
}

export interface AdminPatchProvinceBody {
  penduduk_jiwa?: number
  konsumsi_kg_kapita_tahun?: number
  produksi_padi_ton_gkg?: number
  produksi_beras_ton?: number
  reason: string
}

export interface AdminPatchProvinceResponse {
  edited: boolean | AdminEditItem
  version: AdminVersionItem
  validasi: AdminValidationResult
  ringkasan: AdminRingkasan
}

export interface AdminVersionMutationResponse {
  version: AdminVersionItem
  validasi?: AdminValidationResult
  ringkasan?: AdminRingkasan
}

export interface AdminDeleteVersionResponse {
  deleted: boolean
  id: string
}

export const AUDIT_ACTIONS = [
  "upload",
  "edit_provinsi",
  "recompute",
  "publish",
  "rollback",
  "duplicate",
  "hapus_draft",
  "edit_konten",
  "edit_sumber",
] as const

export type AuditAction = (typeof AUDIT_ACTIONS)[number]

export interface AuditLogItem {
  id: string | number
  created_at: string
  actor: string | null
  actor_nama: string | null
  action: AuditAction | string
  entity: string | null
  entity_id: string | null
  detail: unknown
}

export interface AuditLogResponse {
  items: AuditLogItem[]
  total: number
  page: number
  limit: number
}

export const VERSION_STATUS_META: Record<
  VersionStatus,
  { label: string; badgeClass: string; description: string }
> = {
  draft: {
    label: "Draf",
    badgeClass: "border-status-balanced/40 bg-status-balanced/15 text-status-balanced-fg",
    description:
      "Dapat disunting per provinsi, dihitung ulang, dipratinjau, dipublikasikan, atau dihapus.",
  },
  published: {
    label: "Dipublikasikan",
    badgeClass: "border-status-surplus/35 bg-status-surplus/12 text-status-surplus-fg",
    description:
      "Ditampilkan di halaman publik. Hanya dapat diduplikat menjadi draf baru atau diunduh.",
  },
  archived: {
    label: "Diarsipkan",
    badgeClass: "border-border bg-muted text-muted-foreground",
    description:
      "Versi terdahulu. Dapat dipulihkan menjadi Dipublikasikan, diduplikat menjadi draf baru, atau diunduh.",
  },
}

export const VALIDATION_STYLE: Record<
  ValidationRuleStatus,
  { label: string; badgeClass: string }
> = {
  lulus: {
    label: "Lulus",
    badgeClass: "border-status-surplus/35 bg-status-surplus/12 text-status-surplus-fg",
  },
  peringatan: {
    label: "Peringatan",
    badgeClass: "border-status-balanced/40 bg-status-balanced/15 text-status-balanced-fg",
  },
  gagal: {
    label: "Gagal",
    badgeClass: "border-status-defisit/35 bg-status-defisit/12 text-status-defisit-fg",
  },
}

export const AUDIT_ACTION_META: Record<
  string,
  { label: string; badgeClass: string }
> = {
  upload: {
    label: "Unggah",
    badgeClass: "border-sky-600/35 bg-sky-500/12 text-sky-800 dark:border-sky-400/35 dark:text-sky-200",
  },
  edit_provinsi: {
    label: "Edit Provinsi",
    badgeClass: "border-status-balanced/40 bg-status-balanced/15 text-status-balanced-fg",
  },
  recompute: {
    label: "Hitung Ulang",
    badgeClass:
      "border-indigo-600/35 bg-indigo-500/12 text-indigo-800 dark:border-indigo-400/35 dark:text-indigo-200",
  },
  publish: {
    label: "Publikasikan",
    badgeClass: "border-status-surplus/35 bg-status-surplus/12 text-status-surplus-fg",
  },
  rollback: {
    label: "Pulihkan Versi",
    badgeClass:
      "border-orange-600/35 bg-orange-500/12 text-orange-800 dark:border-orange-400/35 dark:text-orange-200",
  },
  duplicate: {
    label: "Duplikat",
    badgeClass:
      "border-violet-600/35 bg-violet-500/12 text-violet-800 dark:border-violet-400/35 dark:text-violet-200",
  },
  hapus_draft: {
    label: "Hapus Draf",
    badgeClass: "border-status-defisit/35 bg-status-defisit/12 text-status-defisit-fg",
  },
  edit_konten: {
    label: "Edit Konten",
    badgeClass: "border-primary/35 bg-primary/10 text-primary",
  },
  edit_sumber: {
    label: "Edit Sumber",
    badgeClass:
      "border-teal-600/35 bg-teal-500/12 text-teal-800 dark:border-teal-400/35 dark:text-teal-200",
  },
}

export const CONTENT_KEY_PRESETS: Array<{ key: string; label: string }> = [
  { key: "hero", label: "Hero Beranda" },
  { key: "about", label: "Tentang RiceGuard" },
  { key: "sdg2", label: "Konteks SDG 2" },
  { key: "how_it_works", label: "Cara Kerja" },
  { key: "methodology", label: "Metodologi" },
  { key: "limitations", label: "Batasan Klaim" },
]

export function parseSourceFiles(
  raw: Record<string, string> | Array<{ key: string; nama_file: string }> | null | undefined,
): Array<{ key: string; nama_file: string }> {
  if (!raw) return []
  if (Array.isArray(raw)) {
    return raw.filter((item) => Boolean(item?.key && item?.nama_file))
  }
  return Object.entries(raw)
    .filter(([, value]) => typeof value === "string" && value.length > 0)
    .map(([key, nama_file]) => ({ key, nama_file }))
}

export function useAdminVersions(filters?: { tahun?: number; status?: string }) {
  return useQuery({
    queryKey: ["admin-versions", filters?.tahun ?? null, filters?.status ?? null],
    queryFn: () =>
      apiGet<AdminVersionsResponse>("/admin/versions", {
        tahun: filters?.tahun,
        status: filters?.status,
      }),
    staleTime: 30 * 1000,
  })
}

export function useAdminVersionDetail(id?: string) {
  return useQuery({
    queryKey: ["admin-version", id],
    queryFn: () => apiGet<AdminVersionDetailResponse>(`/admin/versions/${id}`),
    enabled: Boolean(id),
    staleTime: 30 * 1000,
  })
}

export function useAdminVersionProvinces(id?: string) {
  return useQuery({
    queryKey: ["admin-version-provinces", id],
    queryFn: () => apiGet<AdminVersionProvincesResponse>(`/admin/versions/${id}/provinces`),
    enabled: Boolean(id),
    staleTime: 30 * 1000,
  })
}

export function useAdminVersionRecommendations(id?: string) {
  return useQuery({
    queryKey: ["admin-version-recommendations", id],
    queryFn: () =>
      apiGet<AdminVersionRecommendationsResponse>(`/admin/versions/${id}/recommendations`),
    enabled: Boolean(id),
    staleTime: 30 * 1000,
  })
}

export function useAdminContent() {
  return useQuery({
    queryKey: ["admin-content"],
    queryFn: () => apiGet<ContentItem[]>("/admin/content"),
    staleTime: 30 * 1000,
  })
}

export function useAdminAuditLog(filters: {
  action?: string
  actor?: string
  page?: number
  limit?: number
}) {
  return useQuery({
    queryKey: [
      "admin-audit-log",
      filters.action ?? "",
      filters.actor ?? "",
      filters.page ?? 1,
      filters.limit ?? 25,
    ],
    queryFn: () =>
      apiGet<AuditLogResponse>("/admin/audit-log", {
        action: filters.action,
        actor: filters.actor,
        page: filters.page ?? 1,
        limit: filters.limit ?? 25,
      }),
    staleTime: 15 * 1000,
  })
}

export async function invalidateDatasetQueries(queryClient: QueryClient, tahun?: number) {
  const keys: unknown[][] = [
    ["admin-versions"],
    ["admin-audit-log"],
    ["meta-years"],
    ["summary"],
    ["provinces"],
    ["rankings"],
    ["map-layers"],
    ["recommendations"],
    ["rice-balance"],
    ["validation"],
    ["trends"],
    ["province-detail"],
  ]
  if (tahun !== undefined) {
    keys.push(["summary", tahun], ["provinces", tahun], ["validation", tahun])
  }
  await Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })))
}

export async function invalidateVersionDetailQueries(queryClient: QueryClient, versionId: string) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ["admin-version", versionId] }),
    queryClient.invalidateQueries({ queryKey: ["admin-version-provinces", versionId] }),
    queryClient.invalidateQueries({ queryKey: ["admin-version-recommendations", versionId] }),
    queryClient.invalidateQueries({ queryKey: ["admin-versions"] }),
    queryClient.invalidateQueries({ queryKey: ["admin-audit-log"] }),
  ])
}

export async function invalidateContentQueries(queryClient: QueryClient) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ["admin-content"] }),
    queryClient.invalidateQueries({ queryKey: ["content"] }),
    queryClient.invalidateQueries({ queryKey: ["sources"] }),
    queryClient.invalidateQueries({ queryKey: ["admin-audit-log"] }),
  ])
}
