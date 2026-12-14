<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { getFruitMotifMarkup, type FruitMotifKey } from '~/utils/fruitMotifs'
import type { FruitPhysicsInstance } from '~/utils/fruitPhysics'
import { uniqueSvgMarkup } from '~/utils/uniqueSvgMarkup'
import { useCursorLabel } from '~/composables/useCursorLabel'

type IdleCallbackWindow = Window & {
    requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number
    cancelIdleCallback?: (handle: number) => void
}

useHead({
    title: 'Contact | BESTPICKLE FARM',
})

const FRUIT_BASE = 300
const FRUIT_FIT = 0.85

interface ContactFruit {
    id: string
    motif: FruitMotifKey
    width: number
    height: number
    modifier?: number
}

const contactFruits: ContactFruit[] = [
    { id: 'orange', motif: 'orange', width: 295, height: 354 },
    { id: 'strawberry', motif: 'strawberry', width: 204, height: 286 },
    { id: 'pistachio', motif: 'pistachio', width: 193, height: 266 },
    { id: 'pear', motif: 'pear', width: 292, height: 466 },
    { id: 'tomato', motif: 'tomato', width: 331, height: 317 },
    { id: 'onion', motif: 'onion', width: 281, height: 313 },
    { id: 'eggplant', motif: 'eggplant', width: 495, height: 692, modifier: 0.88 },
    { id: 'mulberry', motif: 'mulberry', width: 193, height: 291 },
    { id: 'almond', motif: 'almond', width: 178, height: 283 },
    { id: 'orange-2', motif: 'orange', width: 279, height: 327, modifier: 0.95 },
    { id: 'strawberry-2', motif: 'strawberry', width: 204, height: 286 },
    { id: 'pear-2', motif: 'pear', width: 292, height: 466, modifier: 0.9 },
    { id: 'tomato-2', motif: 'tomato', width: 279, height: 277 },
    { id: 'pistachio-2', motif: 'pistachio', width: 193, height: 266, modifier: 0.95 },
    { id: 'onion-2', motif: 'onion', width: 281, height: 313, modifier: 0.82 },
]

function fruitScale(fruit: ContactFruit) {
    return (fruit.width / FRUIT_BASE) * FRUIT_FIT * (fruit.modifier ?? 1)
}

function fruitMarkup(fruit: ContactFruit) {
    return uniqueSvgMarkup(getFruitMotifMarkup(fruit.motif), `contatti-${fruit.id}`)
}

const { show: showCursorLabel, hide: hideCursorLabel } = useCursorLabel()
const stageRef = ref<HTMLElement | null>(null)
let physics: FruitPhysicsInstance | null = null
let idleCallbackHandle: number | null = null
let fallbackTimeout: number | null = null
let sizeRetryFrame: number | null = null
let stopVisibleWatch: (() => void) | null = null

// The fruits fall when the page is actually on screen: not while the intro loader or the page
// transition curtain still covers it (they would land before anyone sees them).
const isAppReady = useIsAppReady()
const isPageContentHidden = usePageTransitionContentHidden()

function canHover() {
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches
}

function onStageOver(event: MouseEvent) {
    if (!canHover()) return
    const target = event.target as Element | null
    if (target?.closest('[data-fruit]')) showCursorLabel('Click')
    else hideCursorLabel()
}

function onStageLeave() {
    hideCursorLabel()
}

onMounted(() => {
    const stage = stageRef.value
    if (!stage) return

    const startPhysics = async (attempt = 0) => {
        // Never measure an unstyled / not yet laid out stage: wait a few frames for its size.
        const firstFruit = stage.querySelector<HTMLElement>('[data-fruit]')
        if ((stage.clientWidth < 10 || stage.clientHeight < 10 || !firstFruit?.offsetWidth) && attempt < 120) {
            sizeRetryFrame = window.requestAnimationFrame(() => {
                sizeRetryFrame = null
                void startPhysics(attempt + 1)
            })
            return
        }
        try {
            const { createFruitPhysics } = await import('~/utils/fruitPhysics')
            if (stageRef.value !== stage) return
            physics = createFruitPhysics(stage, {
                gravity: 3.35,
                hullSampleStep: 48,
                interactive: false,
                clickBlastRadius: 420,
            })
        } catch (error) {
            console.error('Failed to initialize contact fruit physics', error)
        }
    }

    const scheduleStart = () => {
        const idleWindow = window as IdleCallbackWindow
        if (idleWindow.requestIdleCallback) {
            idleCallbackHandle = idleWindow.requestIdleCallback(() => {
                void startPhysics()
            }, { timeout: 600 })
        } else {
            fallbackTimeout = window.setTimeout(() => {
                void startPhysics()
            }, 100)
        }
    }

    const isPageVisible = () => isAppReady.value && !isPageContentHidden.value
    if (isPageVisible()) {
        scheduleStart()
    } else {
        stopVisibleWatch = watch(isPageVisible, (visible) => {
            if (!visible) return
            stopVisibleWatch?.()
            stopVisibleWatch = null
            scheduleStart()
        })
    }
})

onBeforeUnmount(() => {
    const idleWindow = window as IdleCallbackWindow
    if (idleCallbackHandle !== null) idleWindow.cancelIdleCallback?.(idleCallbackHandle)
    if (fallbackTimeout !== null) window.clearTimeout(fallbackTimeout)
    if (sizeRetryFrame !== null) window.cancelAnimationFrame(sizeRetryFrame)
    stopVisibleWatch?.()
    stopVisibleWatch = null
    sizeRetryFrame = null
    idleCallbackHandle = null
    fallbackTimeout = null
    physics?.destroy()
    physics = null
    hideCursorLabel()
})
</script>

<template>
    <main class="contact-page">
        <section class="contact" aria-labelledby="contact-title">
            <div
                ref="stageRef"
                class="contact__stage"
                data-fruit-loader-ready="false"
                aria-hidden="true"
                @mouseover="onStageOver"
                @mouseleave="onStageLeave"
            >
                <div
                    v-for="fruit in contactFruits"
                    :key="fruit.id"
                    class="contact__fruit"
                    data-fruit
                    :style="{
                        width: `calc(var(--fruit-base) * ${fruitScale(fruit)})`,
                        aspectRatio: `${fruit.width} / ${fruit.height}`,
                    }"
                    v-html="fruitMarkup(fruit)"
                ></div>
            </div>

            <NuxtLink to="/privacy" class="banner-button">Privacy & Cookies</NuxtLink>
            <div class="contact__content">
                <h1 id="contact-title" class="contact__title" data-animate="fade-up">Contact</h1>
                <h2 class="contact__subtitle" data-animate="fade-up" data-animate-delay="100">BestPickle begins in the soil and comes alive through connection.</h2>

                <div class="contact__blocks">
                    <div class="contact__block" data-animate="fade-up">
                        <p class="contact__label">Operational address</p>
                        <div class="contact__address">
                            <p>Contrada Bellanova, sn</p>
                            <p>96014 - Florida</p>
                        </div>
                    </div>

                    <div class="contact__block" data-animate="fade-up" data-animate-delay="100">
                        <p class="contact__label">Registered address</p>
                        <div class="contact__address">
                            <p>Contrada Bellanova, sn</p>
                            <p>96014 - Florida</p>
                        </div>
                    </div>

                    <div class="contact__block" data-animate="fade-up" data-animate-delay="200">
                        <p class="contact__label">Follow us</p>
                        <a
                            class="contact__link"
                            href="https://www.instagram.com/"
                            target="_blank"
                            rel="noopener noreferrer"
                        >@instagram</a>
                        <a
                            class="contact__link"
                            href="https://www.facebook.com/"
                            target="_blank"
                            rel="noopener noreferrer"
                        >@facebook</a>
                    </div>
                </div>

                <div class="contact__mail" data-animate="fade-up" data-animate-delay="150">
                    <p>Have a question or want to learn more about our harvests? Send us a note—we’d love to share more about BESTPICKLE FARM.</p>
                    <a href="#">info@dumy.it</a>
                </div>
            </div>
        </section>
    </main>
</template>
