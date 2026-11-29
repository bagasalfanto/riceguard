import { useEffect, type RefObject } from "react"

/**
 * Engine sticky-stacking curtain & one-shot reveal berbasis GPU (`transform: scale` + `brightness`).
 * - Sticky stacking: setiap section `[data-stack-section]` menempel di tepi bawahnya saat selesai
 *   digulir (`top: min(0, vh - height)`), lalu perlahan mundur/mengecil halus (`scale 1 -> 0.968`)
 *   sementara section berikutnya naik menimpa dari bawah.
 * - One-shot reveal `[data-reveal]` via IntersectionObserver saat elemen masuk viewport.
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
      const isDesktop = window.innerWidth >= 1024
      if (!isDesktop || stackSections.length <= 1) return

      const vh = window.innerHeight || 900

      // Efek menimpa antar-section: section yang sedang tertimpa perlahan mundur halus
      for (let i = 0; i < stackSections.length - 1; i++) {
        const curr = stackSections[i]
        const next = stackSections[i + 1]
        const nextRect = next.getBoundingClientRect()

        // overlap = 0 saat next baru menyentuh tepi bawah layar, 1 saat next sudah menutup layar
        const overlap = Math.max(0, Math.min(1, (vh - nextRect.top) / vh))
        if (overlap > 0.005) {
          const scale = 1 - overlap * 0.032
          const dim = 1 - overlap * 0.08
          curr.style.willChange = "transform, filter"
          curr.style.transform = `scale(${scale.toFixed(4)})`
          curr.style.filter = `brightness(${dim.toFixed(3)})`
        } else if (curr.style.transform || curr.style.filter || curr.style.willChange) {
          curr.style.willChange = ""
          curr.style.transform = ""
          curr.style.filter = ""
        }
      }
    }

    const schedule = () => {
      if (window.innerWidth < 1024) return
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
      for (const sec of stackSections) {
        sec.style.position = ""
        sec.style.top = ""
        sec.style.willChange = ""
        sec.style.transform = ""
        sec.style.filter = ""
      }
    }
  }, [containerRef, enabled])
}
