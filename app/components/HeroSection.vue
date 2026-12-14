<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { JarMaterialItem, JarRenderer } from '~/utils/jarRenderer'
import { drawStaticJarLabel, JAR_LABEL_GEOMETRY, type JarLabelSource } from '~/utils/jarLabelCanvas'
import { useCursorLabel } from '~/composables/useCursorLabel'
import {
    captureJarFlight,
    useJarFlight,
    usePageTransitionActive,
    usePageTransitionLifting,
    useIsAppReady,
    useSiteIntroClosing,
} from '~/composables/usePageTransition'

const { show: showCursorLabel, hide: hideCursorLabel } = useCursorLabel()
const jarFlight = useJarFlight()
const isPageTransitionActive = usePageTransitionActive()
const isPageTransitionLifting = usePageTransitionLifting()
const isAppReady = useIsAppReady()
const introClosing = useSiteIntroClosing()
const heroLabelsReady = useHeroLabelsReady()
const shouldDelayHomeSlider = useState<boolean>('home-slider-return-delay', () => false)

const products = [
    {
        name: 'Pesto di pistacchio siciliano',
        image: 'pear.webp',
        label: 'emerald.avif',
        href: '/buttery/smeraldo',
    },
    {
        name: 'Marmellata di arance a fette',
        image: 'mennullata.webp',
        label: 'oranges.avif',
        href: '/buttery/marmellata_arancia',
    },
    {
        name: 'Caponata Siciliana',
        image: 'onions.webp',
        label: 'baroque.avif',
        href: '/buttery/caponata',
    },
    {
        name: 'Pesto Rosso Ibleo',
        image: 'gelsi-neri.webp',
        label: 'pesto-red.avif',
        href: '/buttery/pestorosso',
    },
    {
        name: 'Confettura extra di Fragole e Bacche Goji',
        image: 'smeralda.webp',
        label: 'strawberries.avif',
        href: '/buttery/fregole_bacche',
    },
    {
        name: 'Crema spalmabile al pistacchio',
        image: 'strawberry.webp',
        label: 'spread-pista.avif',
        href: '/buttery/smeralda',
    },
    {
        name: 'Gelsi neri',
        image: 'red-pesto.webp',
        label: 'berries.avif',
        href: '/buttery/gelsi_neri',
    },
    {
        name: 'Crema spalmabile di mandorla',
        image: 'orange.webp',
        label: 'almond.avif',
        href: '/buttery/mennulata',
    },
    {
        name: 'Cipolla in agrodolce',
        image: 'caponata.webp',
        label: 'onion.avif',
        href: '/buttery/cipolla',
    },
    {
        name: 'Confettura extra di pera e cannella',
        image: 'smeraldo.webp',
        label: 'peru.avif',
        href: '/buttery/pera_cannella',
    },
]

// ── DOM refs ──────────────────────────────────────────────────────────────────
const sliderElement = ref<HTMLElement | null>(null)
const isProductSliderVisible = ref(false)
const isArtworkVisible = ref(false)
const artworkShapeElement = ref<HTMLImageElement | null>(null)
const artworkBadgeElement = ref<HTMLImageElement | null>(null)
const itemRefs = ref<HTMLElement[]>([])
const labelRefs = ref<HTMLCanvasElement[]>([])
const labelRotations = new Float32Array(products.length)
const renderedLabelRotations = new Float32Array(products.length).fill(Number.NaN)
const labelSpinStartedAt = new Float64Array(products.length).fill(-1)
const labelSpinStartRotations = new Float32Array(products.length)
const hoverSpinStartedAt = new Float64Array(products.length).fill(-1)
const hoverSpinBaseRotations = new Float32Array(products.length)
const labelReady = new Uint8Array(products.length)
const staticLabelImages: (JarLabelSource | undefined)[] = new Array(products.length)
const staticLabelLoadState = new Uint8Array(products.length)

const INTRO_STAGGER_MS = 35
let artworkRevealTimer: number | null = null

function revealArtwork() {
    if (isArtworkVisible.value || artworkRevealTimer !== null) return
    artworkRevealTimer = window.setTimeout(() => {
        isArtworkVisible.value = true
        artworkRevealTimer = null
    }, 120)
}

function triggerReturnLabelSpin() {
    const startedAt = performance.now()
    products.forEach((_, index) => {
        if (labelSpinStartedAt[index] >= 0) return
        labelSpinStartRotations[index] = labelRotations[index]
        labelSpinStartedAt[index] = startedAt + index * INTRO_STAGGER_MS
    })
    scheduleTick()
}

watch(isPageTransitionLifting, (lifting) => {
    if (lifting) {
        revealArtwork()
        activateLabels()
        scheduleTick()
    }
})

watch(isAppReady, (ready) => {
    if (ready) {
        revealArtwork()
        scheduleTick()
    }
})

let jarRenderer: JarRenderer | null = null
const jarMaterials: (JarMaterialItem | undefined)[] = []
let labelsActivated = false
let isUnmounted = false
const labelLoadState = new Uint8Array(products.length) // 0=idle, 1=loading, 2=loaded
const labelContexts: (CanvasRenderingContext2D | null)[] = new Array(products.length).fill(null)

function onProductImageLoad(index: number) {
    if (visibleFlags[index]) renderProductLabel(index)
}

function setItemRef(el: HTMLElement | null, i: number) {
    if (el) itemRefs.value[i] = el
}

function setLabelRef(el: HTMLCanvasElement | null, i: number) {
    if (el) {
        labelRefs.value[i] = el
        labelContexts[i] = el.getContext('2d')
    }
}

function ensureLabelLoaded(index: number) {
    if (!jarRenderer || labelLoadState[index] !== 0) return
    const product = products[index]
    if (!product) return

    labelLoadState[index] = 1
    const url = `/images/${product.label}`
    const renderer = jarRenderer
    const create = (blob?: Blob) => {
        if (isUnmounted || jarRenderer !== renderer) return
        jarMaterials[index] = renderer.createMaterial(url, () => {
            if (isUnmounted) return
            labelLoadState[index] = 2
            labelReady[index] = 1
            renderProductLabel(index, labelRotations[index])
            checkHeroLabelsReady()
        }, blob)
    }
    getLabelBlob(index, 'high').then(create, () => create())
}

function checkHeroLabelsReady() {
    if (heroLabelsReady.value) return
    for (let i = 0; i < N; i++) {
        if (visibleFlags[i] && !labelReady[i]) return
    }
    heroLabelsReady.value = true
}

const labelBlobPromises: (Promise<Blob> | undefined)[] = new Array(products.length)

function getLabelBlob(index: number, priority: LabelFetchPriority): Promise<Blob> {
    let promise = labelBlobPromises[index]
    if (!promise) {
        const url = `/images/${products[index]!.label}`
        promise = fetch(url, { priority } as RequestInit).then((response) => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`)
            return response.blob()
        })
        promise.catch(() => { labelBlobPromises[index] = undefined })
        labelBlobPromises[index] = promise
    }
    return promise
}

type LabelFetchPriority = 'high' | 'low' | 'auto'

function loadLabelImageElement(url: string, priority: LabelFetchPriority): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const image = new Image()
        image.decoding = 'async'
        image.fetchPriority = priority
        image.onload = () => {
            image.decode().catch(() => {}).then(() => resolve(image))
        }
        image.onerror = () => reject(new Error(`Failed to load ${url}`))
        image.src = url
    })
}

async function loadLabelSource(index: number, url: string, priority: LabelFetchPriority): Promise<JarLabelSource> {
    if (typeof createImageBitmap === 'function') {
        try {
            return await createImageBitmap(await getLabelBlob(index, priority))
        } catch {
        }
    }
    return loadLabelImageElement(url, priority)
}

function loadStaticProductLabel(index: number) {
    if (staticLabelLoadState[index] !== 0) return
    const product = products[index]
    if (!product) return

    const url = `/images/${product.label}`
    staticLabelLoadState[index] = 1
    const priority: LabelFetchPriority = index === INITIAL_LCP_PRODUCT_INDEX
        ? 'high'
        : visibleFlags[index]
            ? 'auto'
            : 'low'

    loadLabelSource(index, url, priority).then((source) => {
        if (isUnmounted) {
            if ('close' in source) source.close()
            return
        }
        staticLabelImages[index] = source
        staticLabelLoadState[index] = 2
        if (visibleFlags[index]) renderProductLabel(index, labelRotations[index]!)
    }).catch(() => {
        staticLabelLoadState[index] = 3
        console.error(`Failed to load static jar label: ${url}`)
    })
}

const LABEL_ACTIVATION_DELAY_MS = 6000
let labelActivationTimer: number | null = null
let labelActivationIdleId: number | null = null

function scheduleLabelActivation() {
    const arm = () => {
        labelActivationTimer = window.setTimeout(() => {
            labelActivationTimer = null
            if ('requestIdleCallback' in window) {
                labelActivationIdleId = window.requestIdleCallback(() => {
                    labelActivationIdleId = null
                    void activateLabels()
                }, { timeout: 2000 })
            } else {
                void activateLabels()
            }
        }, LABEL_ACTIVATION_DELAY_MS)
    }
    if (document.readyState === 'complete') arm()
    else window.addEventListener('load', arm, { once: true })
}

async function activateLabels() {
    if (labelsActivated) return
    labelsActivated = true
    if (labelActivationTimer !== null) {
        window.clearTimeout(labelActivationTimer)
        labelActivationTimer = null
    }
    if (labelActivationIdleId !== null) {
        window.cancelIdleCallback(labelActivationIdleId)
        labelActivationIdleId = null
    }

    let renderer: JarRenderer
    try {
        const { createJarRenderer } = await import('~/utils/jarRenderer')
        renderer = await createJarRenderer()
    } catch (error) {
        console.error('Failed to start the 3D label renderer', error)
        heroLabelsReady.value = true
        return
    }
    if (isUnmounted) {
        renderer.dispose()
        return
    }
    jarRenderer = renderer
    const firstCanvas = labelRefs.value[0]
    const baseW = firstCanvas?.offsetWidth || 320
    const baseH = firstCanvas?.offsetHeight || 515
    jarRenderer.resize(baseW, baseH)
    const { width: rw, height: rh } = jarRenderer.getDimensions()
    for (let i = 0; i < N; i++) {
        const canvas = labelRefs.value[i]
        if (canvas && (canvas.width !== rw || canvas.height !== rh)) {
            canvas.width = rw
            canvas.height = rh
        }
        if (staticLabelImages[i]) renderProductLabel(i, labelRotations[i]!)
    }

    for (let i = 0; i < N; i++) {
        if (visibleFlags[i]) ensureLabelLoaded(i)
    }
}

function renderProductLabel(index: number, rotation = 0) {
    const canvas = labelRefs.value[index]
    if (!canvas) return

    const context = labelContexts[index] ?? canvas.getContext('2d')
    if (!context) return
    labelContexts[index] = context

    if (jarRenderer && jarMaterials[index] && labelReady[index]) {
        const offset = JAR_LABEL_GEOMETRY.frontRotation / 360 - rotation
        jarRenderer.render(jarMaterials[index]!, offset)
        jarRenderer.blit(context)
    } else if (staticLabelImages[index]) {
        drawStaticJarLabel(
            context,
            staticLabelImages[index]!,
            JAR_LABEL_GEOMETRY.frontRotation / 360 - rotation
        )
    } else {
        loadStaticProductLabel(index)
        return
    }
    renderedLabelRotations[index] = rotation
}

// ── Constants ─────────────────────────────────────────────────────────────────
const N = products.length
const INITIAL_CAROUSEL_OFFSET = 2
const INITIAL_LCP_PRODUCT_INDEX = 1
const BADGE_ROTATION_DEGREES_PER_SLIDE = 10
const FOURTH_PRODUCT_INDEX = 4
const LABEL_SPIN_DURATION = 2000
const LABEL_HOVER_DWELL_MS = 260
const LABEL_ROTATION_RENDER_THRESHOLD = 0.0001

let currentOffset  = INITIAL_CAROUSEL_OFFSET        // fractional carousel position (index units)
let targetOffset   = INITIAL_CAROUSEL_OFFSET        // where the carousel is trying to go (index units)
let dragStartOffset = INITIAL_CAROUSEL_OFFSET       // carousel position when drag began
let previousActiveIndex = INITIAL_CAROUSEL_OFFSET

let velocity = 0              

// -------------- Mouse-attraction state --------------
const mouse     = { x: 0, y: 0 }   // raw
const mouseLerp = { x: 0, y: 0 }   // smoothed

const SECTION_MOUSE_VERTICAL_RANGE = 14
const ARTWORK_SHAPE_PARALLAX_RANGE = 8
const ARTWORK_BADGE_PARALLAX_RANGE = 24
const ARTWORK_PARALLAX_EASE = 0.08
let sectionWidth = 0
let sectionHeight = 0
let sectionMouseOffsetY = 0
const artworkShapeOffset = { x: 0, y: 0 }
const artworkBadgeOffset = { x: 0, y: 0 }

let hasPointer   = false
let hoveredIndex = -1
let productHoverTimeout: ReturnType<typeof setTimeout> | undefined

// -------------- Per-product lerped values --------------
const lPullX   = new Float32Array(N)
const lPullY   = new Float32Array(N)
const lLean    = new Float32Array(N)
const lLift    = new Float32Array(N)
const lHoverScale = new Float32Array(N).fill(1)
const lActiveTiltMatch = new Float32Array(N)
const lActiveProgress = new Float32Array(N)
const lEdgeScale = new Float32Array(N).fill(1)
const lSlideScale = new Float32Array(N).fill(1)
const lSlideRotation = new Float32Array(N)
const lSlideRotationInitialized = new Uint8Array(N)
const lOpacity = new Float32Array(N).fill(1)
const lBlur    = new Float32Array(N)
const lBright  = new Float32Array(N).fill(1.1)

const itemOffsets = new Float32Array(N)
const itemDistances = new Float32Array(N)
const sortedIndices = Array.from({ length: N }, (_, i) => i)
const visibleIndicesList = new Int8Array(N)
const visibleFlags = new Uint8Array(N)
const visibleSlots = new Int8Array(N)
const edgeFlags = new Uint8Array(N)
const cachedTransform = new Array<string>(N).fill('')
const cachedOpacity = new Array<string>(N).fill('')
const cachedFilter = new Array<string>(N).fill('')
const cachedZIndex = new Array<string>(N).fill('')
const cachedVisible = new Int8Array(N).fill(-1)
const cachedActive = new Int8Array(N).fill(-1)
const cachedHovered = new Int8Array(N).fill(-1)
let cachedArtworkShapeTransform = ''
let cachedArtworkBadgeTransform = ''

// Drag state
let isDragging    = false
let pointerStartX = 0
let lastPointerX  = 0

let suppressClick = false
let suppressClickTimeout: ReturnType<typeof setTimeout> | undefined

let rafId = 0
let previousFrameTime = 0
let productSliderRevealTimer: number | null = null

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const frameLerp = (a: number, b: number, t: number, frames: number) =>
    lerp(a, b, 1 - Math.pow(1 - t, frames))
const smootherStep = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)
const easeInOutQuint = (t: number) =>
    t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2

type SlideMotionInput = {
    distance: number
    activeProgress: number
    edgeScale: number
    lift: number
    hoverScale: number
    lean: number
}

type SlideMotion = (input: SlideMotionInput) => { scale: number; rotation: number }

const slideRotationDegrees = {
    leftEdge: -5,
    leftCenter: 20,
    center: -10,
    rightCenter: 8,
    rightEdge: 10,
} as const

const slidePositionOffsetVw = {
    leftEdge: 0,
    leftCenter: -4,
    center: 0,
    rightCenter: 3,
    rightEdge: 0,
} as const

function getSlideRotation(distance: number, lean: number, degrees: number) {
    const reverseProgress = Math.min(1, Math.max(0, 2 - distance))
    return lerp(-degrees, degrees, smootherStep(reverseProgress)) + lean
}

function animateLeftEdgeSlide(input: SlideMotionInput) {
    const baseScale = lerp(1.2, 1.26, input.activeProgress)
    const scale = Math.max(0.22, baseScale) * 0.6 * (1 + input.lift) * input.hoverScale
    return { scale, rotation: getSlideRotation(input.distance, input.lean, slideRotationDegrees.leftEdge) }
}

function animateLeftCenterSlide(input: SlideMotionInput) {
    const baseScale = lerp(1.2, 1.26, input.activeProgress)
    const scale = Math.max(0.22, baseScale) * 0.9 * (1 + input.lift) * input.hoverScale
    return { scale, rotation: getSlideRotation(input.distance, input.lean, slideRotationDegrees.leftCenter) }
}

function animateCenterSlide(input: SlideMotionInput) {
    const baseScale = lerp(1.2, 1.26, input.activeProgress)
    const scale = Math.max(0.22, baseScale) * 1.05 * (1 + input.lift) * input.hoverScale
    return { scale, rotation: getSlideRotation(input.distance, input.lean, slideRotationDegrees.center) }
}

function animateRightCenterSlide(input: SlideMotionInput) {
    const baseScale = lerp(1.2, 1.26, input.activeProgress)
    const scale = Math.max(0.22, baseScale) * 0.8 * (1 + input.lift) * input.hoverScale
    return { scale, rotation: getSlideRotation(input.distance, input.lean, slideRotationDegrees.rightCenter) }
}

function animateRightEdgeSlide(input: SlideMotionInput) {
    const baseScale = lerp(1.2, 1.26, input.activeProgress)
    const scale = Math.max(0.22, baseScale) * input.edgeScale * (1 + input.lift) * input.hoverScale
    return { scale, rotation: getSlideRotation(input.distance, input.lean, slideRotationDegrees.rightEdge) }
}

const visibleSlideAnimations: SlideMotion[] = [
    animateLeftEdgeSlide,
    animateLeftCenterSlide,
    animateCenterSlide,
    animateRightCenterSlide,
    animateRightEdgeSlide,
]

function wrap(o: number): number {
    const h = N / 2
    while (o >  h) o -= N
    while (o < -h) o += N
    return o
}

function getSlideSpacing(vw?: number) {
    const width = vw ?? (typeof window !== 'undefined' ? window.innerWidth : 1280)
    if (width > 1024) {
        return width * 0.28
    } else if (width > 480) {
        return width * 0.50
    } else {
        return width * 0.39
    }
}

function getSlideHorizontalOffset(offset: number, spacing: number, vw: number) {
    const clampedOffset = Math.min(2, Math.max(-2, offset))
    const lowerSlot = Math.floor(clampedOffset)
    const upperSlot = Math.ceil(clampedOffset)
    const positionOffsets = [
        slidePositionOffsetVw.leftEdge,
        slidePositionOffsetVw.leftCenter,
        slidePositionOffsetVw.center,
        slidePositionOffsetVw.rightCenter,
        slidePositionOffsetVw.rightEdge,
    ]
    const progress = clampedOffset - lowerSlot
    const positionOffsetVw = lerp(
        positionOffsets[lowerSlot + 2],
        positionOffsets[upperSlot + 2],
        progress,
    )

    return offset * spacing + positionOffsetVw * vw / 100
}

function scheduleTick() {
    if (!rafId) {
        previousFrameTime = 0
        rafId = requestAnimationFrame(tick)
    }
}

function stepFrame(timestamp: number, snap = false): boolean {
    const elapsedFrames = snap
        ? 1
        : previousFrameTime
            ? Math.min((timestamp - previousFrameTime) / (1000 / 60), 3)
            : 1
    previousFrameTime = timestamp

    const vw = typeof window !== 'undefined' ? window.innerWidth  : 1280
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800

    let anyMotion = false

    // -------------- Advance carousel position --------------
    if (isDragging) {
        currentOffset = targetOffset
        anyMotion = true
    } else if (!snap) {
        if (Math.abs(wheelAccum) > 0.0005) {
            const drain  = wheelAccum * (1 - Math.pow(1 - 0.03, elapsedFrames))
            velocity    += drain
            wheelAccum  -= drain
            anyMotion = true
        } else {
            wheelAccum = 0
        }

        velocity    *= Math.pow(0.90, elapsedFrames)
        targetOffset += velocity * elapsedFrames

        const snapped = Math.round(targetOffset)
        targetOffset  = frameLerp(targetOffset, snapped, 0.055, elapsedFrames)
        currentOffset = frameLerp(currentOffset, targetOffset, 0.10, elapsedFrames)

        if (Math.abs(velocity) < 0.0003) {
            velocity = 0
        } else {
            anyMotion = true
        }

        if (Math.abs(targetOffset - snapped) < 0.0003 && Math.abs(currentOffset - targetOffset) < 0.0003) {
            targetOffset = snapped
            currentOffset = snapped
        } else {
            anyMotion = true
        }
    }

    // -------------- Smooth mouse --------------
    if (hasPointer) {
        const prevMx = mouseLerp.x
        const prevMy = mouseLerp.y
        mouseLerp.x = frameLerp(mouseLerp.x, mouse.x, 0.09, elapsedFrames)
        mouseLerp.y = frameLerp(mouseLerp.y, mouse.y, 0.09, elapsedFrames)
        if (Math.abs(mouseLerp.x - mouse.x) > 0.05 || Math.abs(mouseLerp.y - mouse.y) > 0.05 || Math.abs(mouseLerp.x - prevMx) > 0.01 || Math.abs(mouseLerp.y - prevMy) > 0.01) {
            anyMotion = true
        }
    }
    const sectionMouseY = sectionHeight > 0
        ? Math.min(1, Math.max(-1, (mouseLerp.y / sectionHeight) * 2 - 1))
        : 0
    const sectionMouseX = sectionWidth > 0
        ? Math.min(1, Math.max(-1, (mouseLerp.x / sectionWidth) * 2 - 1))
        : 0
    const targetSectionMouseOffsetY = hasPointer ? sectionMouseY * SECTION_MOUSE_VERTICAL_RANGE : 0
    sectionMouseOffsetY = snap
        ? targetSectionMouseOffsetY
        : frameLerp(sectionMouseOffsetY, targetSectionMouseOffsetY, 0.08, elapsedFrames)
    if (Math.abs(sectionMouseOffsetY - targetSectionMouseOffsetY) > 0.005) anyMotion = true
    else sectionMouseOffsetY = targetSectionMouseOffsetY

    const artworkTargetX = hasPointer ? -sectionMouseX : 0
    const artworkTargetY = hasPointer ? -sectionMouseY : 0
    const targetShapeX = artworkTargetX * ARTWORK_SHAPE_PARALLAX_RANGE
    const targetShapeY = artworkTargetY * ARTWORK_SHAPE_PARALLAX_RANGE
    const targetBadgeX = artworkTargetX * ARTWORK_BADGE_PARALLAX_RANGE
    const targetBadgeY = artworkTargetY * ARTWORK_BADGE_PARALLAX_RANGE

    if (snap) {
        artworkShapeOffset.x = targetShapeX
        artworkShapeOffset.y = targetShapeY
        artworkBadgeOffset.x = targetBadgeX
        artworkBadgeOffset.y = targetBadgeY
    } else {
        artworkShapeOffset.x = frameLerp(artworkShapeOffset.x, targetShapeX, ARTWORK_PARALLAX_EASE, elapsedFrames)
        artworkShapeOffset.y = frameLerp(artworkShapeOffset.y, targetShapeY, ARTWORK_PARALLAX_EASE, elapsedFrames)
        artworkBadgeOffset.x = frameLerp(artworkBadgeOffset.x, targetBadgeX, ARTWORK_PARALLAX_EASE, elapsedFrames)
        artworkBadgeOffset.y = frameLerp(artworkBadgeOffset.y, targetBadgeY, ARTWORK_PARALLAX_EASE, elapsedFrames)
        if (
            Math.abs(artworkShapeOffset.x - targetShapeX) > 0.005 ||
            Math.abs(artworkShapeOffset.y - targetShapeY) > 0.005 ||
            Math.abs(artworkBadgeOffset.x - targetBadgeX) > 0.005 ||
            Math.abs(artworkBadgeOffset.y - targetBadgeY) > 0.005
        ) {
            anyMotion = true
        } else {
            artworkShapeOffset.x = targetShapeX
            artworkShapeOffset.y = targetShapeY
            artworkBadgeOffset.x = targetBadgeX
            artworkBadgeOffset.y = targetBadgeY
        }
    }

    if (artworkShapeElement.value) {
        const nextShapeTransform = `translate3d(${artworkShapeOffset.x.toFixed(2)}px, ${artworkShapeOffset.y.toFixed(2)}px, 0) scale(0.96)`
        if (nextShapeTransform !== cachedArtworkShapeTransform) {
            cachedArtworkShapeTransform = nextShapeTransform
            artworkShapeElement.value.style.transform = nextShapeTransform
        }
    }
    if (artworkBadgeElement.value) {
        const badgeRotation = (currentOffset - INITIAL_CAROUSEL_OFFSET) * BADGE_ROTATION_DEGREES_PER_SLIDE
        const nextBadgeTransform = `translate3d(calc(-52% + ${artworkBadgeOffset.x.toFixed(2)}px), ${artworkBadgeOffset.y.toFixed(2)}px, 0) rotate(${badgeRotation.toFixed(3)}deg)`
        if (nextBadgeTransform !== cachedArtworkBadgeTransform) {
            cachedArtworkBadgeTransform = nextBadgeTransform
            artworkBadgeElement.value.style.transform = nextBadgeTransform
        }
    }

    const spacing        = getSlideSpacing(vw)
    const vertSpacing    = Math.min(75, Math.max(20, vw * 0.05))
    const trackCX        = vw * 0.5
    const trackCY        = vh * (vw <= 480 ? 0.45 : vw <= 1024 ? 0.43 : 0.55)
    const angle          = (vw <= 480 ? 8 : 5) * Math.PI / 180
    const cosA           = Math.cos(angle)
    const sinA           = Math.sin(angle)
    const radius         = Math.max(140, spacing * 0.9)
    const pullEase       = 0.075
    const visualEase     = 0.09
    const activeIdx      = ((Math.round(currentOffset) % N) + N) % N
    if (activeIdx !== previousActiveIndex) {
        previousActiveIndex = activeIdx
        if (activeIdx === FOURTH_PRODUCT_INDEX) startLabelSpin(FOURTH_PRODUCT_INDEX)
    }
    const maxVisible = vw > 1024 ? 5 : 3

    visibleFlags.fill(0)
    visibleSlots.fill(-1)
    edgeFlags.fill(0)

    for (let i = 0; i < N; i++) {
        const offset = wrap(i - currentOffset)
        itemOffsets[i] = offset
        itemDistances[i] = Math.abs(offset)
        sortedIndices[i] = i
    }
    sortedIndices.sort((a, b) => (itemDistances[a]! - itemDistances[b]!) || (itemOffsets[a]! - itemOffsets[b]!))
    for (let k = 0; k < maxVisible; k++) {
        const idx = sortedIndices[k]!
        visibleIndicesList[k] = idx
        visibleFlags[idx] = 1
    }
    for (let a = 1; a < maxVisible; a++) {
        const key = visibleIndicesList[a]!
        const keyOff = itemOffsets[key]!
        let b = a - 1
        while (b >= 0 && itemOffsets[visibleIndicesList[b]!]! > keyOff) {
            visibleIndicesList[b + 1] = visibleIndicesList[b]!
            b--
        }
        visibleIndicesList[b + 1] = key
    }
    for (let slot = 0; slot < maxVisible; slot++) {
        const idx = visibleIndicesList[slot]!
        visibleSlots[idx] = slot
        if (slot === 0 || slot === maxVisible - 1) {
            edgeFlags[idx] = 1
        }
    }

    for (let i = 0; i < N; i++) {
        const offset    = itemOffsets[i]!
        const distance  = itemDistances[i]!
        const isVisible = visibleFlags[i] === 1

        if (isVisible) {
            if (labelsActivated) {
                if (labelLoadState[i] === 0) ensureLabelLoaded(i)
            } else if (staticLabelLoadState[i] === 0) {
                loadStaticProductLabel(i)
            }
        }

        // Target mouse-attraction values
        let tPullX = 0, tPullY = 0, tLean = 0, tLift = 0
        if (hasPointer && !isDragging) {
            const baseX     = offset * spacing
            const baseY     = Math.max(offset, 0) * vertSpacing
            const cx        = trackCX + baseX * cosA - baseY * sinA
            const cy        = trackCY + baseX * sinA + baseY * cosA
            const dx        = mouseLerp.x - cx
            const dy        = mouseLerp.y - cy
            const lx        = dx * cosA + dy * sinA
            const ly        = -dx * sinA + dy * cosA
            const influence = Math.exp(-((lx * lx + ly * ly) / (radius * radius)))
            const hp        = Math.tanh(lx / radius)
            const vp        = Math.tanh(ly / (radius * 0.8))

            tPullX = hp * 36 * influence
            tPullY = vp * 36 * influence
            tLean  = hp * 14 * influence
            tLift  = 0.12 * influence
        }

        if (snap) {
            lPullX[i] = tPullX
            lPullY[i] = tPullY
            lLean[i]  = tLean
            lLift[i]  = tLift
        } else {
            lPullX[i] = frameLerp(lPullX[i]!, tPullX, pullEase, elapsedFrames)
            lPullY[i] = frameLerp(lPullY[i]!, tPullY, pullEase, elapsedFrames)
            lLean[i]  = frameLerp(lLean[i]!,  tLean,  pullEase, elapsedFrames)
            lLift[i]  = frameLerp(lLift[i]!,  tLift,  pullEase, elapsedFrames)
            if (
                Math.abs(lPullX[i]! - tPullX) > 0.005 ||
                Math.abs(lPullY[i]! - tPullY) > 0.005 ||
                Math.abs(lLean[i]!  - tLean)  > 0.005 ||
                Math.abs(lLift[i]!  - tLift)  > 0.0005
            ) {
                anyMotion = true
            } else {
                lPullX[i] = tPullX
                lPullY[i] = tPullY
                lLean[i]  = tLean
                lLift[i]  = tLift
            }
        }

        const tOpacity = isVisible ? Math.max(0.45, 1 - Math.max(0, distance - 1) * 0.16) : 0
        const tBlur    = Math.min(4, distance * 1.3)
        const tBright  = Math.max(0.7, 1.1 - distance * 0.1)
        if (snap) {
            lOpacity[i] = tOpacity
            lBlur[i]    = tBlur
            lBright[i]  = tBright
        } else {
            lOpacity[i] = frameLerp(lOpacity[i]!, tOpacity, visualEase, elapsedFrames)
            lBlur[i]    = frameLerp(lBlur[i]!,    tBlur,    visualEase, elapsedFrames)
            lBright[i]  = frameLerp(lBright[i]!,  tBright,  visualEase, elapsedFrames)
            if (
                Math.abs(lOpacity[i]! - tOpacity) > 0.0005 ||
                Math.abs(lBlur[i]!    - tBlur)    > 0.005 ||
                Math.abs(lBright[i]!  - tBright)  > 0.0005
            ) {
                anyMotion = true
            } else {
                lOpacity[i] = tOpacity
                lBlur[i]    = tBlur
                lBright[i]  = tBright
            }
        }

        const el = itemRefs.value[i]
        if (!el) continue

        const isHov         = hoveredIndex === i && !isDragging
        const spinStartedAt = labelSpinStartedAt[i]!
        if (spinStartedAt >= 0) {
            anyMotion = true
            if (timestamp >= spinStartedAt) {
                const hoverElapsed = timestamp - spinStartedAt
                if (hoverElapsed >= LABEL_SPIN_DURATION) {
                    labelRotations[i] = labelSpinStartRotations[i]! + 1
                    labelSpinStartedAt[i] = -1
                } else {
                    const progress = hoverElapsed / LABEL_SPIN_DURATION
                    labelRotations[i] = labelSpinStartRotations[i]! + easeInOutQuint(progress)
                }
            }
        }
        if (isVisible && !labelReady[i] && staticLabelImages[i] && !Number.isFinite(renderedLabelRotations[i]!)) {
            renderProductLabel(i, labelRotations[i])
        }
        if (isVisible && labelsActivated && labelReady[i] && (!Number.isFinite(renderedLabelRotations[i]) || Math.abs(labelRotations[i]! - renderedLabelRotations[i]!) > LABEL_ROTATION_RENDER_THRESHOLD)) {
            renderProductLabel(i, labelRotations[i])
        }

        const tHoverScale = isHov ? 1.001 : 1
        const tEdgeScale = edgeFlags[i] === 1 ? 0.7 : 1
        const tActiveProg = i === activeIdx ? 1 : 0
        if (snap) {
            lHoverScale[i] = tHoverScale
            lEdgeScale[i] = tEdgeScale
            lActiveProgress[i] = tActiveProg
        } else {
            lHoverScale[i] = frameLerp(lHoverScale[i]!, tHoverScale, 0.12, elapsedFrames)
            lEdgeScale[i] = frameLerp(lEdgeScale[i]!, tEdgeScale, 0.12, elapsedFrames)
            lActiveProgress[i] = frameLerp(lActiveProgress[i]!, tActiveProg, 0.07, elapsedFrames)
            if (
                Math.abs(lHoverScale[i]! - tHoverScale) > 0.0002 ||
                Math.abs(lEdgeScale[i]! - tEdgeScale) > 0.0005 ||
                Math.abs(lActiveProgress[i]! - tActiveProg) > 0.0005
            ) {
                anyMotion = true
            } else {
                lHoverScale[i] = tHoverScale
                lEdgeScale[i] = tEdgeScale
                lActiveProgress[i] = tActiveProg
            }
        }

        const visibleSlot = visibleSlots[i]!
        const animateSlide = vw <= 1024
            ? offset < -0.5
                ? animateLeftEdgeSlide
                : offset > 0.5
                    ? animateRightEdgeSlide
                    : animateCenterSlide
            : visibleSlot < 0
                ? animateLeftCenterSlide
                : visibleSlideAnimations[visibleSlot]!
        const { scale: slideScale, rotation: targetRotation } = animateSlide({
            distance,
            activeProgress: lActiveProgress[i]!,
            edgeScale: lEdgeScale[i]!,
            lift: lLift[i]!,
            hoverScale: lHoverScale[i]!,
            lean: lLean[i]!,
        })
        let targetScale = slideScale
        if (vw > 480 && vw <= 1024) {
            if (i === activeIdx) {
                targetScale *= 1.1
            } else if (Math.abs(offset) < 1.5) {
                targetScale *= offset < 0 ? 0.82 : 0.9
            }
        }
        if (snap || !lSlideRotationInitialized[i]) {
            lSlideRotation[i] = targetRotation
            lSlideRotationInitialized[i] = 1
        } else {
            lSlideRotation[i] = frameLerp(lSlideRotation[i]!, targetRotation, 0.08, elapsedFrames)
            if (Math.abs(lSlideRotation[i]! - targetRotation) > 0.005) {
                anyMotion = true
            } else {
                lSlideRotation[i] = targetRotation
            }
        }
        if (isVisible) {
            if (snap) {
                lSlideScale[i] = targetScale
            } else {
                lSlideScale[i] = frameLerp(lSlideScale[i]!, targetScale, 0.09, elapsedFrames)
                if (Math.abs(lSlideScale[i]! - targetScale) > 0.0005) {
                    anyMotion = true
                } else {
                    lSlideScale[i] = targetScale
                }
            }
        } else {
            lSlideScale[i] = 0.68
        }

        const visNum = isVisible ? 1 : 0
        if (cachedVisible[i] !== visNum) {
            cachedVisible[i] = visNum
            el.style.visibility    = isVisible ? '' : 'hidden'
            el.style.pointerEvents = isVisible ? '' : 'none'
        }

        if (isVisible) {
            const translateX = getSlideHorizontalOffset(offset, spacing, vw) + lPullX[i]!
            const translateY = Math.max(offset, 0) * vertSpacing + lPullY[i]! + sectionMouseOffsetY
            const nextTransform = `translate3d(calc(-50% + ${translateX.toFixed(2)}px), calc(-50% + ${translateY.toFixed(2)}px), 0) rotate(${lSlideRotation[i]!.toFixed(3)}deg) scale(${lSlideScale[i]!.toFixed(4)})`
            if (nextTransform !== cachedTransform[i]) {
                cachedTransform[i] = nextTransform
                el.style.transform = nextTransform
            }
            const nextOpacity = lOpacity[i]!.toFixed(3)
            if (nextOpacity !== cachedOpacity[i]) {
                cachedOpacity[i] = nextOpacity
                el.style.opacity = nextOpacity
            }
            const nextFilter = `brightness(${lBright[i]!.toFixed(3)}) blur(${lBlur[i]!.toFixed(2)}px)`
            if (nextFilter !== cachedFilter[i]) {
                cachedFilter[i] = nextFilter
                el.style.filter = nextFilter
            }
            const nextZ = String(isHov ? 20 : 10 - Math.round(distance))
            if (nextZ !== cachedZIndex[i]) {
                cachedZIndex[i] = nextZ
                el.style.zIndex = nextZ
            }
        } else if (cachedOpacity[i] !== '0') {
            cachedOpacity[i] = '0'
            el.style.opacity = '0'
        }

        const activeNum = i === activeIdx ? 1 : 0
        if (cachedActive[i] !== activeNum) {
            cachedActive[i] = activeNum
            el.classList.toggle('is-active', activeNum === 1)
        }
        const hovNum = isHov ? 1 : 0
        if (cachedHovered[i] !== hovNum) {
            cachedHovered[i] = hovNum
            el.classList.toggle('is-hovered', hovNum === 1)
        }
    }

    return anyMotion
}

function tick(timestamp: number) {
    rafId = 0
    if (stepFrame(timestamp, false)) {
        rafId = requestAnimationFrame(tick)
    } else {
        previousFrameTime = 0
    }
}

// ── Event handlers ────────────────────────────────────────────────────────────
function onSectionPointerMove(e: PointerEvent) {
    if (e.pointerType !== 'mouse' || !sliderElement.value) return
    const target = e.target
    if (!(target instanceof Element) || !target.closest('.banner-product')) {
        hoveredIndex = -1
        clearTimeout(productHoverTimeout)
        hideCursorLabel()
    }

    const r = sliderElement.value.getBoundingClientRect()
    mouse.x = e.clientX - r.left
    mouse.y = e.clientY - r.top
    sectionWidth = r.width
    sectionHeight = r.height
    scheduleTick()
}

function onPointerEnter(e: PointerEvent) {
    if (e.pointerType !== 'mouse') return
    hasPointer = true
    scheduleTick()
}

function onPointerLeave(e: PointerEvent) {
    if (e.pointerType !== 'mouse') return
    hasPointer   = false
    hoveredIndex = -1
    clearTimeout(productHoverTimeout)
    hideCursorLabel()
    scheduleTick()
}

function startLabelSpin(index: number) {
    if (labelSpinStartedAt[index] >= 0) return
    labelSpinStartRotations[index] = labelRotations[index]
    labelSpinStartedAt[index] = performance.now()
    scheduleTick()
}

function onProductPointerEnter(e: PointerEvent, i: number) {
    if (e.pointerType !== 'mouse') return
    void activateLabels()
    clearTimeout(productHoverTimeout)
    hoveredIndex = i
    showCursorLabel('Discover the product')
    scheduleTick()
    if (labelSpinStartedAt[i] < 0) {
        productHoverTimeout = setTimeout(() => {
            if (hoveredIndex === i) {
                startLabelSpin(i)
            }
        }, LABEL_HOVER_DWELL_MS)
    }
}

function onProductPointerLeave(e: PointerEvent, i: number) {
    if (e.pointerType !== 'mouse') return
    if (hoveredIndex !== i) return
    clearTimeout(productHoverTimeout)
    productHoverTimeout = setTimeout(() => {
        if (hoveredIndex === i) {
            hoveredIndex = -1
            hideCursorLabel()
            scheduleTick()
        }
    }, 80)
}

function onTrackPointerDown(e: PointerEvent) {
    if (e.button !== 0) return
    void activateLabels()
    isDragging      = true
    suppressClick   = false
    pointerStartX   = e.clientX
    lastPointerX    = e.clientX
    dragStartOffset = currentOffset
    velocity        = 0
    hasPointer      = false
    hoveredIndex    = -1;
    hideCursorLabel()
    if (trackElement.value) trackElement.value.classList.add('is-dragging')
    scheduleTick()
}

const trackElement = ref<HTMLElement | null>(null)

function onTrackPointerMove(e: PointerEvent) {
    if (!isDragging) return

    const dx = e.clientX - lastPointerX
    lastPointerX = e.clientX

    const rawDrag = e.clientX - pointerStartX
    if (Math.abs(rawDrag) > 8) suppressClick = true

    const spacing = getSlideSpacing()
    const unit = dx / spacing
    velocity = lerp(velocity, -unit, 0.4)

    targetOffset = dragStartOffset - rawDrag / spacing
    scheduleTick()
}

function onTrackPointerUp(e: PointerEvent) {
    if (!isDragging) return
    isDragging = false

    if (trackElement.value) trackElement.value.classList.remove('is-dragging')
    scheduleTick()

    if (suppressClick) {
        clearTimeout(suppressClickTimeout)
        suppressClickTimeout = setTimeout(() => { suppressClick = false }, 0)
        return
    }

}

function onItemClick(e: MouseEvent, index: number) {
    if (suppressClick) {
        e.preventDefault()
        e.stopPropagation()
        suppressClick = false
        return
    }
    hideCursorLabel()
    const el = e.currentTarget as HTMLElement | null
    const product = products[index]
    if (el && product) {
        const flight = captureJarFlight(el, {
            labelUrl: `/images/${product.label}`,
        })
        if (flight) {
            jarFlight.value = flight
            el.style.visibility = 'hidden'
        }
    }
}

function onKeydown(e: KeyboardEvent) {
    if (e.key === 'ArrowLeft') {
        void activateLabels()
        e.preventDefault()
        targetOffset -= 1
        velocity = 0
        scheduleTick()
    } else if (e.key === 'ArrowRight') {
        void activateLabels()
        e.preventDefault()
        targetOffset += 1
        velocity = 0
        scheduleTick()
    }
}

// ── Wheel / scroll handler ────────────────────────────────────────────────────
let wheelAccum = 0
let wheelTimeout: ReturnType<typeof setTimeout> | undefined

function onWheel(e: WheelEvent) {
    e.preventDefault()
    void activateLabels()

    let delta = e.deltaY
    if (e.deltaMode === 1) delta *= 30
    if (e.deltaMode === 2) delta *= 300

    const spacing = getSlideSpacing()
    wheelAccum += delta / spacing
    scheduleTick()

    clearTimeout(wheelTimeout)
    wheelTimeout = setTimeout(() => { wheelAccum = 0 }, 150)
}

function onWindowResize() {
    if (jarRenderer) {
        const firstCanvas = labelRefs.value[0]
        const baseW = firstCanvas?.offsetWidth || 320
        const baseH = firstCanvas?.offsetHeight || 515
        jarRenderer.resize(baseW, baseH)
        const { width: rw, height: rh } = jarRenderer.getDimensions()
        for (let i = 0; i < N; i++) {
            const canvas = labelRefs.value[i]
            if (canvas && (canvas.width !== rw || canvas.height !== rh)) {
                canvas.width = rw
                canvas.height = rh
            }
            renderedLabelRotations[i] = Number.NaN
        }
    }
    stepFrame(performance.now(), true)
}

onMounted(() => {
    const canShowNow = isPageTransitionLifting.value ||
        introClosing.value ||
        (isAppReady.value && !isPageTransitionActive.value)

    if (canShowNow) {
        revealArtwork()
    }

    const isReturningHome = shouldDelayHomeSlider.value
    if (isReturningHome) {
        isProductSliderVisible.value = false
        shouldDelayHomeSlider.value = false
        productSliderRevealTimer = window.setTimeout(() => {
            isProductSliderVisible.value = true
            if (isReturningHome) triggerReturnLabelSpin()
            productSliderRevealTimer = null
        }, 1000)
    }

    window.addEventListener('resize', onWindowResize)
    sliderElement.value?.addEventListener('wheel', onWheel, { passive: false })

    stepFrame(performance.now(), true)
    if (!isReturningHome) {
        isProductSliderVisible.value = true
    }

    if (isReturningHome) {
        void activateLabels()
    } else if (!isAppReady.value) {
        void activateLabels()
    } else {
        heroLabelsReady.value = true
        scheduleLabelActivation()
    }

    for (let i = 0; i < N; i++) {
        if (!visibleFlags[i]) continue
        loadStaticProductLabel(i)
        const image = itemRefs.value[i]?.querySelector('img')
        if (image?.complete && image.naturalWidth > 0) {
            renderProductLabel(i)
        }
    }
})

onBeforeUnmount(() => {
    isUnmounted = true
    if (artworkRevealTimer !== null) {
        window.clearTimeout(artworkRevealTimer)
    }
    if (productSliderRevealTimer !== null) {
        window.clearTimeout(productSliderRevealTimer)
    }
    if (labelActivationTimer !== null) window.clearTimeout(labelActivationTimer)
    if (labelActivationIdleId !== null) window.cancelIdleCallback(labelActivationIdleId)
    staticLabelImages.forEach((source) => {
        if (source && 'close' in source) source.close()
    })
    if (rafId) cancelAnimationFrame(rafId)
    rafId = 0
    clearTimeout(suppressClickTimeout)
    clearTimeout(productHoverTimeout)
    clearTimeout(wheelTimeout)
    sliderElement.value?.removeEventListener('wheel', onWheel)
    window.removeEventListener('resize', onWindowResize)
    jarMaterials.forEach((m) => m?.dispose())
    jarMaterials.length = 0
    jarRenderer?.dispose()
    jarRenderer = null
})
</script>

<template>
    <section
        ref="sliderElement"
        class="banner-slider"
        aria-roledescription="carousel"
        aria-label="BESTPICKLE FARM products"
        tabindex="0"
        @keydown="onKeydown"
        @pointermove="onSectionPointerMove"
        @pointerenter="onPointerEnter"
        @pointerleave="onPointerLeave"
    >
        <div class="banner-artwork" :class="{ 'is-visible': isArtworkVisible }" aria-hidden="true">
            <img ref="artworkShapeElement" class="banner-artwork__shape" src="/images/back-slider-home.webp" alt="" fetchpriority="low" width="1407" height="601" />
            <img ref="artworkBadgeElement" class="banner-artwork__badge" src="/images/circle-text-en.webp" alt="" fetchpriority="low" width="885" height="884" />
        </div>

        <div
            ref="trackElement"
            class="banner-track"
            :class="{ 'is-return-delayed': !isProductSliderVisible }"
            :aria-hidden="!isProductSliderVisible"
            :inert="!isProductSliderVisible"
            @pointerdown="onTrackPointerDown"
            @pointermove="onTrackPointerMove"
            @pointerup="onTrackPointerUp"
            @pointercancel="onTrackPointerUp"
            @dragstart.prevent
        >
            <NuxtLink
                v-for="(product, index) in products"
                :key="product.href"
                :ref="(el: any) => setItemRef((el?.$el ?? el) as HTMLElement | null, index)"
                class="banner-product"
                :to="product.href"
                :prefetch="false"
                :aria-label="product.name"
                draggable="false"
                @focus="activateLabels"
                @pointerenter="onProductPointerEnter($event, index)"
                @pointerleave="onProductPointerLeave($event, index)"
                @click="onItemClick($event, index)"
            >
                <img
                    :src="`/images/${product.image}`"
                    :srcset="`/images/${product.image.replace(/\.webp$/, '-320.webp')} 320w, /images/${product.image.replace(/\.webp$/, '-480.webp')} 480w, /images/${product.image} 995w`"
                    sizes="(min-width: 1025px) 20vw, (min-width: 481px) 31vw, 30vw"
                    :alt="product.name"
                    width="995"
                    height="1600"
                    draggable="false"
                    :loading="index === INITIAL_LCP_PRODUCT_INDEX ? 'eager' : 'lazy'"
                    :fetchpriority="index === INITIAL_LCP_PRODUCT_INDEX ? 'high' : 'auto'"
                    :decoding="index === INITIAL_LCP_PRODUCT_INDEX ? 'sync' : 'async'"
                    @load="onProductImageLoad(index)"
                />
                <canvas
                    :ref="(el) => setLabelRef(el as HTMLCanvasElement | null, index)"
                    class="banner-product__label"
                    width="540"
                    height="869"
                    aria-hidden="true"
                />
            </NuxtLink>
        </div>

        <NuxtLink to="/privacy" class="banner-button">Privacy & Cookies</NuxtLink>
        <p class="banner-prompt desktop-prompt">Scroll for discover</p>
        <p class="banner-prompt mobile-prompt">Slide for discover</p>
    </section>
</template>
