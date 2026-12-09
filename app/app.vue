<script setup lang="ts">
import { computed } from 'vue'

const route = useRoute()
const introCovered = useSiteIntroCovered()
const introClosing = useSiteIntroClosing()
const introReady = useSiteIntroReady()
const isAppReady = useIsAppReady()
const isPageContentHidden = usePageTransitionContentHidden()
const isHeaderReady = computed(() => introClosing.value || introCovered.value || introReady.value || isAppReady.value)

useHead(() => {
    const normalizedPath = route.path.replace(/^\/+|\/+$/g, '')
    const isProductionHomePage = !import.meta.dev && normalizedPath === ''
    const isProductionContactPage = !import.meta.dev && normalizedPath === 'contacts'
    const routeStylesheet = isProductionHomePage
        ? '/home.css'
        : isProductionContactPage
            ? '/contacts.css'
            : '/css/main.css'

    return {
        link: [
            ...(isProductionHomePage || isProductionContactPage
                ? [{
                    key: isProductionHomePage ? 'home-stylesheet-preload' : 'contacts-stylesheet-preload',
                    rel: 'preload' as const,
                    href: routeStylesheet,
                    as: 'style' as const,
                    fetchpriority: 'high' as const,
                    tagPriority: 1,
                }]
                : []),
            {
                key: 'route-stylesheet',
                rel: 'stylesheet',
                href: routeStylesheet,
            },
        ],
    }
})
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
