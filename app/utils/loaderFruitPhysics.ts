export interface LoaderFruitPhysicsOptions {
    gravity?: number
    settledRatio?: number
    onSettled?: () => void
}

export interface LoaderFruitPhysicsInstance {
    destroy: () => void
}

interface FruitBody {
    el: HTMLElement
    x: number
    y: number
    vx: number
    vy: number
    angle: number
    angVel: number
    radius: number
    halfW: number
    halfH: number
    sleeping: boolean
}

const ENCLOSING_RADIUS_RATIO = 0.5

export function createLoaderFruitPhysicsStage(
    stageEl: HTMLElement,
    options: LoaderFruitPhysicsOptions = {},
): LoaderFruitPhysicsInstance | null {
    const items = Array.from(stageEl.querySelectorAll<HTMLElement>('[data-fruit]'))
    if (!items.length) return null

    let width = stageEl.clientWidth || window.innerWidth || 1024
    let height = stageEl.clientHeight || window.innerHeight || 768

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        for (let idx = 0; idx < items.length; idx++) {
            const el = items[idx]!
            const angle = (idx / items.length) * Math.PI * 2
            const radius = Math.min(width, height) * 0.42
            const x = width / 2 + Math.cos(angle) * radius
            const y = height / 2 + Math.sin(angle) * radius
            el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`
        }
        stageEl.dataset.fruitLoaderReady = 'true'
        options.onSettled?.()
        return { destroy: () => {} }
    }

    const sizes = items.map((el) => ({
        w: el.offsetWidth || 120,
        h: el.offsetHeight || 120,
    }))

    const AREA_BUDGET = 0.5
    let usedArea = 0
    const stageArea = width * height
    const kept: number[] = []
    for (let i = 0; i < items.length; i++) {
        const { w, h } = sizes[i]!
        const r = Math.max(w, h) * ENCLOSING_RADIUS_RATIO
        const area = Math.PI * r * r
        if (usedArea + area <= stageArea * AREA_BUDGET) {
            usedArea += area
            kept.push(i)
        } else {
            items[i]!.style.display = 'none'
        }
    }

    const bodies: FruitBody[] = new Array(kept.length)
    for (let k = 0; k < kept.length; k++) {
        const i = kept[k]!
        const el = items[i]!
        const { w, h } = sizes[i]!
        const halfW = w * 0.5
        const halfH = h * 0.5
        const radius = Math.max(w, h) * ENCLOSING_RADIUS_RATIO
        const x = Math.max(radius, w * 0.15 + Math.random() * Math.max(1, width - w * 1.3))
        const y = -(h + 100) - k * 85 - Math.random() * 90
        const angle = (Math.random() - 0.5) * 0.24

        el.style.transformOrigin = '50% 50%'
        bodies[k] = {
            el,
            x,
            y,
            vx: (Math.random() - 0.5) * 60,
            vy: 0,
            angle,
            angVel: (Math.random() - 0.5) * 1.2,
            radius,
            halfW,
            halfH,
            sleeping: false,
        }
    }

    const gravityAccel = (options.gravity ?? 3.35) * 980
    const settledRatio = Math.min(1, Math.max(0, options.settledRatio ?? 0.8))
    const requiredCount = Math.max(1, Math.ceil(bodies.length * settledRatio))

    let rafId = 0
    let lastTime = 0
    let hasSettled = false
    let settledFrames = 0
    let isRunning = false
    let destroyed = false

    const syncTransforms = () => {
        for (let i = 0; i < bodies.length; i++) {
            const b = bodies[i]!
            b.el.style.transform = `translate3d(${(b.x - b.halfW).toFixed(1)}px, ${(b.y - b.halfH).toFixed(1)}px, 0) rotate(${b.angle.toFixed(3)}rad)`
        }
    }

    const stepPhysics = (dt: number) => {
        const subSteps = 3
        const sdt = dt / subSteps
        const restitution = 0.14
        const friction = 0.86

        for (let s = 0; s < subSteps; s++) {
            for (let i = 0; i < bodies.length; i++) {
                const b = bodies[i]!
                if (b.sleeping) continue

                b.vy += gravityAccel * sdt
                b.vx *= 0.992
                b.vy *= 0.996
                b.angVel *= 0.96

                b.x += b.vx * sdt
                b.y += b.vy * sdt
                b.angle += b.angVel * sdt

                if (b.y + b.radius > height) {
                    b.y = height - b.radius
                    if (b.vy > 40) {
                        b.vy = -b.vy * restitution
                        b.vx *= friction
                        b.angVel += b.vx * 0.002
                    } else {
                        b.vy = 0
                        b.vx *= 0.8
                        b.angVel *= 0.75
                    }
                }
                if (b.x - b.radius < 0) {
                    b.x = b.radius
                    b.vx = Math.abs(b.vx) * 0.35
                } else if (b.x + b.radius > width) {
                    b.x = width - b.radius
                    b.vx = -Math.abs(b.vx) * 0.35
                }
            }

            for (let pass = 0; pass < 3; pass++)
            for (let i = 0; i < bodies.length; i++) {
                const a = bodies[i]!
                for (let j = i + 1; j < bodies.length; j++) {
                    const b = bodies[j]!
                    if (a.sleeping && b.sleeping) continue

                    const dx = b.x - a.x
                    const dy = b.y - a.y
                    const minDist = a.radius + b.radius
                    const distSq = dx * dx + dy * dy
                    if (distSq >= minDist * minDist) continue

                    const dist = Math.sqrt(distSq) || 0.01
                    const nx = dx / dist
                    const ny = dy / dist
                    const overlap = (minDist - dist) * 0.5

                    a.x -= nx * overlap
                    a.y -= ny * overlap
                    b.x += nx * overlap
                    b.y += ny * overlap

                    const rvx = b.vx - a.vx
                    const rvy = b.vy - a.vy
                    const velAlongNormal = rvx * nx + rvy * ny
                    if (velAlongNormal < 0) {
                        const jImpulse = -(1 + restitution) * velAlongNormal * 0.5
                        a.vx -= jImpulse * nx
                        a.vy -= jImpulse * ny
                        b.vx += jImpulse * nx
                        b.vy += jImpulse * ny
                        const tangent = -rvx * ny + rvy * nx
                        a.angVel -= tangent * 0.0008
                        b.angVel += tangent * 0.0008
                    }

                    a.sleeping = false
                    b.sleeping = false
                }
            }
        }
    }

    const loop = (now: number) => {
        if (destroyed || !isRunning) return
        const dt = lastTime ? Math.min(0.032, (now - lastTime) / 1000) : 1 / 60
        lastTime = now

        stepPhysics(dt)
        syncTransforms()

        let calmCount = 0
        let allAsleep = true
        for (let i = 0; i < bodies.length; i++) {
            const b = bodies[i]!
            const inBounds = b.y > 0
            const speedSq = b.vx * b.vx + b.vy * b.vy
            const isCalm = inBounds && speedSq < 900 && Math.abs(b.angVel) < 0.25
            if (isCalm) {
                calmCount++
                if (b.y + b.radius >= height - 2 && speedSq < 100) {
                    b.sleeping = true
                }
            } else {
                allAsleep = false
            }
        }

        if (!hasSettled && options.onSettled) {
            settledFrames = calmCount >= requiredCount ? settledFrames + 1 : 0
            if (settledFrames >= 8 || allAsleep) {
                hasSettled = true
                options.onSettled()
            }
        }

        if (allAsleep && (hasSettled || !options.onSettled)) {
            isRunning = false
            rafId = 0
            return
        }

        rafId = requestAnimationFrame(loop)
    }

    const start = () => {
        if (destroyed || isRunning) return
        isRunning = true
        lastTime = 0
        rafId = requestAnimationFrame(loop)
    }

    const onResize = () => {
        width = stageEl.clientWidth || window.innerWidth || 1024
        height = stageEl.clientHeight || window.innerHeight || 768
        for (let i = 0; i < bodies.length; i++) {
            bodies[i]!.sleeping = false
        }
        start()
    }

    syncTransforms()
    stageEl.dataset.fruitLoaderReady = 'true'
    rafId = requestAnimationFrame(start)
    window.addEventListener('resize', onResize)

    return {
        destroy: () => {
            destroyed = true
            isRunning = false
            if (rafId) cancelAnimationFrame(rafId)
            rafId = 0
            window.removeEventListener('resize', onResize)
            stageEl.dataset.fruitLoaderReady = 'false'
        },
    }
}
