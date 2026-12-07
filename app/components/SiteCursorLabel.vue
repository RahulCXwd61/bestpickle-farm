<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { useCursorLabel } from '~/composables/useCursorLabel'

const { state, hide } = useCursorLabel()
const route = useRoute()
const rootRef = ref<HTMLElement | null>(null)
const isVisible = ref(false)

let targetX = 0
let targetY = 0
let currentX = 0
let currentY = 0
let rafId = 0
let hideTimer: ReturnType<typeof setTimeout> | null = null
let initialized = false
let isReducedMotion = false

const LERP_FACTOR = 0.14
const JUMP_DISTANCE = 80
const HIDE_DELAY = 90

function updatePosition() {
    if (!rootRef.value) return
    rootRef.value.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`
}

function animate() {
    const factor = isReducedMotion ? 1 : LERP_FACTOR
    currentX += (targetX - currentX) * factor
    currentY += (targetY - currentY) * factor
    updatePosition()
    rafId = requestAnimationFrame(animate)
}

function startLoop() {
    if (!rafId) {
        rafId = requestAnimationFrame(animate)
    }
}

function stopLoop() {
    if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
    }
}

function onPointerMove(e: PointerEvent) {
    targetX = e.clientX
    targetY = e.clientY

    if (route.path === '/' && state.value.active
        && (!(e.target instanceof Element) || !e.target.closest('.banner-product'))) {
        hide()
    }

    if (!initialized) {
        initialized = true
        currentX = targetX
        currentY = targetY
        updatePosition()
    }
}

function onShow() {
    if (hideTimer) {
        clearTimeout(hideTimer)
        hideTimer = null
    }

    if (!isVisible.value) {
        const dist = Math.hypot(targetX - currentX, targetY - currentY)
        if (dist > JUMP_DISTANCE) {
            currentX = targetX
            currentY = targetY
            updatePosition()
        }
    }

    isVisible.value = true
    startLoop()
}

function onHide() {
    if (!hideTimer) {
        hideTimer = setTimeout(() => {
            hideTimer = null
            isVisible.value = false
            stopLoop()
        }, HIDE_DELAY)
    }
}

watch(
    () => state.value.active,
    (active) => {
        if (active) {
            onShow()
        } else {
            onHide()
        }
    }
)

watch(
    () => route.path,
    (path) => {
        if (path === '/' || path === '/contacts') return
        hide()
        if (hideTimer) {
            clearTimeout(hideTimer)
            hideTimer = null
        }
        isVisible.value = false
        stopLoop()
    },
    { flush: 'sync' }
)

onMounted(() => {
    if (typeof window === 'undefined') return
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    if (!isFinePointer) return

    isReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.addEventListener('pointermove', onPointerMove, { passive: true })
})

onUnmounted(() => {
    if (typeof window === 'undefined') return
    window.removeEventListener('pointermove', onPointerMove)
    if (hideTimer) {
        clearTimeout(hideTimer)
        hideTimer = null
    }
    stopLoop()
})
</script>

<template>
    <div ref="rootRef" class="cursor-label" aria-hidden="true">
        <div class="cursor-label__pill" :class="{ 'is-visible': isVisible }">
            <span class="cursor-label__diamond"></span>
            <span class="cursor-label__text">{{ state.text }}</span>
        </div>
    </div>
</template>

<style scoped>
.cursor-label {
    left: 0;
    pointer-events: none;
    position: fixed;
    top: 0;
    will-change: transform;
    z-index: 950;
}

.cursor-label__pill {
    align-items: center;
    background: #ffffff;
    border-radius: 500px;
    box-shadow: 0 4px 18px rgba(0, 0, 0, 0.08);
    color: var(--color-orange, #e94e1b);
    display: inline-flex;
    font-family: var(--font-sans);
    font-size: 13px;
    font-weight: 600;
    gap: 10px;
    opacity: 0;
    padding: 8px 14px;
    text-transform: uppercase;
    transform: translate(18px, -50%) scale(0.4);
    transform-origin: left center;
    transition: transform 0.45s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    white-space: nowrap;
}

.cursor-label__pill.is-visible {
    opacity: 1;
    transform: translate(18px, -50%) scale(1);
}

.cursor-label__diamond {
    background: var(--color-orange, #e94e1b);
    border-radius: 1px;
    flex: 0 0 auto;
    height: 7px;
    width: 7px;
    transform: rotate(45deg);
}

.cursor-label__text {
    display: inline-block;
    letter-spacing: 0.04em;
    line-height: 1;
}

@media (max-width: 1024px) {
    .cursor-label {
        display: none !important;
    }
}
</style>
