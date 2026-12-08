<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import type { ProductJarInstance } from '~/utils/productJar'
import type { JarFlightRect, JarFlightState } from '~/composables/usePageTransition'

const FLIGHT_DURATION_MS = 2000 
const MAX_DT_MS = 32
const LAND_REMOVE_DELAY_MS = 180
const LIFT_LAND_RATIO = 0.5
const FAILSAFE_TIMEOUT_MS = 6000
const SPIN_TURNS_SEC = 2

function createCubicBezier(x1: number, y1: number, x2: number, y2: number) {
    const cx = 3 * x1
    const bx = 3 * (x2 - x1) - cx
    const ax = 1 - cx - bx
    const cy = 3 * y1
    const by = 3 * (y2 - y1) - cy
    const ay = 1 - cy - by

    const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t
    const sampleY = (t: number) => ((ay * t + by) * t + cy) * t
    const sampleDerivX = (t: number) => (3 * ax * t + 2 * bx) * t + cx

    const solveT = (x: number) => {
        let t = x
        for (let i = 0; i < 5; i += 1) {
            const err = sampleX(t) - x
            const d = sampleDerivX(t)
            if (Math.abs(err) < 1e-6 || d === 0) return t
            t -= err / d
        }
        return t
    }

    return (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : sampleY(solveT(x)))
}

const easeFlight = createCubicBezier(0.22, 1, 0.36, 1)
const easeQuintInOut = (t: number) => (t < 0.5 ? 16 * t * t * t * t * t : 1 - (-2 * t + 2) ** 5 / 2)

const jarFlight = useJarFlight()
const isLifting = usePageTransitionLifting()
const isJarFade = usePageJarFade()
const cloneRef = ref<HTMLElement | null>(null)
const isLabelReady = ref(false)

let jarInstance: ProductJarInstance | null = null
let rafId = 0
let elapsedMs = 0
let lastNow = 0
let liftStartedAt = 0
let instantLand = false
let failsafeTimer: number | null = null
let landTimer: number | null = null
let runGeneration = 0

function readDurationMs(cssVar: string, fallbackMs: number): number {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim()
    const num = Number.parseFloat(raw)
    if (!Number.isFinite(num)) return fallbackMs
    return raw.endsWith('ms') ? num : num * 1000
}

function clearTimers() {
    if (failsafeTimer) window.clearTimeout(failsafeTimer)
    if (landTimer) window.clearTimeout(landTimer)
    failsafeTimer = landTimer = null
}

function stopRaf() {
    if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
    }
}

function resetFlight() {
    stopRaf()
    clearTimers()
    runGeneration += 1
    jarInstance?.destroy()
    jarInstance = null
    isLabelReady.value = false
    liftStartedAt = 0
    instantLand = false
    jarFlight.value = null
}

async function startJarWebGL(el: HTMLElement, labelUrl: string, gen: number) {
    if (gen !== runGeneration) return
    try {
        const { createProductJar } = await import('~/utils/productJar')
        if (gen !== runGeneration) return
        jarInstance = createProductJar(el, {
            labelUrl,
            onReady: () => {
                if (gen === runGeneration) {
                    isLabelReady.value = true
                }
            },
        })
    } catch (error) {
        console.error('Failed to initialize transition jar renderer', error)
    }
}

const cloneStyle = computed(() => {
    const f = jarFlight.value
    if (!f) return undefined
    return {
        left: `${f.from.cx - f.to.width / 2}px`,
        top: `${f.from.cy - f.to.height / 2}px`,
        width: `${f.to.width}px`,
        height: `${f.to.height}px`,
    }
})

const getStartPose = (f: JarFlightState): JarFlightRect => ({
    cx: f.from.cx,
    cy: f.from.cy,
    width: f.from.width,
    height: f.from.height,
    scale: (f.from.height * f.from.scale) / f.to.height,
    rotation: f.from.rotation,
})

const getEndPose = (f: JarFlightState): JarFlightRect => ({ ...f.to })

const canLandNow = (now: number) =>
    instantLand || (liftStartedAt > 0 && now - liftStartedAt >= readDurationMs('--page-lift-duration', 975) * LIFT_LAND_RATIO)

function applyTransform(el: HTMLElement, origin: JarFlightRect, current: JarFlightRect) {
    el.style.transform = `translate3d(${current.cx - origin.cx}px, ${current.cy - origin.cy}px, 0px) rotate(${current.rotation}deg) scale(${current.scale})`
}

function step(now: number) {
    const f = jarFlight.value
    const el = cloneRef.value
    if (!f || !el) return

    elapsedMs += Math.min(MAX_DT_MS, now - lastNow)
    lastNow = now

    const startPose = getStartPose(f)
    const endPose = getEndPose(f)
    const t = Math.min(1, elapsedMs / FLIGHT_DURATION_MS)
    const eased = easeFlight(t)

    applyTransform(el, startPose, {
        cx: startPose.cx + (endPose.cx - startPose.cx) * eased,
        cy: startPose.cy + (endPose.cy - startPose.cy) * eased,
        width: endPose.width,
        height: endPose.height,
        scale: startPose.scale + (endPose.scale - startPose.scale) * eased,
        rotation: startPose.rotation + (endPose.rotation - startPose.rotation) * eased,
    })

    if (jarInstance) {
        const spinProgress =
            f.spinElapsed > 0 ? (f.spinElapsed + elapsedMs / 1000) / SPIN_TURNS_SEC : elapsedMs / FLIGHT_DURATION_MS
        jarInstance.setSpin(easeQuintInOut(Math.min(1, spinProgress)))
    }

    if (t >= 1 && f.heroReady && canLandNow(now)) {
        jarFlight.value = { ...f, landed: true }
        landTimer = window.setTimeout(resetFlight, LAND_REMOVE_DELAY_MS)
        return
    }

    rafId = requestAnimationFrame(step)
}

watch(isLifting, (lifting) => {
    if (lifting && jarFlight.value && !liftStartedAt) {
        liftStartedAt = performance.now()
    }
})

watch(isJarFade, (fade) => {
    if (fade && jarFlight.value) {
        instantLand = true
    }
})

watch(
    () => jarFlight.value?.from,
    () => {
        stopRaf()
        clearTimers()
        runGeneration += 1
        jarInstance?.destroy()
        jarInstance = null
        isLabelReady.value = false
        liftStartedAt = 0
        instantLand = isJarFade.value

        const f = jarFlight.value
        const el = cloneRef.value
        if (!f || !el) return

        const startPose = getStartPose(f)
        applyTransform(el, startPose, startPose)

        if (f.labelUrl) {
            startJarWebGL(el, f.labelUrl, runGeneration)
        }

        failsafeTimer = window.setTimeout(resetFlight, FAILSAFE_TIMEOUT_MS)
        requestAnimationFrame((now) => {
            elapsedMs = 0
            lastNow = now
            rafId = requestAnimationFrame(step)
        })
    },
    { immediate: true, flush: 'post' }
)

onUnmounted(() => {
    stopRaf()
    clearTimers()
    runGeneration += 1
    jarInstance?.destroy()
    jarInstance = null
})
</script>

<template>
    <div
        v-if="jarFlight"
        ref="cloneRef"
        class="jar-flight"
        :class="{ 'is-landed': jarFlight.landed }"
        :style="cloneStyle"
        aria-hidden="true"
    >
        <img class="jar-flight__base" :src="jarFlight.baseSrc" alt="" />
        <img
            v-if="jarFlight.labelSrc && !isLabelReady"
            class="jar-flight__label"
            :src="jarFlight.labelSrc"
            alt=""
        />
        <canvas v-if="jarFlight.labelUrl" class="jar-flight__label" data-jar-canvas />
    </div>
</template>

<style scoped>
.jar-flight {
    pointer-events: none;
    position: fixed;
    transform-origin: 50% 50%;
    transition: opacity 0.18s linear;
    will-change: transform, opacity;
    z-index: 10000;
}

.jar-flight.is-landed {
    opacity: 0;
}

.jar-flight__base,
.jar-flight__label {
    height: 100%;
    inset: 0;
    position: absolute;
    -webkit-user-select: none;
    -moz-user-select: none;
    user-select: none;
    width: 100%;
}
</style>
