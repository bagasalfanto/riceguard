import { useEffect, type RefObject } from "react"

/**
 * Engine sticky-stacking curtain, one-shot reveal, dan smooth-wheel scroll ringan untuk Landing Page.
 * - Sticky stacking (desktop >= 1024px): setiap section `[data-stack-section]` tetap penuh edge-to-edge
 *   tanpa mengecilkan latar luar (menghindari celah tepi/"gantung"), menempel di tepi bawahnya
 *   (`top: min(0, vh - height)`), sementara konten dalamnya (`[data-stack-inner]`) perlahan mundur halus
 *   ketika section berikutnya naik menimpa dari bawah.
 * - Smooth mouse-wheel scroll ringan: hanya menghaluskan guliran mouse bertahap (wheel steps >= 48px),
 *   tidak membajak trackpad presisi, sentuhan, zoom browser, atau container scrollable anak.
 * - Nonaktif otomatis pada `prefers-reduced-motion: reduce`.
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
    const stackInners = stackSections.map((sec) =>
      Array.from(sec.querySelectorAll<HTMLElement>("[data-stack-inner]")),
    )

    let rafId = 0

    const syncStickyOffsets = () => {
      const vh = window.innerHeight || 900
      const isDesktop = window.innerWidth >= 1024

      stackSections.forEach((sec, idx) => {
        const isLast = idx === stackSections.length - 1
        if (!isDesktop || isLast) {
          sec.style.position = ""
          sec.style.top = ""
          for (const inner of stackInners[idx]) {
            inner.style.transform = ""
            inner.style.opacity = ""
            inner.style.willChange = ""
          }
          return
        }
        sec.style.position = "sticky"
        // Kunci section tepat saat tepi bawahnya sejajar tepi bawah viewport
        const stickyTop = Math.min(0, Math.round(vh - sec.offsetHeight))
        sec.style.top = `${stickyTop}px`
      })
    }

    const updateFrame = () => {
      rafId = 0
      const isDesktop = window.innerWidth >= 1024
      if (!isDesktop || stackSections.length <= 1) return

      const vh = window.innerHeight || 900

      // Efek menimpa antar-section: hitung overlap nyata (currRect.bottom - nextRect.top)
      // agar section ringkas (< 100vh) tidak menyusut/memudar sebelum benar-benar tertimpa
      for (let i = 0; i < stackSections.length - 1; i++) {
        const curr = stackSections[i]
        const next = stackSections[i + 1]
        const inners = stackInners[i]
        const currRect = curr.getBoundingClientRect()
        const nextRect = next.getBoundingClientRect()

        const overlapRange = Math.max(1, Math.min(currRect.height, vh))
        const overlap = Math.max(0, Math.min(1, (currRect.bottom - nextRect.top) / overlapRange))
        if (overlap > 0.004) {
          const scale = 1 - overlap * 0.024
          const shiftY = overlap * 14
          const opacity = 1 - overlap * 0.22
          for (const inner of inners) {
            inner.style.willChange = "transform, opacity"
            inner.style.transform = `translate3d(0, ${shiftY.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`
            inner.style.opacity = opacity.toFixed(3)
          }
        } else {
          for (const inner of inners) {
            if (inner.style.transform || inner.style.opacity || inner.style.willChange) {
              inner.style.willChange = ""
              inner.style.transform = ""
              inner.style.opacity = ""
            }
          }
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

    // 2. Smooth wheel scroll ringan & non-intrusif (tidak membajak trackpad presisi atau container lokal)
    let wheelRafId = 0
    let targetY = window.scrollY
    let currentY = window.scrollY
    let lastTickTime = 0
    let lastProgrammaticY: number | null = null

    const hasScrollableAncestor = (el: EventTarget | null, deltaY: number): boolean => {
      let node = el instanceof HTMLElement ? el : null
      while (node && node !== document.body && node !== document.documentElement) {
        if (
          node.getAttribute("role") === "dialog" ||
          node.tagName === "TEXTAREA" ||
          node.tagName === "SELECT"
        ) {
          return true
        }
        const style = window.getComputedStyle(node)
        const overflowY = style.overflowY
        if (
          (overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay") &&
          node.scrollHeight > node.clientHeight + 2
        ) {
          const atTop = node.scrollTop <= 0 && deltaY < 0
          const atBottom =
            node.scrollTop + node.clientHeight >= node.scrollHeight - 1 && deltaY > 0
          if (!atTop && !atBottom) return true
        }
        node = node.parentElement
      }
      return false
    }

    const stepSmoothScroll = (now: number) => {
      wheelRafId = 0
      const dt = lastTickTime ? Math.min(48, now - lastTickTime) : 16.667
      lastTickTime = now

      // Lerp responsif (~170ms settle): halus untuk mouse wheel tanpa terasa mengambang
      const factor = 1 - Math.pow(1 - 0.28, dt / 16.667)
      const diff = targetY - currentY

      if (Math.abs(diff) <= 0.6) {
        window.scrollTo({ top: targetY, behavior: "instant" as ScrollBehavior })
        lastProgrammaticY = window.scrollY
        currentY = targetY
        lastTickTime = 0
        return
      }

      currentY += diff * factor
      window.scrollTo({ top: currentY, behavior: "instant" as ScrollBehavior })
      lastProgrammaticY = window.scrollY
      wheelRafId = window.requestAnimationFrame(stepSmoothScroll)
    }

    const onWheel = (e: WheelEvent) => {
      if (window.innerWidth < 1024) return
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
      if (e.deltaX !== 0 && Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return

      // Biarkan trackpad presisi (delta kecil/pecahan) memakai fisika asli OS tanpa dicegat
      const isDiscreteWheel =
        e.deltaMode === 1 || (e.deltaMode === 0 && Number.isInteger(e.deltaY) && Math.abs(e.deltaY) >= 48)
      if (!isDiscreteWheel) return
      if (hasScrollableAncestor(e.target, e.deltaY)) return

      const rawStep = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY
      const step = Math.max(-220, Math.min(220, rawStep))
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)

      if (!wheelRafId) {
        currentY = window.scrollY
        targetY = window.scrollY
      }
      const nextTarget = Math.max(0, Math.min(maxScroll, targetY + step))
      if (nextTarget === targetY && Math.abs(targetY - window.scrollY) < 1) return

      e.preventDefault()
      targetY = nextTarget
      if (!wheelRafId) {
        lastTickTime = performance.now()
        wheelRafId = window.requestAnimationFrame(stepSmoothScroll)
      }
    }

    const onNativeScroll = () => {
      if (lastProgrammaticY !== null && Math.abs(window.scrollY - lastProgrammaticY) <= 2) {
        schedule()
        return
      }
      if (wheelRafId) {
        // Sinkronkan seketika jika pengguna menggeser scrollbar, klik anchor, atau menekan tombol navigasi
        window.cancelAnimationFrame(wheelRafId)
        wheelRafId = 0
        lastTickTime = 0
      }
      lastProgrammaticY = null
      currentY = window.scrollY
      targetY = window.scrollY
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

    window.addEventListener("scroll", onNativeScroll, { passive: true })
    window.addEventListener("wheel", onWheel, { passive: false })
    window.addEventListener("resize", onResize, { passive: true })

    return () => {
      io.disconnect()
      ro.disconnect()
      if (rafId) window.cancelAnimationFrame(rafId)
      if (wheelRafId) window.cancelAnimationFrame(wheelRafId)
      window.removeEventListener("scroll", onNativeScroll)
      window.removeEventListener("wheel", onWheel)
      window.removeEventListener("resize", onResize)
      for (let i = 0; i < stackSections.length; i++) {
        const sec = stackSections[i]
        sec.style.position = ""
        sec.style.top = ""
        for (const inner of stackInners[i]) {
          inner.style.willChange = ""
          inner.style.transform = ""
          inner.style.opacity = ""
        }
      }
    }
  }, [containerRef, enabled])
}
