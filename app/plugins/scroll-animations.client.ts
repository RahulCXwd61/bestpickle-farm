import { watch } from 'vue'

export default defineNuxtPlugin((nuxtApp) => {
    if (typeof window === 'undefined') return

    const isPageTransitionActive = usePageTransitionActive()
    const isPageContentHidden = usePageTransitionContentHidden()
    const observerOptions: IntersectionObserverInit = {
        threshold: 0.15,
        rootMargin: '0px 0px -60px 0px',
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                const el = entry.target as HTMLElement
                const delay = parseInt(el.dataset.animateDelay || '0', 10)

                if (delay > 0) {
                    setTimeout(() => {
                        el.classList.add('is-animated')
                    }, delay)
                } else {
                    el.classList.add('is-animated')
                }

                observer.unobserve(el)
            }
        })
    }, observerOptions)

    function observeElements() {
        if (isPageTransitionActive.value || isPageContentHidden.value) return

        document.querySelectorAll('[data-animate]:not(.is-animated)').forEach((el) => {
            observer.observe(el)
        })
    }

    const router = useRouter()
    nuxtApp.hook('app:mounted', () => {
        requestAnimationFrame(observeElements)
    })

    router.afterEach(() => {
        requestAnimationFrame(() => requestAnimationFrame(observeElements))
    })

    watch([isPageTransitionActive, isPageContentHidden], ([active, hidden]) => {
        if (!active && !hidden) requestAnimationFrame(observeElements)
    })
})
