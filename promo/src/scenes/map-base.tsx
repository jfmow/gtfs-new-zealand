import { motion } from "motion/react"
import { font } from "../app-ui"
import map from "../map-data.json"

/**
 * The central Auckland base map from map-data.json (OpenStreetMap data, made by
 * scripts/build_map.py), drawn in the Map tab's own 394 × 854 pixels. A `View`
 * zooms it for other screens: the base-map point `from` lands on `to`.
 */
export { map }
export type View = { scale: number; from: readonly [number, number]; to: readonly [number, number] }
export const FULL: View = { scale: 1, from: [0, 0], to: [0, 0] }

export const project = (v: View, [x, y]: readonly [number, number]): [number, number] => [
    (x - v.from[0]) * v.scale + v.to[0],
    (y - v.from[1]) * v.scale + v.to[1],
]

/** A base-map path, moved into a view's pixels (for offset-path, which can't be transformed). */
export const projectPath = (d: string, v: View) =>
    d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => project(v, [Number(x), Number(y)]).map((n) => n.toFixed(1)).join(" "))

/** Land, parks, roads, water and suburb names, as SVG to sit inside an <svg>. */
export type Base = typeof map.base
export function BaseMap({ view = FULL, fade, labels = true, base = map.base, weight = 1 }: { view?: View; fade?: number; labels?: boolean; base?: Base; /** Road widths, for views zoomed in close. */ weight?: number }) {
    const show = (delay: number) =>
        fade === undefined ? {} : { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.6, delay: fade + delay } }
    const [tx, ty] = project(view, [0, 0])
    return (
        <g transform={`translate(${tx} ${ty}) scale(${view.scale})`}>
            <motion.path d={base.park} fill="#cfe8c4" {...show(-0.3)} />
            <motion.path d={base.minor} stroke="#ffffff" strokeWidth={1.3 * weight} fill="none" strokeLinecap="round" {...show(-0.25)} />
            <motion.g {...show(-0.2)}>
                <path d={base.major} stroke="#ddd6ca" strokeWidth={5 * weight} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <path d={base.major} stroke="#ffffff" strokeWidth={3.4 * weight} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <path d={base.motorway} stroke="#e8b54d" strokeWidth={6 * weight} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <path d={base.motorway} stroke="#fcd97f" strokeWidth={4.2 * weight} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </motion.g>
            <path d={base.water} fill="#a9d3f2" />
            {labels && base.labels.map((s, i) => (
                <motion.text
                    key={s.name}
                    x={s.x}
                    y={s.y}
                    textAnchor="middle"
                    fill="#7d838a"
                    stroke="#f2efe9"
                    strokeWidth={3}
                    paintOrder="stroke"
                    style={{ ...font.semibold, fontSize: 9.5 / Math.sqrt(view.scale), letterSpacing: "0.1em" }}
                    {...show(0.3 + i * 0.06)}
                >
                    {s.name}
                </motion.text>
            ))}
        </g>
    )
}

/** OpenStreetMap's credit, which every map showing its data carries. */
export function MapCredit({ x, y }: { x: number; y: number }) {
    return (
        <text x={x} y={y} fill="#8a8f96" style={{ ...font.medium, fontSize: 8 }}>
            © OpenStreetMap
        </text>
    )
}
