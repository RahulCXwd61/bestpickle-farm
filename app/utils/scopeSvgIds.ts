export function scopeSvgIds(svgHtml: string, prefix: string): string {
    const idMatches = Array.from(svgHtml.matchAll(/\sid="([^"]+)"/g))
    if (!idMatches.length) return svgHtml

    let result = svgHtml
    for (const match of idMatches) {
        const oldId = match[1]
        if (!oldId) continue
        const newId = `${prefix}-${oldId}`
        const escaped = oldId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        result = result
            .replace(new RegExp(`id="${escaped}"`, 'g'), `id="${newId}"`)
            .replace(new RegExp(`url\\(#${escaped}\\)`, 'g'), `url(#${newId})`)
            .replace(new RegExp(`((?:xlink:)?href="#)${escaped}(")`, 'g'), `$1${newId}$2`)
    }
    return result
}
