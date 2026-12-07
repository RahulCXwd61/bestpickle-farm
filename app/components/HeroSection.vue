<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { MeshStandardMaterial, Vector2 } from 'three'
import { useCursorLabel } from '~/composables/useCursorLabel'
import {
    captureJarFlight,
    useJarFlight,
    usePageTransitionActive,
    usePageTransitionLifting,
    useIsAppReady,
} from '~/composables/usePageTransition'

const { show: showCursorLabel, hide: hideCursorLabel } = useCursorLabel()
const jarFlight = useJarFlight()
const isPageTransitionActive = usePageTransitionActive()
const isPageTransitionLifting = usePageTransitionLifting()
const isAppReady = useIsAppReady()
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
const isProductSliderVisible = ref(true)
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
}

// When navigating from another page, the curtain lifts:
watch(isPageTransitionLifting, (lifting) => {
    if (lifting) {
        revealArtwork()
    }
})

// When initial fruit loader completes:
watch(isAppReady, (ready) => {
    if (ready) {
        revealArtwork()
    }
})

interface JarMaterialItem {
    material: MeshStandardMaterial
    setOffset: (offset: number) => void
    dispose: () => void
}

interface JarRenderer {
    createMaterial: (url: string, onLoad?: () => void) => JarMaterialItem
    render: (item: JarMaterialItem, offset: number) => void
    blit: (ctx: CanvasRenderingContext2D) => void
    resize: (width: number, height: number) => void
    getDimensions: () => { width: number; height: number }
    dispose: () => void
}

const CYL_CONFIG = {
    CYL_TOP: 0.27,
    CYL_BOT: 0.87,
    CYL_WIDTH: 0.885,
    CYL_CURV: 3,
    GAP_LABEL: 0.09,
    FRONT_ROT: 182,
    LIGHT_INT: 0.58,
    LIGHT_AMB: 0.89,
    LIGHT_X: -1,
} as const

const ASPECT_RATIO = 630 / 1013

async function createJarRenderer(): Promise<JarRenderer> {
    const THREE = await import('three')
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
    renderer.outputColorSpace = THREE.SRGBColorSpace
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy()
    const textureLoader = new THREE.TextureLoader()

    const scene = new THREE.Scene()
    const camera = new THREE.OrthographicCamera(
        -ASPECT_RATIO / 2,
        ASPECT_RATIO / 2,
        0.5,
        -0.5,
        0.01,
        10
    )
    camera.position.z = 5

    const ambientLight = new THREE.AmbientLight(0xffffff, CYL_CONFIG.LIGHT_AMB)
    scene.add(ambientLight)

    const spotLight = new THREE.SpotLight(0xffffff, CYL_CONFIG.LIGHT_INT * 5)
    spotLight.distance = 6
    spotLight.angle = Math.PI / 4
    spotLight.penumbra = 0.7
    spotLight.decay = 1.2
    spotLight.position.set(CYL_CONFIG.LIGHT_X, 0.5, 0.6)
    scene.add(spotLight, spotLight.target)
    spotLight.target.position.x = 0
    spotLight.target.updateMatrixWorld()

    const mesh = new THREE.Mesh()
    scene.add(mesh)

    const cylHeight = CYL_CONFIG.CYL_BOT - CYL_CONFIG.CYL_TOP
    const cylRadius = CYL_CONFIG.CYL_WIDTH * ASPECT_RATIO / 2
    const points: Vector2[] = []
    const segments = 16
    for (let i = 0; i <= segments; i++) {
        points.push(new THREE.Vector2(cylRadius, (i / segments - 0.5) * cylHeight))
    }
    mesh.geometry = new THREE.LatheGeometry(points, 128)
    mesh.position.y = 0.5 - (CYL_CONFIG.CYL_TOP + CYL_CONFIG.CYL_BOT) / 2
    mesh.rotation.x = CYL_CONFIG.CYL_CURV * Math.PI / 180

    let renderWidth = 0
    let renderHeight = 0

    return {
        createMaterial(url: string, onLoad?: () => void) {
            const uGap = { value: CYL_CONFIG.GAP_LABEL }
            const uOffset = { value: CYL_CONFIG.FRONT_ROT / 360 }

            const texture = textureLoader.load(url, () => {
                onLoad?.()
            })
            texture.wrapS = THREE.RepeatWrapping
            texture.wrapT = THREE.ClampToEdgeWrapping
            texture.colorSpace = THREE.SRGBColorSpace
            texture.generateMipmaps = true
            texture.minFilter = THREE.LinearMipmapLinearFilter
            texture.magFilter = THREE.LinearFilter
            texture.anisotropy = maxAnisotropy

            const material = new THREE.MeshStandardMaterial({
                map: texture,
                side: THREE.FrontSide,
                roughness: 0.72,
                metalness: 0,
            })

            material.onBeforeCompile = (shader) => {
                shader.uniforms.uGap = uGap
                shader.uniforms.uOffset = uOffset
                shader.fragmentShader = shader.fragmentShader.replace(
                    '#include <common>',
                    `#include <common>
uniform float uGap;
uniform float uOffset;`
                )
                shader.fragmentShader = shader.fragmentShader.replace(
                    '#include <map_fragment>',
                    `
                    #ifdef USE_MAP
                      float _u = fract(vMapUv.x + uOffset);
                      if (_u >= 1.0 - uGap) discard;
                      float _r = _u / max(1.0 - uGap, 0.001);
                      vec4 sampledDiffuseColor = texture2D(map, vec2(_r, vMapUv.y));
                      diffuseColor *= sampledDiffuseColor;
                    #endif
                    `
                )
            }

            return {
                material,
                setOffset(offset: number) {
                    uOffset.value = offset
                },
                dispose() {
                    material.dispose()
                    texture.dispose()
                },
            }
        },

        render(item: JarMaterialItem, offset: number) {
            item.setOffset(offset)
            mesh.material = item.material
            renderer.render(scene, camera)
        },

        blit(ctx: CanvasRenderingContext2D) {
            ctx.clearRect(0, 0, renderWidth, renderHeight)
            ctx.drawImage(renderer.domElement, 0, 0)
        },

        resize(width: number, height: number) {
            const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2)
            const MAX_SCALE = 1.35
            renderer.setPixelRatio(dpr)
            renderer.setSize(width * MAX_SCALE, height * MAX_SCALE, false)
            renderWidth = renderer.domElement.width
            renderHeight = renderer.domElement.height
        },

        getDimensions() {
            return { width: renderWidth, height: renderHeight }
        },

        dispose() {
            mesh.geometry.dispose()
            renderer.dispose()
            renderer.forceContextLoss?.()
        },
    }
}

let jarRenderer: JarRenderer | null = null
const jarMaterials: (JarMaterialItem | undefined)[] = []

function setItemRef(el: HTMLElement | null, i: number) {
    if (el) itemRefs.value[i] = el
}

function setLabelRef(el: HTMLCanvasElement | null, i: number) {
    if (el) labelRefs.value[i] = el
}

function renderProductLabel(index: number, rotation = 0) {
    if (!jarRenderer || !jarMaterials[index] || !labelReady[index]) return
    const canvas = labelRefs.value[index]
    if (!canvas) return

    const context = canvas.getContext('2d')
    if (!context) return

    const offset = CYL_CONFIG.FRONT_ROT / 360 - rotation
    jarRenderer.render(jarMaterials[index]!, offset)
    jarRenderer.blit(context)
    renderedLabelRotations[index] = rotation
}

// ── Constants ─────────────────────────────────────────────────────────────────
const N = products.length
const INITIAL_CAROUSEL_OFFSET = 2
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

// Mouse-attraction state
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

// Per-product lerped values
const lPullX   = new Float32Array(N)
const lPullY   = new Float32Array(N)
const lLean    = new Float32Array(N)
const lLift    = new Float32Array(N)
const lHoverScale = new Float32Array(N).fill(0.1)
const lActiveTiltMatch = new Float32Array(N)
const lActiveProgress = new Float32Array(N)
const lEdgeScale = new Float32Array(N).fill(1)
const lSlideScale = new Float32Array(N).fill(1)
const lSlideRotation = new Float32Array(N)
const lSlideRotationInitialized = new Uint8Array(N)
const lOpacity = new Float32Array(N).fill(1)
const lBlur    = new Float32Array(N)
const lBright  = new Float32Array(N).fill(1.1)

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

function tick(timestamp: number) {
    rafId = requestAnimationFrame(tick)
    const elapsedFrames = previousFrameTime
        ? Math.min((timestamp - previousFrameTime) / (1000 / 60), 3)
        : 1
    previousFrameTime = timestamp

    const vw = typeof window !== 'undefined' ? window.innerWidth  : 1280
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800

    // 1. Advance carousel position
    if (isDragging) {
        // While dragging: currentOffset tracks targetOffset instantly
        currentOffset = targetOffset
    } else {
        // Drain wheel accumulator: transfer a portion into velocity each frame
        if (Math.abs(wheelAccum) > 0.0005) {
            const drain  = wheelAccum * (1 - Math.pow(1 - 0.03, elapsedFrames))
            velocity    += drain
            wheelAccum  -= drain
        } else {
            wheelAccum = 0
        }

        velocity    *= Math.pow(0.90, elapsedFrames)
        targetOffset += velocity * elapsedFrames

        const snapped = Math.round(targetOffset)
        targetOffset  = frameLerp(targetOffset, snapped, 0.055, elapsedFrames)
        currentOffset = frameLerp(currentOffset, targetOffset, 0.10, elapsedFrames)

        if (Math.abs(velocity) < 0.0003) velocity = 0
    }

    // 2. Smooth mouse
    if (hasPointer) {
        mouseLerp.x = frameLerp(mouseLerp.x, mouse.x, 0.09, elapsedFrames)
        mouseLerp.y = frameLerp(mouseLerp.y, mouse.y, 0.09, elapsedFrames)
    }
    const sectionMouseY = sectionHeight > 0
        ? Math.min(1, Math.max(-1, (mouseLerp.y / sectionHeight) * 2 - 1))
        : 0
    const sectionMouseX = sectionWidth > 0
        ? Math.min(1, Math.max(-1, (mouseLerp.x / sectionWidth) * 2 - 1))
        : 0
    sectionMouseOffsetY = frameLerp(
        sectionMouseOffsetY,
        hasPointer ? sectionMouseY * SECTION_MOUSE_VERTICAL_RANGE : 0,
        0.08,
        elapsedFrames,
    )
    const artworkTargetX = hasPointer ? -sectionMouseX : 0
    const artworkTargetY = hasPointer ? -sectionMouseY : 0
    artworkShapeOffset.x = frameLerp(
        artworkShapeOffset.x,
        artworkTargetX * ARTWORK_SHAPE_PARALLAX_RANGE,
        ARTWORK_PARALLAX_EASE,
        elapsedFrames,
    )
    artworkShapeOffset.y = frameLerp(
        artworkShapeOffset.y,
        artworkTargetY * ARTWORK_SHAPE_PARALLAX_RANGE,
        ARTWORK_PARALLAX_EASE,
        elapsedFrames,
    )
    artworkBadgeOffset.x = frameLerp(
        artworkBadgeOffset.x,
        artworkTargetX * ARTWORK_BADGE_PARALLAX_RANGE,
        ARTWORK_PARALLAX_EASE,
        elapsedFrames,
    )
    artworkBadgeOffset.y = frameLerp(
        artworkBadgeOffset.y,
        artworkTargetY * ARTWORK_BADGE_PARALLAX_RANGE,
        ARTWORK_PARALLAX_EASE,
        elapsedFrames,
    )
    if (artworkShapeElement.value) {
        artworkShapeElement.value.style.transform =
            `translate3d(${artworkShapeOffset.x}px, ${artworkShapeOffset.y}px, 0) scale(0.96)`
    }
    if (artworkBadgeElement.value) {
        const badgeRotation = (currentOffset - INITIAL_CAROUSEL_OFFSET) * BADGE_ROTATION_DEGREES_PER_SLIDE
        artworkBadgeElement.value.style.transform =
            `translate3d(calc(-52% + ${artworkBadgeOffset.x}px), ${artworkBadgeOffset.y}px, 0) rotate(${badgeRotation}deg)`
    }

    // 3. Per-product update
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
    // Determine max visible products: 5 for desktop (> 1024px), 3 for tablet & mobile (<= 1024px)
    const maxVisible = vw > 1024 ? 5 : 3

    // Find the closest products to currentOffset
    const itemsByDistance: { index: number; dist: number; offset: number }[] = []
    for (let i = 0; i < N; i++) {
        const offset = wrap(i - currentOffset)
        itemsByDistance.push({ index: i, offset, dist: Math.abs(offset) })
    }
    itemsByDistance.sort((a, b) => a.dist - b.dist || a.offset - b.offset)
    const visibleItems = itemsByDistance.slice(0, maxVisible)
    const visibleItemsByPosition = visibleItems.slice().sort((a, b) => a.offset - b.offset)
    const visibleIndices = new Set(visibleItems.map(item => item.index))
    const visibleSlotByIndex = new Map(visibleItemsByPosition.map((item, slot) => [item.index, slot]))
    const edgeIndices = new Set(visibleItems
        .slice()
        .sort((a, b) => a.offset - b.offset)
        .filter((_, index, items) => index === 0 || index === items.length - 1)
        .map(item => item.index))

    for (let i = 0; i < N; i++) {
        const offset    = wrap(i - currentOffset)
        const distance  = Math.abs(offset)
        const isVisible = visibleIndices.has(i)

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

        lPullX[i] = frameLerp(lPullX[i], tPullX, pullEase, elapsedFrames)
        lPullY[i] = frameLerp(lPullY[i], tPullY, pullEase, elapsedFrames)
        lLean[i]  = frameLerp(lLean[i],  tLean,  pullEase, elapsedFrames)
        lLift[i]  = frameLerp(lLift[i],  tLift,  pullEase, elapsedFrames)

        const tOpacity = isVisible ? Math.max(0.45, 1 - Math.max(0, distance - 1) * 0.16) : 0
        const tBlur    = Math.min(4, distance * 1.3)
        const tBright  = Math.max(0.7, 1.1 - distance * 0.1)
        lOpacity[i] = frameLerp(lOpacity[i], tOpacity, visualEase, elapsedFrames)
        lBlur[i]    = frameLerp(lBlur[i],    tBlur,    visualEase, elapsedFrames)
        lBright[i]  = frameLerp(lBright[i],  tBright,  visualEase, elapsedFrames)

        const el = itemRefs.value[i]
        if (!el) continue

        const isHov      = hoveredIndex === i && !isDragging
        const spinStartedAt = labelSpinStartedAt[i]
        if (spinStartedAt >= 0 && timestamp >= spinStartedAt) {
            const hoverElapsed = timestamp - spinStartedAt
            if (hoverElapsed >= LABEL_SPIN_DURATION) {
                labelRotations[i] = labelSpinStartRotations[i] + 1
                labelSpinStartedAt[i] = -1
            } else {
                const progress = hoverElapsed / LABEL_SPIN_DURATION
                labelRotations[i] = labelSpinStartRotations[i] + easeInOutQuint(progress)
            }
        }
        if (!Number.isFinite(renderedLabelRotations[i]) || Math.abs(labelRotations[i] - renderedLabelRotations[i]) > LABEL_ROTATION_RENDER_THRESHOLD) {
            renderProductLabel(i, labelRotations[i])
        }
        const lift       = lLift[i]
        lHoverScale[i] = frameLerp(lHoverScale[i], isHov ? 1.001 : 1, 0.12, elapsedFrames)
        lEdgeScale[i] = frameLerp(lEdgeScale[i], edgeIndices.has(i) ? 0.7 : 1, 0.12, elapsedFrames)
        const visibleSlot = visibleSlotByIndex.get(i)
        const animateSlide = vw <= 1024
            ? offset < -0.5
                ? animateLeftEdgeSlide
                : offset > 0.5
                    ? animateRightEdgeSlide
                    : animateCenterSlide
            : visibleSlot === undefined
                ? animateLeftCenterSlide
                : visibleSlideAnimations[visibleSlot]
        lActiveProgress[i] = frameLerp(lActiveProgress[i], i === activeIdx ? 1 : 0, 0.07, elapsedFrames)
        const { scale: slideScale, rotation: targetRotation } = animateSlide({
            distance,
            activeProgress: lActiveProgress[i],
            edgeScale: lEdgeScale[i],
            lift,
            hoverScale: lHoverScale[i],
            lean: lLean[i],
        })
        let targetScale = slideScale
        if (vw > 480 && vw <= 1024) {
            if (i === activeIdx) {
                targetScale *= 1.1
            } else if (Math.abs(offset) < 1.5) {
                targetScale *= offset < 0 ? 0.82 : 0.9
            }
        }
        if (lSlideRotationInitialized[i]) {
            lSlideRotation[i] = frameLerp(lSlideRotation[i], targetRotation, 0.08, elapsedFrames)
        } else {
            lSlideRotation[i] = targetRotation
            lSlideRotationInitialized[i] = 1
        }
        if (isVisible) {
            lSlideScale[i] = frameLerp(lSlideScale[i], targetScale, 0.09, elapsedFrames)
        } else {
            lSlideScale[i] = 0.68
        }

        const translateX = getSlideHorizontalOffset(offset, spacing, vw) + lPullX[i]
        const translateY = Math.max(offset, 0) * vertSpacing + lPullY[i] + sectionMouseOffsetY
        el.style.transform = `translate3d(calc(-50% + ${translateX}px), calc(-50% + ${translateY}px), 0) rotate(${lSlideRotation[i]}deg) scale(${lSlideScale[i]})`
        el.style.opacity   = String(lOpacity[i])
        el.style.filter    = `brightness(${lBright[i]}) blur(${lBlur[i]}px)`
        el.style.zIndex    = String(isHov ? 20 : 10 - Math.round(distance))

        el.style.visibility    = isVisible ? '' : 'hidden'
        el.style.pointerEvents = isVisible ? '' : 'none'

        el.classList.toggle('is-active',  i === activeIdx)
        el.classList.toggle('is-hovered', isHov)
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
}

function onPointerEnter(e: PointerEvent) {
    if (e.pointerType !== 'mouse') return
    hasPointer = true
}

function onPointerLeave(e: PointerEvent) {
    if (e.pointerType !== 'mouse') return
    hasPointer   = false
    hoveredIndex = -1
    clearTimeout(productHoverTimeout)
    hideCursorLabel()
}

function startLabelSpin(index: number) {
    if (labelSpinStartedAt[index] >= 0) return
    labelSpinStartRotations[index] = labelRotations[index]
    labelSpinStartedAt[index] = performance.now()
}

function onProductPointerEnter(e: PointerEvent, i: number) {
    if (e.pointerType !== 'mouse') return
    clearTimeout(productHoverTimeout)
    hoveredIndex = i
    showCursorLabel('Discover the product')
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
        }
    }, 80)
}

function onTrackPointerDown(e: PointerEvent) {
    if (e.button !== 0) return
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
}

function onTrackPointerUp(e: PointerEvent) {
    if (!isDragging) return
    isDragging = false

    if (trackElement.value) trackElement.value.classList.remove('is-dragging')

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
        e.preventDefault()
        targetOffset -= 1
        velocity = 0
    } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        targetOffset += 1
        velocity = 0
    }
}

// ── Wheel / scroll handler ────────────────────────────────────────────────────
let wheelAccum = 0
let wheelTimeout: ReturnType<typeof setTimeout> | undefined
let jarIdleId: number | null = null

function onWheel(e: WheelEvent) {
    e.preventDefault()

    let delta = e.deltaY
    if (e.deltaMode === 1) delta *= 30
    if (e.deltaMode === 2) delta *= 300

    const spacing = getSlideSpacing()
    wheelAccum += delta / spacing

    clearTimeout(wheelTimeout)
    wheelTimeout = setTimeout(() => { wheelAccum = 0 }, 150)
}

function onWindowResize() {
    if (!jarRenderer) return
    const firstCanvas = labelRefs.value[0]
    const baseW = firstCanvas?.offsetWidth || 540
    const baseH = firstCanvas?.offsetHeight || 869
    jarRenderer.resize(baseW, baseH)
    const { width: rw, height: rh } = jarRenderer.getDimensions()
    for (let i = 0; i < N; i++) {
        const canvas = labelRefs.value[i]
        if (canvas) {
            canvas.width = rw
            canvas.height = rh
        }
        renderedLabelRotations[i] = Number.NaN
    }
}

onMounted(() => {
    if (
        isPageTransitionLifting.value ||
        (isAppReady.value && !isPageTransitionActive.value)
    ) {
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

    const initializeJarRenderer = async () => {
        jarRenderer = await createJarRenderer()
        const firstCanvas = labelRefs.value[0]
        const baseW = firstCanvas?.offsetWidth || 540
        const baseH = firstCanvas?.offsetHeight || 869
        jarRenderer.resize(baseW, baseH)
        const { width: rw, height: rh } = jarRenderer.getDimensions()

        products.forEach((product, index) => {
            const canvas = labelRefs.value[index]
            if (canvas) {
                canvas.width = rw
                canvas.height = rh
            }
            jarMaterials[index] = jarRenderer!.createMaterial(`/images/${product.label}`, () => {
                labelReady[index] = 1
                renderProductLabel(index, labelRotations[index])
            })
        })
    }

    if ('requestIdleCallback' in window) {
        jarIdleId = window.requestIdleCallback(() => {
            jarIdleId = null
            void initializeJarRenderer()
        }, { timeout: 1500 })
    } else {
        jarIdleId = window.setTimeout(() => {
            jarIdleId = null
            void initializeJarRenderer()
        }, 150)
    }

    window.addEventListener('resize', onWindowResize)

    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280
    const maxVisible = vw > 1024 ? 5 : 3
    const itemsByDistance: { index: number; dist: number; offset: number }[] = []
    for (let i = 0; i < N; i++) {
        const offset = wrap(i - currentOffset)
        itemsByDistance.push({ index: i, offset, dist: Math.abs(offset) })
    }
    itemsByDistance.sort((a, b) => a.dist - b.dist || a.offset - b.offset)
    const initialVisible = new Set(itemsByDistance.slice(0, maxVisible).map(item => item.index))

    for (let i = 0; i < N; i++) {
        const d = Math.abs(wrap(i - currentOffset))
        const isVis = initialVisible.has(i)
        lOpacity[i] = isVis ? Math.max(0.45, 1 - d * 0.18) : 0
        lBlur[i]    = isVis ? Math.min(3, d * 1.2) : 5
        lBright[i]  = isVis ? Math.max(0.75, 1.1 - d * 0.1) : 0.6

        const el = itemRefs.value[i]
        if (el && !isVis) {
            el.style.visibility = 'hidden'
            el.style.opacity = '0'
            el.style.pointerEvents = 'none'
        }
    }

    sliderElement.value?.addEventListener('wheel', onWheel, { passive: false })
    rafId = requestAnimationFrame(tick)
})

onBeforeUnmount(() => {
    if (jarIdleId !== null) {
        if ('cancelIdleCallback' in window) {
            window.cancelIdleCallback(jarIdleId)
        } else {
            window.clearTimeout(jarIdleId)
        }
        jarIdleId = null
    }
    if (artworkRevealTimer !== null) {
        window.clearTimeout(artworkRevealTimer)
    }
    if (productSliderRevealTimer !== null) {
        window.clearTimeout(productSliderRevealTimer)
    }
    cancelAnimationFrame(rafId)
    clearTimeout(suppressClickTimeout)
    clearTimeout(productHoverTimeout)
    clearTimeout(wheelTimeout)
    sliderElement.value?.removeEventListener('wheel', onWheel)
    window.removeEventListener('resize', onWindowResize)
    jarMaterials.forEach((m) => m?.dispose())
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
            <img ref="artworkShapeElement" class="banner-artwork__shape" src="/images/back-slider-home.webp" alt="" fetchpriority="high" width="995" height="1600" />
            <img ref="artworkBadgeElement" class="banner-artwork__badge" src="/images/circle-text-en.webp" alt="" fetchpriority="high" width="995" height="1600" />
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
                :aria-label="product.name"
                draggable="false"
                @pointerenter="onProductPointerEnter($event, index)"
                @pointerleave="onProductPointerLeave($event, index)"
                @click="onItemClick($event, index)"
            >
                <img
                    :src="`/images/${product.image}`"
                    :alt="product.name"
                    width="995"
                    height="1600"
                    draggable="false"
                    :loading="index === 0 ? 'eager' : 'lazy'"
                    :fetchpriority="index === 0 ? 'high' : 'auto'"
                    :decoding="index === 0 ? 'sync' : 'async'"
                    @load="renderProductLabel(index)"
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

        <a href="/privacy" class="banner-button">Privacy & Cookies</a>
        <p class="banner-prompt desktop-prompt">Scroll for discover</p>
        <p class="banner-prompt mobile-prompt">Slide for discover</p>
    </section>
</template>
