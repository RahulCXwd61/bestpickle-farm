import { useRoute, useState } from '#imports'
import { usePageTransitionActive } from '~/composables/usePageTransition'

export interface CursorLabelState {
    text: string
    active: boolean
}

export function useCursorLabel() {
    const route = useRoute()
    const isPageTransitionActive = usePageTransitionActive()
    const state = useState<CursorLabelState>('site-cursor-label', () => ({
        text: '',
        active: false,
    }))

    function show(text: string) {
        if (route.path !== '/' && route.path !== '/contacts') return
        if (isPageTransitionActive.value) return
        state.value = { text, active: true }
    }

    function hide() {
        if (state.value.active) {
            state.value = { ...state.value, active: false }
        }
    }

    return {
        state,
        show,
        hide,
    }
}
