<script setup lang="ts">
import { computed } from 'vue'

const route = useRoute()
const introCovered = useSiteIntroCovered()
const introClosing = useSiteIntroClosing()
const introReady = useSiteIntroReady()
const isAppReady = useIsAppReady()
const isPageContentHidden = usePageTransitionContentHidden()
const isHeaderReady = computed(() => introClosing.value || introCovered.value || introReady.value || isAppReady.value)

useHead(() => ({
    link: [{
        key: 'route-stylesheet',
        rel: 'stylesheet',
        href: !import.meta.dev && route.path.replace(/^\/+|\/+$/g, '') === ''
            ? '/css/home.css'
            : '/css/main.css',
    }],
}))
</script>

<template>
    <div>
        <div
            class="site-page-content"
            :class="{ 'is-loader-only': isPageContentHidden }"
            :inert="isPageContentHidden"
        >
            <div class="site-app-header" :class="{ 'is-ready': isHeaderReady }">
                <AppHeader />
            </div>
            <NuxtPage />
            <LazyAppFooter v-if="route.path !== '/' && !route.path.startsWith('/contacts')" />
            <SiteCursorLabel />
        </div>
        <SiteTransition />
    </div>
</template>
