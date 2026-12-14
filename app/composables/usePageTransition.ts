export interface JarFlightRect {
    cx: number
    cy: number
    width: number
    height: number
    rotation: number
    scale: number
}

export interface JarFlightState {
    baseSrc: string
    labelSrc: string
    labelUrl: string
    spinElapsed: number
    from: JarFlightRect
    to: JarFlightRect
    heroReady: boolean
    landed: boolean
}

export const usePageTransitionActive = () => useState<boolean>('page-transition-active', () => false)
export const usePageTransitionCovered = () => useState<boolean>('page-transition-covered', () => false)
export const usePageTransitionLifting = () => useState<boolean>('page-transition-lifting', () => false)
export const usePageTransitionEntered = () => useState<boolean>('page-transition-entered', () => false)
export const usePageTransitionStartedAt = () => useState<number>('page-transition-started-at', () => 0)
export const usePageJarFade = () => useState<boolean>('page-jar-fade', () => false)
export const usePageTransitionContentHidden = () =>
    useState<boolean>('page-transition-content-hidden', () => false)
export const useJarFlight = () => useState<JarFlightState | null>('jar-flight', () => null)

export const useIsAppReady = () => useState<boolean>('app-ready', () => false)
export const useSiteIntroCovered = () => useState<boolean>('site-intro-covered', () => false)
export const useSiteIntroClosing = () => useState<boolean>('site-intro-closing', () => false)
export const useHeroLabelsReady = () => useState<boolean>('hero-labels-ready', () => false)
export const useSiteIntroReady = () => useState<boolean>('site-intro-ready', () => false)

function getCumulativeTransform(el: HTMLElement): DOMMatrixReadOnly {
    let matrix = new DOMMatrixReadOnly()
    let cur: HTMLElement | null = el
    while (cur) {
        const tf = getComputedStyle(cur).transform
        if (tf && tf !== 'none') {
            matrix = new DOMMatrixReadOnly(tf).multiply(matrix)
        }
        cur = cur.parentElement
    }
    return matrix
}

export function measureJarRect(el: HTMLElement): JarFlightRect {
    const rect = el.getBoundingClientRect()
    const matrix = getCumulativeTransform(el)
    return {
        cx: rect.left + rect.width / 2,
        cy: rect.top + rect.height / 2,
        width: el.offsetWidth,
        height: el.offsetHeight,
        rotation: (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI,
        scale: Math.hypot(matrix.a, matrix.b) || 1,
    }
}

export function measureTargetHeroJarRect(): JarFlightRect {
    const host = document.createElement('div')
    host.style.cssText =
        'position:fixed;top:0;left:0;width:100vw;height:100dvh;visibility:hidden;pointer-events:none;'
    const probe = document.createElement('div')
    probe.style.cssText =
        'position:absolute;left:50%;bottom:var(--ph-jar-bottom);width:var(--ph-jar-w);aspect-ratio:630 / 1013;transform:translateX(-50%) scale(var(--ph-jar-scale-from));'
    host.append(probe)
    document.body.append(host)
    const rect = measureJarRect(probe)
    host.remove()
    return rect
}

export function captureJarFlight(
    el: HTMLElement,
    options: { labelUrl?: string; spinElapsed?: number } = {}
): JarFlightState | null {
    if (typeof window === 'undefined') return null
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null

    const img = el.querySelector('img')
    if (!img) return null

    const canvas = el.querySelector('canvas')
    let labelSrc = ''
    try {
        labelSrc = canvas ? canvas.toDataURL('image/png') : ''
    } catch {
        labelSrc = ''
    }

    return {
        baseSrc: img.currentSrc || img.src,
        labelSrc,
        labelUrl: options.labelUrl ?? el.dataset.label ?? '',
        spinElapsed: options.spinElapsed ?? (Number.parseFloat(el.dataset.spinElapsed ?? '') || 0),
        from: measureJarRect(el),
        to: measureTargetHeroJarRect(),
        heroReady: false,
        landed: false,
    }
}
