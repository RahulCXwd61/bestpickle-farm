const ID_ATTR = /\sid="([^"]+)"/g

function escapeRegExp(value: string) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Clone SVG markup with unique ids so multiple instances don't clash. */
export function uniqueSvgMarkup(markup: string, suffix: string) {
    const id = String(suffix)
    if (!markup || !id) return markup

    const ids = new Set<string>()
    for (const match of markup.matchAll(ID_ATTR)) {
        ids.add(match[1])
    }
    if (!ids.size) return markup

    let next = markup
    for (const original of ids) {
        const safe = escapeRegExp(original)
        const unique = `${original}-${id}`
        next = next
            .replace(new RegExp(`(\\sid=")${safe}(")`, 'g'), `$1${unique}$2`)
            .replace(new RegExp(`(url\\(#)${safe}(\\))`, 'g'), `$1${unique}$2`)
            .replace(new RegExp(`((?:xlink:)?href="#)${safe}(")`, 'g'), `$1${unique}$2`)
    }
    return next
}
