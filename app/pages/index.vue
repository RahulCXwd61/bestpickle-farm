<script setup lang="ts">
useHead({
    title: 'BESTPICKLE Farm | Handcrafted Italian Pantry Specialties',
    link: [
        {
            rel: 'preload',
            href: '/images/mennullata-320.webp',
            imagesrcset: '/images/mennullata-320.webp 320w, /images/mennullata-480.webp 480w, /images/mennullata.webp 995w',
            imagesizes: '20vw',
            as: 'image',
            type: 'image/webp',
            fetchpriority: 'high',
        },
        {
            rel: 'preload',
            href: '/images/oranges.avif',
            as: 'fetch',
            crossorigin: 'anonymous',
            type: 'image/avif',
        },
        {
            rel: 'preload',
            href: '/images/baroque.avif',
            as: 'fetch',
            crossorigin: 'anonymous',
            type: 'image/avif',
            fetchpriority: 'high',
        },
        {
            rel: 'preload',
            href: '/images/pesto-red.avif',
            as: 'fetch',
            crossorigin: 'anonymous',
            type: 'image/avif',
        },
        {
            rel: 'preload',
            href: '/images/emerald.avif',
            as: 'fetch',
            crossorigin: 'anonymous',
            type: 'image/avif',
            media: '(min-width: 1025px)',
        },
        {
            rel: 'preload',
            href: '/images/strawberries.avif',
            as: 'fetch',
            crossorigin: 'anonymous',
            type: 'image/avif',
            media: '(min-width: 1025px)',
        },
    ],
})
</script>

<template>
    <main>
        <LazyHeroSection />

    </main>
</template>
