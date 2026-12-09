<script setup lang="ts">
useHead({
    title: 'BESTPICKLE Farm | Handcrafted Italian Pantry Specialties',
    link: [
        {
            rel: 'preload',
            href: '/images/oranges.avif',
            as: 'image',
            type: 'image/avif',
        },
        {
            rel: 'preload',
            href: '/images/baroque.avif',
            as: 'image',
            type: 'image/avif',
            fetchpriority: 'high',
        },
        {
            rel: 'preload',
            href: '/images/pesto-red.avif',
            as: 'image',
            type: 'image/avif',
        },
        {
            rel: 'preload',
            href: '/images/emerald.avif',
            as: 'image',
            type: 'image/avif',
            media: '(min-width: 1025px)',
        },
        {
            rel: 'preload',
            href: '/images/strawberries.avif',
            as: 'image',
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
