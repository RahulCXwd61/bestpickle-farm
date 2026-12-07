<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

useHead({
    title: 'Privacy & Cookie Policy | BESTPICKLE FARM',
    meta: [
        {
            name: 'description',
            content: 'Information about the personal data and cookies used by BESTPICKLE FARM.',
        },
    ],
})

const showCookiePreferences = ref(false)
const analyticsCookiesAllowed = ref(false)
let lenis: Lenis | null = null

onMounted(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        lenis = new Lenis({ autoRaf: true })
    }

    const preference = document.cookie
        .split('; ')
        .find(cookie => cookie.startsWith('cc_cookie='))
        ?.split('=')[1]

    analyticsCookiesAllowed.value = preference === 'analytics'
})

onBeforeUnmount(() => {
    lenis?.destroy()
    lenis = null
})

function saveCookiePreferences() {
    const choice = analyticsCookiesAllowed.value ? 'analytics' : 'necessary'
    document.cookie = `cc_cookie=${choice}; Max-Age=15552000; Path=/; SameSite=Lax`
    showCookiePreferences.value = false
}
</script>

<template>
    <main class="privacy-page">
        <article class="privacy-page__article" aria-labelledby="privacy-title">
            <h1 id="privacy-title" class="privacy-page__title" data-animate="fade-up">Privacy &amp; Cookie Policy</h1>
            <p class="privacy-page__updated" data-animate="fade-in" data-animate-delay="100">Last updated: November 26, 2026</p>

            <section class="privacy-page__section" data-animate>
                <h2>1. Data controller</h2>
                <p>
                    BESTPICKLE Farm, Contrada Perciata s.n.c. — 96014 Floridia (SR), Italy.
                </p>
                <p>
                    For any questions or requests regarding your personal data, please contact us at:
                    <a href="mailto:info@dumy.it">info@dumy.it</a>.
                </p>
                <p>
                    A Data Protection Officer (DPO) has not been appointed, as it is not required under applicable law.
                </p>
            </section>

            <section class="privacy-page__section" data-animate>
                <h2>2. What data we process</h2>
                <p>
                    <strong>Browsing data.</strong> For technical and security purposes, our web servers automatically record standard details such as IP address, browser type, and request timestamps. This information is used solely to deliver the website reliably and safeguard it against misuse, and is never used to identify individual visitors.
                </p>
                <p>
                    <strong>Cookies.</strong> Small text files saved in your browser, detailed in Section 3 below.
                </p>
                <p>
                    <strong>Email correspondence.</strong> This website does not use newsletter subscriptions or automated marketing lists. If you contact us directly via our contact channels or email address above, we process only the information you voluntarily include in your message in order to respond to your inquiry.
                </p>
            </section>

            <section class="privacy-page__section" data-animate>
                <h2>3. Legal basis</h2>
                <p>
                    We rely on legitimate interest (Article 6(1)(f) GDPR) to use strictly necessary cookies and technical server data required to operate and protect the website. Analytics cookies are processed strictly on the basis of your consent (Article 6(1)(a) GDPR). You may withdraw or update your consent at any time without affecting the lawfulness of processing carried out prior to withdrawal.
                </p>
            </section>

            <section class="privacy-page__section" data-animate>
                <h2>4. Third parties</h2>
                <p>
                    When you browse this website, the following service providers may process technical data, including your IP address, on our behalf:
                </p>
                <ul>
                    <li><strong>Cloudflare, Inc.</strong> for hosting, CDN and website security.</li>
                    <li><strong>Prismic SAS</strong> for content and image delivery.</li>
                    <li><strong>Adobe Inc.</strong> for web fonts.</li>
                    <li><strong>Google Ireland Ltd.</strong> for Google Analytics 4, with consent.</li>
                </ul>
                <p>
                    Our domain registrar and email hosting provider processes correspondence you send to us directly, and is not involved in routine website browsing.
                </p>
                <p>
                    Whenever a service provider processes data outside the European Economic Area, transfers are governed by appropriate safeguards under Chapter V of the GDPR, including the European Commission’s Standard Contractual Clauses where applicable.
                </p>
            </section>

            <section class="privacy-page__section" data-animate>
                <h2>5. Retention</h2>
                <p>
                    Cookies remain active for the durations listed in the table in Section 3. Technical server logs are kept only as long as necessary for security monitoring and diagnostics. Email correspondence is retained strictly for the period required to address and follow up on your inquiry.
                </p>
            </section>

            <section class="privacy-page__section" data-animate>
                <h2>6. Your rights</h2>
                <p>
                   You have the right to request access to, correction of, erasure of, or restriction of processing of your personal data, as well as the right to data portability and to object to processing, by writing to
                    <a href="#">info@dumy.it</a>.
                </p>
                <p>
                    You may also lodge a complaint with the
                    <a href="#" target="_blank" rel="noopener noreferrer">
                        Data Protection Authority
                    </a>.
                </p>
            </section>
        </article>
    </main>
</template>
