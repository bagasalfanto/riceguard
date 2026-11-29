import { useEffect, type RefObject } from "react"

/**
 * Engine parallax & sticky-stacking curtain berbasis GPU (`transform: translate3d` + `scale`).
 * - Sticky stacking: setiap section `[data-stack-section]` menempel di tepi bawahnya saat selesai
 *   digulir (`top: min(0, vh - height)`), lalu perlahan mundur/mengecil halus (`scale 1 -> 0.968`)
 *   sementara section berikutnya naik menimpa dari bawah.
 * - Parallax berlapis `[data-parallax]` & reveal `[data-reveal]` untuk foto/kartu di dalam section.
 * - Nonaktif otomatis pada `prefers-reduced-motion: reduce`; sticky stacking aktif di desktop (`>= 1024px`).
 */
export function useLandingParallax(containerRef: RefObject<HTMLElement | null>, enabled = true) {
  useEffect(() => {
    if (!enabled) return
    const root = containerRef.current
    if (!root) return

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    // 1. One-shot reveal saat elemen masuk viewport
    const revealEls = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"))
    if (prefersReduced) {
      for (const el of revealEls) el.classList.add("is-visible")
      return undefined
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible")
            io.unobserve(entry.target)
          }
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -36px 0px" },
    )
    for (const el of revealEls) io.observe(el)

    const parallaxEls = Array.from(root.querySelectorAll<HTMLElement>("[data-parallax]"))
    const stackSections = Array.from(root.querySelectorAll<HTMLElement>("[data-stack-section]"))

    let rafId = 0

    const syncStickyOffsets = () => {
      const vh = window.innerHeight || 900
      const isDesktop = window.innerWidth >= 1024

      stackSections.forEach((sec, idx) => {
        const isLast = idx === stackSections.length - 1
        if (!isDesktop || isLast) {
          sec.style.position = ""
          sec.style.top = ""
          sec.style.transform = ""
          sec.style.filter = ""
          return
        }
        sec.style.position = "sticky"
        // Jika section lebih tinggi dari viewport, kunci setelah tepi bawahnya terlihat penuh
        const stickyTop = Math.min(0, Math.round(vh - sec.offsetHeight))
        sec.style.top = `${stickyTop}px`
      })
    }

    const updateFrame = () => {
      rafId = 0
      const vh = window.innerHeight || 900
      const isMobile = window.innerWidth < 768
      const isDesktop = window.innerWidth >= 1024
      const mobileFactor = isMobile ? 0.38 : 1

      // A. Efek menimpa antar-section: section yang sedang tertimpa perlahan mundur halus
      if (isDesktop && stackSections.length > 1) {
        for (let i = 0; i < stackSections.length - 1; i++) {
          const curr = stackSections[i]
          const next = stackSections[i + 1]
          const nextRect = next.getBoundingClientRect()

          // overlap = 0 saat next baru menyentuh tepi bawah layar, 1 saat next sudah menutup layar
          const overlap = Math.max(0, Math.min(1, (vh - nextRect.top) / vh))
          if (overlap > 0.005) {
            const scale = 1 - overlap * 0.032
            const dim = 1 - overlap * 0.08
            curr.style.transform = `scale(${scale.toFixed(4)})`
            curr.style.filter = `brightness(${dim.toFixed(3)})`
          } else if (curr.style.transform || curr.style.filter) {
            curr.style.transform = ""
            curr.style.filter = ""
          }
        }
      }

      // B. Parallax kedalaman internal (foto & kartu mengambang)
      for (const el of parallaxEls) {
        const maxShift = Number(el.dataset.parallax ?? "0")
        if (!Number.isFinite(maxShift) || maxShift === 0) continue

        const isMedia = el.dataset.parallaxMedia === "true"
        const measureEl = isMedia && el.parentElement ? el.parentElement : el
        const rect = measureEl.getBoundingClientRect()

        if (rect.bottom < -160 || rect.top > vh + 160) continue

        const centerOffset = rect.top + rect.height * 0.5 - vh * 0.5
        const norm = Math.max(-1, Math.min(1, centerOffset / (vh * 0.65)))
        const shiftY = -norm * maxShift * mobileFactor

        el.style.transform = isMedia
          ? `translate3d(0, ${shiftY.toFixed(2)}px, 0) scale(1.14)`
          : `translate3d(0, ${shiftY.toFixed(2)}px, 0)`
      }
    }

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateFrame)
    }

    const onResize = () => {
      syncStickyOffsets()
      schedule()
    }

    // ResizeObserver agar sticky top tetap akurat saat font/gambar selesai dimuat
    const ro = new ResizeObserver(() => {
      syncStickyOffsets()
      schedule()
    })
    for (const sec of stackSections) ro.observe(sec)

    syncStickyOffsets()
    updateFrame()

    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", onResize, { passive: true })

    return () => {
      io.disconnect()
      ro.disconnect()
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", onResize)
      for (const el of parallaxEls) el.style.transform = ""
      for (const sec of stackSections) {
        sec.style.position = ""
        sec.style.top = ""
        sec.style.transform = ""
        sec.style.filter = ""
      }
    }
  }, [containerRef, enabled])
}
