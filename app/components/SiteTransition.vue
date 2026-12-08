<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const isActive = usePageTransitionActive()
const isLifting = usePageTransitionLifting()
const isAppReady = useIsAppReady()
const isJarFade = usePageJarFade()
const startedAt = usePageTransitionStartedAt()

const showIntro = computed(() => !isAppReady.value && route.meta.hideIntro !== true)
const isCovering = computed(() => isActive.value && !isLifting.value && !showIntro.value)
const isLiftingActive = computed(() => isLifting.value && !showIntro.value)

const negativeDelay = ref('')

onMounted(() => {
    if (!startedAt.value || isLifting.value) return
    const elapsed = performance.now() - startedAt.value
    if (elapsed > 0) {
        negativeDelay.value = `-${Math.round(elapsed)}ms`
    }
})

function onAnimationEnd(event: AnimationEvent) {
    if (event.animationName.startsWith('page-panel-cover')) {
        window.dispatchEvent(new CustomEvent('bestpickle:page-cover-finished'))
    } else if (event.animationName.startsWith('page-panel-lift')) {
        window.dispatchEvent(new CustomEvent('bestpickle:page-lift-finished'))
    }
}

function onIntroComplete() {
    isAppReady.value = true
}
</script>

<template>
    <div class="site-app-overlay" aria-hidden="true">
        <SiteFruitLoaderIntro v-if="showIntro" @complete="onIntroComplete" />
        <div
            class="page-transition"
            :class="{
                'is-covering': isCovering,
                'is-lifting': isLiftingActive,
                'is-jar-fade': isJarFade,
            }"
        >
            <div
                class="page-transition__panel"
                :style="negativeDelay ? { animationDelay: negativeDelay } : undefined"
                @animationend="onAnimationEnd"
            ></div>
            <div
                class="page-transition__line"
                :style="negativeDelay ? { animationDelay: negativeDelay } : undefined"
            ></div>
        </div>
        <SiteJarFlight />
    </div>
</template>

<style scoped>
.page-transition,
.site-app-overlay {
    inset: 0;
    pointer-events: none;
    position: fixed;
    z-index: 9999;
}

.page-transition {
    overflow: hidden;
}

.page-transition__panel {
    background: var(--color-border);
    height: max(100vh, 100dvh);
    left: 0;
    position: absolute;
    right: 0;
    top: 100%;
    transform: translateZ(0);
    will-change: transform;
}

.page-transition.is-jar-fade .page-transition__panel {
    background: var(--color-white);
}

.page-transition.is-jar-fade .page-transition__line {
    display: none;
}

.page-transition__line {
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

.page-transition.is-covering .page-transition__panel {
    animation: page-panel-cover var(--page-cover-duration) var(--ease-premium) both;
}

.page-transition.is-lifting .page-transition__panel {
    animation: page-panel-lift var(--page-lift-duration) var(--ease-premium) both;
}

.page-transition.is-covering .page-transition__line {
    animation: page-line-sweep var(--page-cover-duration) var(--ease-don-power) both;
}

@keyframes page-panel-cover {
    0% {
        transform: translateZ(0);
    }
    to {
        transform: translate3d(0, -100%, 0);
    }
}

@keyframes page-panel-lift {
    0% {
        transform: translate3d(0, -100%, 0);
    }
    to {
        transform: translate3d(0, -205%, 0);
    }
}

@keyframes page-line-sweep {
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
</style>
