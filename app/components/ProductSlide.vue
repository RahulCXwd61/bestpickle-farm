<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { FruitPhysicsInstance } from '~/utils/fruitPhysics'
import { uniqueSvgMarkup } from '~/utils/uniqueSvgMarkup'
import { useCursorLabel } from '~/composables/useCursorLabel'

const FRUIT_COUNT = 9
const DECOR_WIDTH = '35.64%'

const props = defineProps<{
    item: {
        id: string
        title: string
        bg: string
        href: string
        img: string
        svgMarkup: string
    }
    dragging?: boolean
}>()

const emit = defineEmits<{
    click: [event: MouseEvent]
}>()

const { show: showCursorLabel, hide: hideCursorLabel } = useCursorLabel()

const stageRef = ref<HTMLElement | null>(null)
const isActive = ref(false)
const showFruits = ref(false)
const svgMarkup = ref('')

let physics: FruitPhysicsInstance | null = null

const fruitIndexes = Array.from({ length: FRUIT_COUNT }, (_, index) => index)

function getSeed(value: string) {
    let seed = 2166136261
    for (let index = 0; index < value.length; index += 1) {
        seed = Math.imul(seed ^ value.charCodeAt(index), 16777619)
    }
    return seed >>> 0
}

const fruitItems = computed(() =>
    (showFruits.value ? fruitIndexes : []).map((index) => ({
        index,
        html: uniqueSvgMarkup(svgMarkup.value, `${props.item.id}-${index}`),
    })),
)

let hoverRequest = 0
let physicsModulePromise: Promise<typeof import('~/utils/fruitPhysics')> | null = null

function loadFruitPhysics() {
    if (!physicsModulePromise) {
        physicsModulePromise = import('~/utils/fruitPhysics')
    }
    return physicsModulePromise
}

function resetFruitTransforms() {
    stageRef.value?.querySelectorAll<HTMLElement>('[data-fruit]').forEach((el) => {
        el.style.transform = ''
    })
}

function destroyPhysics() {
    physics?.destroy()
    physics = null
    showFruits.value = false
    resetFruitTransforms()
}

function canHoverInteract() {
    return typeof window !== 'undefined'
        && window.matchMedia('(hover: hover) and (pointer: fine)').matches
}

async function onMouseEnter() {
    if (props.dragging || !canHoverInteract()) return
    const request = ++hoverRequest

    physics?.destroy()
    physics = null
    if (stageRef.value) {
        stageRef.value.dataset.fruitLoaderReady = 'false'
    }
    resetFruitTransforms()

    isActive.value = true
    showFruits.value = true
    showCursorLabel('Discover product')

    if (!svgMarkup.value) return
    const [physicsMod] = await Promise.all([loadFruitPhysics(), nextTick()])
    if (request !== hoverRequest || !isActive.value || props.dragging || !stageRef.value) return

    try {
        physics = physicsMod.createFruitPhysics(stageRef.value, {
            gravity: 3.5,
            interactive: false,
            seed: getSeed(props.item.id),
            uniformShape: true,
        })
    } catch (error) {
        console.error('Failed to initialize product fruit interaction', error)
        if (request === hoverRequest) {
            showFruits.value = false
            resetFruitTransforms()
        }
    }
}

function onMouseLeave() {
    hoverRequest += 1
    isActive.value = false
    hideCursorLabel()

    const current = physics
    if (!current) {
        showFruits.value = false
        return
    }

    current.drop(() => {
        if (physics !== current) return
        current.destroy()
        physics = null
        showFruits.value = false
        resetFruitTransforms()
    })
}

watch(
    () => props.dragging,
    (dragging) => {
        if (!dragging) return
        isActive.value = false
        destroyPhysics()
        hideCursorLabel()
    },
)

watch(
    () => props.item.svgMarkup,
    (markup) => {
        svgMarkup.value = markup || ''
    },
    { immediate: true },
)

const jarFigureRef = ref<HTMLElement | null>(null)
const jarFlight = useJarFlight()

function onSlideClick(e: MouseEvent) {
    emit('click', e)
    if (e.defaultPrevented) return
    if (jarFigureRef.value) {
        const flight = captureJarFlight(jarFigureRef.value)
        if (flight) {
            jarFlight.value = flight
            jarFigureRef.value.style.visibility = 'hidden'
        }
    }
}

let idleLoadId: number | null = null
let idleLoadIsTimeout = false

onMounted(() => {
    if (canHoverInteract()) {
        if ('requestIdleCallback' in window) {
            idleLoadId = window.requestIdleCallback(() => {
                idleLoadId = null
                void loadFruitPhysics()
            }, { timeout: 1200 })
        } else {
            idleLoadIsTimeout = true
            idleLoadId = window.setTimeout(() => {
                idleLoadId = null
                void loadFruitPhysics()
            }, 300)
        }
    }
})

onBeforeUnmount(() => {
    if (idleLoadId !== null) {
        if (idleLoadIsTimeout) window.clearTimeout(idleLoadId)
        else window.cancelIdleCallback(idleLoadId)
        idleLoadId = null
    }
    destroyPhysics()
})
</script>

<template>
    <NuxtLink
        :to="item.href"
        class="product-slide"
        :class="{ 'is-active': isActive }"
        :style="{ '--slide-bg': item.bg }"
        :aria-label="item.title"
        @mouseenter="onMouseEnter"
        @mouseleave="onMouseLeave"
        @click="onSlideClick"
    >
        <div
            ref="stageRef"
            class="product-slide__stage"
            data-fruit-loader-ready="false"
            aria-hidden="true"
        >
            <div
                v-for="fruit in fruitItems"
                :key="fruit.index"
                class="product-slide__decor"
                data-fruit
                :style="{ width: DECOR_WIDTH }"
                v-html="fruit.html"
            />
        </div>
        <figure ref="jarFigureRef" class="product-slide__jar">
            <img
                :src="item.img"
                :alt="item.title"
                loading="lazy"
                draggable="false"
            />
        </figure>
    </NuxtLink>
</template>

<style scoped>
.product-slide {
    will-change: transform;
}

.product-slide__stage[data-fruit-loader-ready="false"] {
    opacity: 0;
    visibility: hidden;
}
</style>
