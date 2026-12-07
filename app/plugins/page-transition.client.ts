import { watch } from 'vue'

export default defineNuxtPlugin((nuxtApp) => {
    const router = useRouter()
    const isActive = usePageTransitionActive()
    const isCovered = usePageTransitionCovered()
    const isLifting = usePageTransitionLifting()
    const isEntered = usePageTransitionEntered()
    const startedAt = usePageTransitionStartedAt()
    const isJarFade = usePageJarFade()
    const isPageContentHidden = usePageTransitionContentHidden()
    const jarFlight = useJarFlight()
    const isAppReady = useIsAppReady()
    const shouldDelayHomeSlider = useState<boolean>('home-slider-return-delay', () => false)
    const { hide: hideCursor } = useCursorLabel()

    let isMounted = false
    let coverTimer: number | null = null
    let liftTimer: number | null = null
    let failsafeTimer: number | null = null
    let coverDone = false
    let liftStarted = false
    let resolveCover: (() => void) | null = null

    const readDurationMs = (cssVar: string, fallbackMs: number) => {
        const raw = getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim()
        const num = Number.parseFloat(raw)
        if (!Number.isFinite(num)) return fallbackMs
        return raw.endsWith('ms') ? num : num * 1000
    }

    const clearTimers = () => {
        for (const t of [coverTimer, liftTimer, failsafeTimer]) {
            if (t) window.clearTimeout(t)
        }
        coverTimer = liftTimer = failsafeTimer = null
    }

    const resetTransition = () => {
        clearTimers()
        coverDone = false
        liftStarted = false
        isActive.value = false
        isCovered.value = false
        isLifting.value = false
        isEntered.value = false
        isJarFade.value = false
        isPageContentHidden.value = false
        resolveCover = null
        startedAt.value = 0
        document.body.classList.remove('is-transitioning')
        document.body.classList.remove('is-jar-fade')
    }

    const maybeLift = () => {
        if (!coverDone || !isEntered.value || liftStarted) return
        liftStarted = true
        isPageContentHidden.value = false
        isLifting.value = true
        const liftDuration = isJarFade.value
            ? readDurationMs('--page-jar-fade-duration', 350)
            : readDurationMs('--page-lift-duration', 975)
        liftTimer = window.setTimeout(resetTransition, liftDuration + 120)
    }

    const finishCover = () => {
        if (coverDone) return
        coverDone = true
        isCovered.value = true
        window.scrollTo(0, 0)
        resolveCover?.()
        resolveCover = null
        maybeLift()
    }

    const startTransition = () => {
        clearTimers()
        hideCursor()
        coverDone = false
        liftStarted = false
        startedAt.value = performance.now()
        isActive.value = true
        isCovered.value = false
        isLifting.value = false
        isEntered.value = false
        isJarFade.value = !!jarFlight.value
        isPageContentHidden.value = false
        document.body.classList.add('is-transitioning')
        document.body.classList.toggle('is-jar-fade', isJarFade.value)

        const coverFinished = new Promise<void>((resolve) => {
            resolveCover = resolve
        })
        coverTimer = window.setTimeout(finishCover, readDurationMs('--page-cover-duration', 900) + 180)

        failsafeTimer = window.setTimeout(() => {
            finishCover()
            isEntered.value = true
            maybeLift()
        }, 6000)

        return coverFinished
    }

    const onCoverFinished = () => {
        if (!isActive.value || liftStarted) return
        finishCover()
    }

    const onLiftFinished = () => {
        if (!isActive.value || !liftStarted) return
        resetTransition()
    }

    watch(isEntered, (entered) => {
        if (entered) maybeLift()
    })

    nuxtApp.hook('app:mounted', () => {
        window.addEventListener('bestpickle:page-cover-finished', onCoverFinished)
        window.addEventListener('bestpickle:page-lift-finished', onLiftFinished)
        isMounted = true
        resetTransition()
    })

    router.beforeEach(async (to, from) => {
        if (!isMounted || !isAppReady.value) return true
        if (
            to.fullPath === from.fullPath ||
            (to.path === from.path && JSON.stringify(to.query) === JSON.stringify(from.query))
        ) {
            return true
        }
        shouldDelayHomeSlider.value = to.path === '/' && from.path !== '/'
        const coverFinished = startTransition()
        await coverFinished
        isPageContentHidden.value = true
        return true
    })

    router.onError(() => {
        shouldDelayHomeSlider.value = false
        resetTransition()
    })

    router.afterEach((_to, _from, failure) => {
        if (!isMounted) return
        if (failure) {
            resetTransition()
            return
        }
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                if (isActive.value) isEntered.value = true
            })
        })
    })

})
