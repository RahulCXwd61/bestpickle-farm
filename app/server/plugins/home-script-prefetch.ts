export default defineNitroPlugin((nitroApp) => {
    nitroApp.hooks.hook('render:html', (html, { event }) => {
        if (event.path.split('?')[0] !== '/') return

        html.head = html.head.map((chunk) =>
            chunk.replace(/<link\b(?=[^>]*\brel=["']prefetch["'])(?=[^>]*\bas=["']script["'])[^>]*>/gi, '')
        )
    })
})
