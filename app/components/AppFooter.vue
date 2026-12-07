<script setup lang="ts">
const route = useRoute()
</script>

<template>
    <footer class="site-footer" data-header-light>
        <div class="container site-footer__inner">
            <div class="grid-12 site-footer__logo-row">
                <div class="site-footer__logo">
                    <img
                        src="/images/logotipo.svg"
                        alt="BESTPICKLE FARM"
                        width="1128"
                        height="372"
                        loading="lazy"
                        decoding="async"
                    />
                </div>
            </div>

            <div class="grid-12 site-footer__grid">
                <div class="site-footer__brand">
                    <img
                        class="site-footer__mark"
                        src="/images/simbolo.svg"
                        alt="BESTPICKLE emblem"
                        width="99"
                        height="104"
                        loading="lazy"
                        decoding="async"
                    />
                    <div class="site-footer__copyright">
                        <p class="site-footer__copyright-strong">©2026 | BESTPICKLE FARM</p>
                        <p>VAT IT00000000000</p>
                    </div>
                </div>

                <nav class="site-footer__nav" aria-label="Footer">
                    <ul class="site-footer__links">
                        <li><NuxtLink to="/" class="site-footer__link">Home</NuxtLink></li>
                        <li><NuxtLink to="/buttery" :class="['site-footer__link', { 'is-active': route.path.startsWith('/buttery') }]">Buttery</NuxtLink></li>
                        <li><NuxtLink to="/creation" :class="['site-footer__link', { 'is-active': route.path === '/creation' }]">Creation</NuxtLink></li>
                        <li><NuxtLink to="/expertise" :class="['site-footer__link', { 'is-active': route.path === '/expertise' }]">Expertise</NuxtLink></li>
                        <li><NuxtLink to="/about" :class="['site-footer__link', { 'is-active': route.path === '/about' }]">About us</NuxtLink></li>
                    </ul>
                    <ul class="site-footer__links site-footer__links--secondary">
                        <li><NuxtLink to="/contacts" :class="['site-footer__link', { 'is-active': route.path.startsWith('/contacts') }]">Contacts us</NuxtLink></li>
                    </ul>
                </nav>

                <div class="site-footer__sedi">
                    <div class="site-footer__block">
                        <p class="site-footer__label">Operational address</p>
                        <div class="site-footer__text">
                            <p>Contrada Bellanova, sn </p>
                            <p>96014 - Florida</p>
                        </div>
                    </div>
                    <div class="site-footer__block">
                        <p class="site-footer__label">Registered address</p>
                        <div class="site-footer__text">
                            <p>Contrada Bellanova, sn</p>
                            <p>96014 - Florida</p>
                        </div>
                    </div>
                </div>

                <div class="site-footer__contact">
                    <div class="site-footer__block">
                        <p class="site-footer__label">Follow us</p>
                        <ul class="site-footer__social">
                            <li><a href="javascript:void(0)" target="_blank" rel="noopener" class="site-footer__link">@instagram</a></li>
                            <li><a href="javascript:void(0)" target="_blank" rel="noopener" class="site-footer__link">@facebook</a></li>
                        </ul>
                    </div>
                    <div class="site-footer__mail">
                        <div class="site-footer__message">
                            <p>Have a question or want to learn more about our harvests? Send us a note—we’d love to share more about BESTPICKLE FARM.</p>
                        </div>
                        <a href="javascript:void(0)" class="site-footer__email">info@dumy.it</a>
                    </div>
                </div>
            </div>

            <div class="site-footer__bottom">
                <div class="site-legal">
                    <NuxtLink to="/privacy" class="site-legal__link">Privacy &amp; Cookies</NuxtLink>
                </div>
                <a href="https://www.cypherox.com/" target="_blank" rel="noopener" class="site-footer__credit">Designed by Cypherox</a>
            </div>
        </div>
    </footer>
</template>
