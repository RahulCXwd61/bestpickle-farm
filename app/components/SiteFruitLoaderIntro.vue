<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { LOADER_FRUITS } from '~/utils/loaderFruits'
import { scopeSvgIds } from '~/utils/scopeSvgIds'

const props = withDefaults(
    defineProps<{
        closeDelayMs?: number
        gravity?: number
    }>(),
    {
        closeDelayMs: 1800,
        gravity: 3.35,
    }
)

const emit = defineEmits<{
    complete: []
}>()

const PROGRESS_START_DELAY_MS = 300
const BASE_UNIT = 300
const SCALE_MULT = 1.2
const DUPLICATION_COUNT = 1
const APP_READY_RATIO = 0.62
const MIN_VISIBLE_MS = 1100
const MAX_WAIT_MS = 8000
const SETTLED_RATIO = 0.8
const WEIGHT_FONTS = 20
const WEIGHT_LOADED = 30
const WEIGHT_CONTENT = 40
const CREEP_CAP = 90

const SCALE_OVERRIDES: Record<string, number> = {
    'fruit-06': 0.95,
    'fruit-09': 0.88,
}

const baseFruits = Object.keys(LOADER_FRUITS)
    .sort()
    .map((key) => {
        const html = LOADER_FRUITS[key] || ''
        const vbMatch = html.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/)
        const vbW = vbMatch ? Number.parseFloat(vbMatch[1]!) : BASE_UNIT
        const vbH = vbMatch ? Number.parseFloat(vbMatch[2]!) : BASE_UNIT
        return {
            html,
            ratio: `${vbW} / ${vbH}`,
            scale: (vbW / BASE_UNIT) * SCALE_MULT * (SCALE_OVERRIDES[key] ?? 1),
        }
    })

const fruits = Array.from({ length: DUPLICATION_COUNT }, (_, copyIndex) =>
    baseFruits.map((fruit) => ({
        ...fruit,
        html: scopeSvgIds(fruit.html, `loader-${copyIndex}`),
        scale: fruit.scale * 0.8 * (0.9 + ((copyIndex * 7) % 5) * 0.05),
    }))
).flat()

const stageRef = ref<HTMLElement | null>(null)
const markRef = ref<HTMLElement | null>(null)
const isClosing = ref(false)
const isHidden = ref(false)
const isProgressDone = ref(false)
const route = useRoute()
const heroLabelsReady = useHeroLabelsReady()
const needsHeroLabels = route.path === '/'
let fontsReady = false
let pageLoaded = false
let mountedAt = 0
const introCovered = useSiteIntroCovered()
const introClosing = useSiteIntroClosing()
const introReady = useSiteIntroReady()

let physicsStage: { destroy: () => void } | null = null
let rafId = 0
let completeTimer = 0
let coveredTimer = 0
let readyTimer = 0
let fallbackTimer = 0
let startTimer = 0
let physicsIdleId: number | null = null
let physicsIdleTimeout = false
let isUnmounted = false
let hasClosed = false
let hasSettled = false

function cleanup() {
    cancelAnimationFrame(rafId)
    window.clearTimeout(completeTimer)
    window.clearTimeout(coveredTimer)
    window.clearTimeout(readyTimer)
    window.clearTimeout(fallbackTimer)
    window.clearTimeout(startTimer)
    if (physicsIdleId !== null) {
        if (physicsIdleTimeout) window.clearTimeout(physicsIdleId)
        else window.cancelIdleCallback(physicsIdleId)
        physicsIdleId = null
    }
    physicsStage?.destroy()
    physicsStage = null
}

async function initializePhysics() {
    try {
        const { createLoaderFruitPhysicsStage } = await import('~/utils/loaderFruitPhysics')
        if (isUnmounted || hasClosed || !stageRef.value) return
        physicsStage = createLoaderFruitPhysicsStage(stageRef.value, {
            gravity: props.gravity,
            settledRatio: SETTLED_RATIO,
            onSettled,
        })
        if (!physicsStage) onSettled()
    } catch (error) {
        console.error('Failed to initialize fruit loader physics', error)
        onSettled()
    }
}

function triggerClose() {
    if (hasClosed) return
    hasClosed = true
    isClosing.value = true
    introClosing.value = true
    introCovered.value = false

    coveredTimer = window.setTimeout(() => {
        introCovered.value = true
    }, Math.round(props.closeDelayMs * 0.46))

    readyTimer = window.setTimeout(() => {
        introReady.value = true
    }, Math.round(props.closeDelayMs * APP_READY_RATIO))

    completeTimer = window.setTimeout(() => {
        cleanup()
        emit('complete')
        isHidden.value = true
        document.documentElement.classList.remove('is-loading')
    }, props.closeDelayMs)
}

function maybeClose() {
    if (isProgressDone.value && !hasClosed) {
        triggerClose()
    }
}

function onSettled() {
    hasSettled = true
    maybeClose()
}

function getTargetPercent(elapsed: number) {
    const contentReady = !needsHeroLabels || heroLabelsReady.value
    if (fontsReady && pageLoaded && contentReady) return 100
    const done =
        (fontsReady ? WEIGHT_FONTS : 0) +
        (pageLoaded ? WEIGHT_LOADED : 0) +
        (contentReady ? WEIGHT_CONTENT : 0)
    const creep = Math.min(CREEP_CAP - done, (elapsed / 1000) * 12)
    return Math.min(CREEP_CAP, done + Math.max(0, creep))
}

function startProgress() {
    let lastFrame = 0
    let percent = 0
    let lastShown = -1
    const step = (now: number) => {
        const dt = lastFrame ? Math.min(100, now - lastFrame) : 16
        lastFrame = now
        const elapsed = now - mountedAt
        const target = getTargetPercent(elapsed)
        const speed = target >= 100 ? 0.03 * dt : 0.0045 * dt
        percent = Math.min(target, percent + Math.max(speed, (target - percent) * 0.0035 * dt))
        const shown = Math.round(percent)
        if (shown !== lastShown) {
            lastShown = shown
            if (markRef.value) markRef.value.textContent = `${shown}% `
        }
        if (shown >= 100 && elapsed >= MIN_VISIBLE_MS) {
            isProgressDone.value = true
            maybeClose()
            return
        }
        rafId = requestAnimationFrame(step)
    }
    rafId = requestAnimationFrame(step)
}

function watchRealLoading() {
    if (document.fonts?.ready) {
        void document.fonts.ready.then(() => { fontsReady = true })
    } else {
        fontsReady = true
    }
    if (document.readyState === 'complete') {
        pageLoaded = true
    } else {
        window.addEventListener('load', () => { pageLoaded = true }, { once: true })
    }
}

onMounted(() => {
    document.documentElement.classList.add('is-loading')
    mountedAt = performance.now()
    watchRealLoading()
    introClosing.value = false
    introCovered.value = false
    introReady.value = false
    isProgressDone.value = false
    hasSettled = false

    if (stageRef.value && 'requestIdleCallback' in window) {
        physicsIdleId = window.requestIdleCallback(() => {
            physicsIdleId = null
            void initializePhysics()
        }, { timeout: 500 })
    } else if (stageRef.value) {
        physicsIdleTimeout = true
        physicsIdleId = window.setTimeout(() => {
            physicsIdleId = null
            void initializePhysics()
        }, 100)
    } else {
        onSettled()
    }

    startTimer = window.setTimeout(startProgress, PROGRESS_START_DELAY_MS)
    fallbackTimer = window.setTimeout(triggerClose, MAX_WAIT_MS)
})

onUnmounted(() => {
    isUnmounted = true
    cleanup()
    document.documentElement.classList.remove('is-loading')
})
</script>

<template>
    <div
        v-if="!isHidden"
        class="fruit-loader"
        :class="{ 'is-closing': isClosing }"
        aria-hidden="true"
    >
        <div class="fruit-loader__content">
            <div ref="markRef" class="fruit-loader__mark">0% </div>
            <div ref="stageRef" class="fruit-loader__stage" data-fruit-loader-ready="false">
                <div
                    v-for="(fruit, index) in fruits"
                    :key="index"
                    class="fruit-loader__fruit"
                    data-fruit=""
                    :style="{
                        width: `calc(var(--fruit-base) * ${fruit.scale})`,
                        aspectRatio: fruit.ratio,
                    }"
                    v-html="fruit.html"
                ></div>
            </div>
        </div>
        <div class="fruit-loader__sweep">
            <div class="fruit-loader__sweep-panel"></div>
            <div class="fruit-loader__sweep-line"></div>
        </div>
    </div>
</template>

<style scoped>
.fruit-loader {
    inset: 0;
    overflow: hidden;
    position: fixed;
    z-index: 10000;
    --fruit-base: clamp(220px, calc(28.96px + 18vw), 440px);
}

@media (max-width: 1024px) {
    .fruit-loader {
        --fruit-base: clamp(253px, 34vw, 507px);
    }
}

@media (max-width: 480px) {
    .fruit-loader {
        --fruit-base: clamp(180px, 24vw, 300px);
    }
}

.fruit-loader__content {
    background: var(--color-white);
    inset: 0;
    position: absolute;
    z-index: 1;
}

.fruit-loader__mark {
    animation: fruit-loader-mark-in 0.22s ease-out 0.3s forwards;
    color: var(--color-orange);
    display: grid;
    font-family: var(--font-serif);
    font-size: var(--text-display);
    inset: 0;
    opacity: 0;
    place-items: center;
    pointer-events: none;
    position: absolute;
    -webkit-user-select: none;
    -moz-user-select: none;
    user-select: none;
    white-space: nowrap;
}

@keyframes fruit-loader-mark-in {
    to {
        opacity: 1;
    }
}

@media (prefers-reduced-motion: reduce) {
    .fruit-loader__mark {
        animation-duration: 1ms;
    }
}

@media (max-width: 1024px) {
    .fruit-loader__mark {
        font-size: calc(var(--text-display) * 1.8);
    }
}

.fruit-loader__stage {
    inset: 0;
    opacity: 0;
    position: absolute;
    transition: opacity 0.4s ease 0.3s, visibility 0s linear 0.3s;
    visibility: hidden;
    z-index: 1;
}

.fruit-loader__stage[data-fruit-loader-ready="true"] {
    opacity: 1;
    visibility: visible;
}

.fruit-loader__fruit {
    left: 0;
    position: absolute;
    top: 0;
    will-change: transform;
}

.fruit-loader__fruit :deep(svg) {
    display: block;
    height: 100%;
    width: 100%;
}

.fruit-loader.is-closing .fruit-loader__content {
    animation: fruit-loader-content-hide var(--page-transition-duration) linear both;
}

.fruit-loader__sweep {
    inset: 0;
    pointer-events: none;
    position: absolute;
    z-index: 2;
}

.fruit-loader__sweep-panel {
    background: var(--color-orange);
    height: 100dvh;
    inset: auto 0 -100%;
    position: absolute;
    transform: translateZ(0);
    transform-origin: center;
    width: 100vw;
    will-change: transform;
}

.fruit-loader__sweep-line {
    background: color-mix(in srgb, var(--color-white) 65%, transparent);
    bottom: 0;
    height: 1px;
    left: 0;
    opacity: 0;
    position: absolute;
    right: 0;
    transform: translateX(-100vw);
    width: 100vw;
    will-change: transform, opacity;
}

.fruit-loader.is-closing .fruit-loader__sweep-panel {
    animation: fruit-loader-panel-sweep var(--page-transition-duration) both;
}

.fruit-loader.is-closing .fruit-loader__sweep-line {
    animation: fruit-loader-line-sweep 1.25s both;
}

@keyframes fruit-loader-panel-sweep {
    0% {
        animation-timing-function: var(--ease-don-expo);
        transform: translate3d(0, 100%, 0);
    }
    50% {
        animation-timing-function: var(--ease-don-expo);
        transform: translate3d(0, -100%, 0);
    }
    to {
        transform: translate3d(0, -205%, 0);
    }
}

@keyframes fruit-loader-line-sweep {
    0% {
        animation-timing-function: var(--ease-don-power);
        opacity: 0;
        transform: translateX(-100vw);
    }
    12% {
        animation-timing-function: var(--ease-don-power);
        opacity: 1;
    }
    50% {
        animation-timing-function: linear;
        opacity: 1;
        transform: translateX(0);
    }
    to {
        opacity: 0;
        transform: translateX(0);
    }
}

@keyframes fruit-loader-content-hide {
    0% {
        opacity: 1;
    }
    49% {
        opacity: 1;
    }
    50% {
        opacity: 0;
    }
    to {
        opacity: 0;
    }
}
</style>