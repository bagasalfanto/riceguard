import { useLocation, useNavigate } from "react-router-dom"

import { LimitationBanner } from "@/components/layout/LimitationBanner"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { OfficialRecommendationsTab } from "@/features/recommendations/OfficialRecommendationsTab"
import { useRecommendations } from "@/features/recommendations/recommendationsData"
import { SimulationTab } from "@/features/recommendations/SimulationTab"
import { useTahun } from "@/hooks/useTahun"

export function RekomendasiPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { tahun } = useTahun()

  const activeTab = location.pathname.startsWith("/rekomendasi/simulasi") ? "simulasi" : "resmi"
  const metaQuery = useRecommendations(tahun)
  const activeYear = metaQuery.data?.tahun ?? tahun ?? 2025
  const versionNo = metaQuery.data?.version?.version_no

  const handleTabChange = (nextTab: string) => {
    const targetPath = nextTab === "simulasi" ? "/rekomendasi/simulasi" : "/rekomendasi"
    if (location.pathname !== targetPath) {
      navigate(`${targetPath}${location.search}`, { replace: true })
    }
  }

  return (
    <>
      <LimitationBanner />

      <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 space-y-1">
            <h1 className="font-display text-2xl leading-[1.2] font-bold tracking-[-0.02em] text-foreground sm:text-[1.75rem]">
              Rekomendasi Distribusi &amp; Simulasi
            </h1>
            <p className="max-w-[70ch] text-sm leading-relaxed text-muted-foreground">
              Pasangan alur alokasi potensial dari provinsi surplus ke defisit serta pengujian
              skenario perubahan ambang swasembada, jarak garis lurus maksimum, produksi, dan
              konsumsi.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="text-xs font-medium tabular-nums" variant="secondary">
              Tahun {activeYear}
              {versionNo !== undefined ? ` · v${versionNo}` : ""}
            </Badge>
            <Badge className="text-xs" variant="outline">
              Bukan rencana logistik
            </Badge>
          </div>
        </header>

        <Tabs className="gap-6" onValueChange={handleTabChange} value={activeTab}>
          <TabsList className="h-auto max-w-full flex-wrap rounded-full border bg-muted/60 p-1">
            <TabsTrigger
              className="rounded-full px-4 py-1.5 text-sm font-medium text-muted-foreground transition-colors data-[state=active]:border-transparent data-[state=active]:bg-accent-lime data-[state=active]:font-semibold data-[state=active]:text-accent-lime-foreground data-[state=active]:shadow-none dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-accent-lime dark:data-[state=active]:text-accent-lime-foreground"
              value="resmi"
            >
              Rekomendasi Resmi
            </TabsTrigger>
            <TabsTrigger
              className="rounded-full px-4 py-1.5 text-sm font-medium text-muted-foreground transition-colors data-[state=active]:border-transparent data-[state=active]:bg-accent-lime data-[state=active]:font-semibold data-[state=active]:text-accent-lime-foreground data-[state=active]:shadow-none dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-accent-lime dark:data-[state=active]:text-accent-lime-foreground"
              value="simulasi"
            >
              Simulasi Skenario
            </TabsTrigger>
          </TabsList>

          <TabsContent value="resmi">
            <OfficialRecommendationsTab />
          </TabsContent>

          <TabsContent value="simulasi">
            <SimulationTab />
          </TabsContent>
        </Tabs>
      </div>
    </>
  )
}
