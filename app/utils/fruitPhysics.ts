import Matter from 'matter-js'

const WALL_THICKNESS = 240

export interface FruitPhysicsOptions {
    gravity?: number
    seed?: number
    shellRadius?: number
    hullSampleStep?: number
    simpleBodies?: boolean
    uniformShape?: boolean
    interactive?: boolean
    settledRatio?: number
    clickBlastRadius?: number
    onSettled?: () => void
    onEnteredViewport?: () => void
    spawnX?: (ctx: { index: number; width: number; height: number }) => number | undefined
    spawnY?: (ctx: { index: number; width: number; height: number }) => number | undefined
    spawnAngle?: (ctx: { index: number; width: number; height: number }) => number | undefined
}

function createRng(seed: number) {
    let s = seed >>> 0
    return () => {
        s += 1831565813
        let n = Math.imul(s ^ (s >>> 15), 1 | s)
        n ^= n + Math.imul(n ^ (n >>> 7), 61 | n)
        return ((n ^ (n >>> 14)) >>> 0) / 4294967296
    }
}

export interface FruitPhysicsInstance {
    destroy: () => void
    drop: (onDone?: () => void) => void
}

const hullCache = new Map<string, { pts: { x: number; y: number }[]; vbW: number; vbH: number }>()

export function createFruitPhysicsStage(stageEl: HTMLElement, options: FruitPhysicsOptions = {}): FruitPhysicsInstance | null {
    const items = Array.from(stageEl.querySelectorAll<HTMLElement>('[data-fruit]'))
    if (!items.length) return null

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        items.forEach((el, idx) => {
            const angle = (idx / items.length) * Math.PI * 2
            const radius = Math.min(stageEl.clientWidth, stageEl.clientHeight) * 0.42
            const x = stageEl.clientWidth / 2 + Math.cos(angle) * radius
            const y = stageEl.clientHeight / 2 + Math.sin(angle) * radius
            el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`
        })
        stageEl.dataset.fruitLoaderReady = 'true'
        options.onSettled?.()
        return {
            destroy: () => {},
            drop: (onDone) => onDone?.(),
        }
    }

    const { Engine, Runner, Composite, Bodies, Body, Mouse, MouseConstraint, Events, Vertices, Sleeping } = Matter
    const rand = options.seed === undefined ? Math.random : createRng(options.seed)
    const requestedSampleStep = options.hullSampleStep
    const hullSampleStep = typeof requestedSampleStep === 'number' && Number.isFinite(requestedSampleStep)
        ? Math.max(16, requestedSampleStep)
        : 16

    const samplePath = (path: SVGPathElement, step: number) => {
        const len = path.getTotalLength()
        if (!len) return []
        const pts: { x: number; y: number }[] = []
        for (let d = 0; d < len; d += step) {
            const p = path.getPointAtLength(d)
            pts.push({ x: p.x, y: p.y })
        }
        return pts
    }

    const engine = Engine.create()
    engine.enableSleeping = true
    engine.gravity.y = options.gravity ?? 1

    let width = stageEl.clientWidth
    let height = stageEl.clientHeight

    const wallOpts = { isStatic: true, restitution: 0.2, friction: 0.6 }
    const floor = Bodies.rectangle(width / 2, height + WALL_THICKNESS / 2, width * 3, WALL_THICKNESS, wallOpts)
    const leftWall = Bodies.rectangle(-WALL_THICKNESS / 2, height / 2, WALL_THICKNESS, height * 3, wallOpts)
    const rightWall = Bodies.rectangle(width + WALL_THICKNESS / 2, height / 2, WALL_THICKNESS, height * 3, wallOpts)

    let shellBody: Matter.Body | null = null
    let shellCentreY = 0
    if (typeof options.shellRadius === 'number' && Number.isFinite(options.shellRadius) && options.shellRadius > 0) {
        const r = options.shellRadius
        const shellPts: { x: number; y: number }[] = []
        for (let i = 0; i <= 22; i += 1) {
            const a = (i / 22) * Math.PI
            shellPts.push({ x: Math.cos(a) * r, y: -Math.sin(a) * r })
        }
        shellPts.push({ x: 0, y: r * 1.7 })
        const hull = Vertices.hull(shellPts)
        shellCentreY = Vertices.centre(hull).y
        shellBody = Bodies.fromVertices(width / 2, height / 2 + shellCentreY, [hull], { isStatic: true }, true)
    }

    const bodyOpts = {
        restitution: 0.03,
        friction: 0.82,
        frictionAir: 0.03,
        sleepThreshold: 18,
    }

    const getHull = (el: HTMLElement, w: number, h: number) => {
        const svg = el.querySelector('svg')
        const vb = svg?.viewBox.baseVal
        const vbW = vb?.width || w
        const vbH = vb?.height || h
        const sx = vb?.width ? w / vb.width : 1
        const sy = vb?.height ? h / vb.height : 1
        const paths = Array.from(el.querySelectorAll('path'))
        const cacheKey = `${hullSampleStep}:${vbW}x${vbH}:${paths.map((p) => p.getAttribute('d') || '').join('|')}`
        let cached = hullCache.get(cacheKey)
        if (!cached) {
            const rawPts: { x: number; y: number }[] = []
            paths.forEach((p) => {
                samplePath(p, hullSampleStep).forEach((pt) => {
                    rawPts.push({ x: pt.x, y: pt.y })
                })
            })
            const rawHull = rawPts.length >= 3 ? Vertices.hull(rawPts) : []
            cached = { pts: rawHull.map((v) => ({ x: v.x, y: v.y })), vbW, vbH }
            hullCache.set(cacheKey, cached)
        }
        return cached.pts.map((pt) => ({ x: pt.x * sx, y: pt.y * sy }))
    }

    let sharedHull: Matter.Vector[] | null = null

    // Batch read unrotated layout dimensions once before any transform writes
    const itemSizes = items.map((el) => ({
        w: el.offsetWidth || 120,
        h: el.offsetHeight || 120,
    }))

    const entities = items.map((el, index) => {
        const { w, h } = itemSizes[index]!

        const x =
            options.spawnX?.({ index, width: w, height: h }) ??
            Math.max(WALL_THICKNESS / 4, w * 0.15 + rand() * Math.max(1, width - w * 1.3))
        const y =
            options.spawnY?.({ index, width: w, height: h }) ??
            -(h + 140) - index * 90 - rand() * 110
        const angle =
            options.spawnAngle?.({ index, width: w, height: h }) ??
            (rand() - 0.5) * 0.24

        if (options.simpleBodies) {
            const radius = Math.min(w, h) * 0.45
            const center = { x: w / 2, y: h / 2 }
            const body = Bodies.circle(x, y, radius, { ...bodyOpts, angle })
            el.style.transformOrigin = `${center.x}px ${center.y}px`
            return { el, body, offsetX: center.x, offsetY: center.y }
        }

        let hull: Matter.Vector[]
        if (options.uniformShape) {
            sharedHull = sharedHull ?? getHull(el, w, h)
            hull = sharedHull
        } else {
            hull = getHull(el, w, h)
        }

        const center = hull.length ? Vertices.centre(hull) : { x: w / 2, y: h / 2 }
        const body =
            hull.length >= 3
                ? Bodies.fromVertices(x, y, [hull.map((v) => ({ x: v.x, y: v.y }))], { ...bodyOpts, angle }, true)
                : Bodies.rectangle(x, y, w * 0.9, h * 0.9, { ...bodyOpts, angle })

        el.style.transformOrigin = `${center.x}px ${center.y}px`
        return { el, body, offsetX: center.x, offsetY: center.y }
    })

    Composite.add(engine.world, [floor, leftWall, rightWall, ...(shellBody ? [shellBody] : []), ...entities.map((e) => e.body)])

    let cleanupBlast: (() => void) | null = null
    if (options.clickBlastRadius) {
        const blastR = options.clickBlastRadius
        const blastForce = 24
        const blastLift = 0.6
        const onPointerDown = (ev: PointerEvent) => {
            const rect = stageEl.getBoundingClientRect()
            const px = ev.clientX - rect.left
            const py = ev.clientY - rect.top
            for (const ent of entities) {
                const dx = ent.body.position.x - px
                const dy = ent.body.position.y - py
                const dist = Math.hypot(dx, dy)
                if (dist > blastR) continue
                Sleeping.set(ent.body, false)
                const factor = 1 - dist / blastR
                const nx = dist ? dx / dist : (rand() - 0.5) * 2
                const ny = dist ? dy / dist : -1
                const speed = blastForce * (0.35 + 0.65 * factor)
                Body.setVelocity(ent.body, {
                    x: ent.body.velocity.x + nx * speed,
                    y: ent.body.velocity.y + ny * speed - blastForce * blastLift * factor,
                })
                Body.setAngularVelocity(ent.body, ent.body.angularVelocity + nx * factor * 0.18)
            }
        }
        stageEl.addEventListener('pointerdown', onPointerDown)
        cleanupBlast = () => stageEl.removeEventListener('pointerdown', onPointerDown)
    }

    if (options.interactive !== false) {
        const mouse = Mouse.create(stageEl)
        const mouseConstraint = MouseConstraint.create(engine, {
            mouse,
            constraint: { stiffness: 0.2, render: { visible: false } },
        })
        Composite.add(engine.world, mouseConstraint)
    }

    const syncTransforms = () => {
        for (const ent of entities) {
            const { x, y } = ent.body.position
            ent.el.style.transform = `translate3d(${(x - ent.offsetX).toFixed(2)}px, ${(y - ent.offsetY).toFixed(2)}px, 0) rotate(${ent.body.angle.toFixed(4)}rad)`
        }
    }

    let hasSettled = false
    let hasEntered = false
    let isDropping = false
    let dropCallback: (() => void) | null = null
    let dropTimer: number | null = null
    let settledFrames = 0
    const ratio = Math.min(1, Math.max(0, options.settledRatio ?? 1))
    const requiredCount = Math.max(1, Math.ceil(entities.length * ratio))
    const runner = Runner.create()
    let isRunning = false

    const startRunner = () => {
        if (!isRunning) {
            isRunning = true
            Runner.run(runner, engine)
        }
    }

    const stopRunner = () => {
        if (isRunning) {
            isRunning = false
            Runner.stop(runner)
        }
    }

    const finishDrop = () => {
        if (!dropCallback) return
        const cb = dropCallback
        dropCallback = null
        if (dropTimer !== null) {
            window.clearTimeout(dropTimer)
            dropTimer = null
        }
        cb()
    }

    const onAfterUpdate = () => {
        syncTransforms()

        if (isDropping) {
            if (entities.every((e) => e.body.position.y - e.offsetY > height + 120)) {
                finishDrop()
            }
            return
        }

        for (const ent of entities) {
            if (ent.body.isSleeping && ent.body.position.y - ent.offsetY < 0) {
                Sleeping.set(ent.body, false)
            }
        }

        if (!hasEntered && options.onEnteredViewport && entities.every((e) => e.body.position.y - e.offsetY >= 0)) {
            hasEntered = true
            options.onEnteredViewport?.()
        }

        const allSleeping = entities.every((e) => e.body.isSleeping)
        if (!hasSettled && options.onSettled) {
            const calmCount = entities.reduce(
                (acc, e) =>
                    e.body.isSleeping || (e.body.speed < 0.18 && Math.abs(e.body.angularSpeed) < 0.015)
                        ? acc + 1
                        : acc,
                0
            )
            settledFrames = calmCount >= requiredCount ? settledFrames + 1 : 0
            if (settledFrames >= 10 || allSleeping) {
                hasSettled = true
                options.onSettled?.()
            }
        }

        if (allSleeping && (hasSettled || !options.onSettled)) {
            stopRunner()
        }
    }

    Events.on(engine, 'afterUpdate', onAfterUpdate)
    syncTransforms()
    stageEl.dataset.fruitLoaderReady = 'true'
    const rafId = window.requestAnimationFrame(startRunner)

    const onResize = () => {
        width = stageEl.clientWidth
        height = stageEl.clientHeight
        Body.setPosition(floor, { x: width / 2, y: height + WALL_THICKNESS / 2 })
        Body.setPosition(leftWall, { x: -WALL_THICKNESS / 2, y: height / 2 })
        Body.setPosition(rightWall, { x: width + WALL_THICKNESS / 2, y: height / 2 })
        if (shellBody) {
            Body.setPosition(shellBody, { x: width / 2, y: height / 2 + shellCentreY })
        }
        for (const ent of entities) {
            Sleeping.set(ent.body, false)
        }
        startRunner()
    }

    window.addEventListener('resize', onResize)
    stageEl.addEventListener('pointerdown', startRunner)

    return {
        drop: (onDone?: () => void) => {
            if (isDropping) return
            isDropping = true
            dropCallback = onDone ?? null
            Composite.remove(engine.world, floor)
            if (shellBody) Composite.remove(engine.world, shellBody)
            for (const ent of entities) {
                Sleeping.set(ent.body, false)
            }
            startRunner()
            dropTimer = window.setTimeout(finishDrop, 1500)
        },
        destroy: () => {
            if (dropTimer !== null) {
                window.clearTimeout(dropTimer)
                dropTimer = null
            }
            dropCallback = null
            cleanupBlast?.()
            Events.off(engine, 'afterUpdate', onAfterUpdate)
            window.removeEventListener('resize', onResize)
            stageEl.removeEventListener('pointerdown', startRunner)
            window.cancelAnimationFrame(rafId)
            stopRunner()
            Composite.clear(engine.world, false)
            Engine.clear(engine)
            stageEl.dataset.fruitLoaderReady = 'false'
        },
    }
}

export const createFruitPhysics = createFruitPhysicsStage
