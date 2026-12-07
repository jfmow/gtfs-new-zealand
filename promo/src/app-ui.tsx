/**
 * The app's own look, rebuilt for the promo's phone screens. Tokens, sizes and
 * layouts are copied from the Expo app (mobile/src/theme/index.ts,
 * components/ui.tsx, departures.tsx, journey.tsx) in its light theme, so the
 * mockups match what people see on their phones.
 */
import type { CSSProperties, ReactNode } from "react"
import { Footprints, House, Map, Bell, Route, TrainFront, Bus, Ship, type LucideIcon } from "lucide-react"

/** `palettes.light` from mobile/src/theme/index.ts. */
export const C = {
    background: "#F6F9F6",
    card: "#FFFFFF",
    foreground: "#0D1A12",
    mutedForeground: "#5E6F64",
    muted: "#E6EEE8",
    border: "#D9E3DB",
    primary: "#173A2A",
    primaryForeground: "#F6F9F6",
    warning: "#D97706",
    danger: "#DC2626",
    success: "#16A34A",
    live: "#2563EB",
} as const

/** MODE_COLORS from mobile/src/components/map-types.ts. */
export const MODE = { train: "#0073bd", ferry: "#2a286b", bus: "#64748b" } as const

/** No colour in the feed: the app's `RouteBadge` falls back to this grey. */
const NO_COLOR = "#424242"

/** Auckland routes in the mockups, named and coloured as Auckland Transport's GTFS feed has them. */
export const ROUTES = {
    "E-W": "#97C93D",
    "O-W": "#00AEEF",
    "S-C": "#D52923",
    DEV: "#00B1BF",
    MTIA: "#00B1BF",
    INN: "#56AF31",
    OUT: "#F39200",
    CTY: "#E30613",
    TMK: "#007AB8",
    "25B": NO_COLOR,
    NX1: NO_COLOR,
    NX2: NO_COLOR,
    "814": NO_COLOR,
    "22N": NO_COLOR,
} as const
export type Mode = "train" | "bus" | "ferry"
export const MODE_ICON: Record<Mode, LucideIcon> = { train: TrainFront, bus: Bus, ferry: Ship }
export type RouteName = keyof typeof ROUTES

export const font = {
    regular: { fontFamily: "Geist", fontWeight: 400 },
    medium: { fontFamily: "Geist", fontWeight: 500 },
    semibold: { fontFamily: "Geist", fontWeight: 600 },
    bold: { fontFamily: "Geist", fontWeight: 700 },
    mono: { fontFamily: "Geist Mono", fontWeight: 500 },
} as const

/** The app's type scale (`type` in theme/index.ts). */
export const T = {
    pageTitle: { ...font.semibold, fontSize: 19 },
    cardTitle: { ...font.semibold, fontSize: 16 },
    body: { ...font.regular, fontSize: 15 },
    bodyMedium: { ...font.medium, fontSize: 15 },
    meta: { ...font.regular, fontSize: 13 },
    metaMedium: { ...font.medium, fontSize: 13 },
    minutes: { ...font.mono, fontSize: 16 },
    number: { ...font.bold, fontSize: 20, fontVariantNumeric: "tabular-nums" },
} satisfies Record<string, CSSProperties>

/** `textOn` from components/ui.tsx: readable text on a route colour. */
export function textOn(hex: string) {
    const h = hex.replace("#", "")
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.6 ? "#0D1A12" : "#FFFFFF"
}

const shadow = "0 1px 3px rgba(0,0,0,0.25)"

/** iOS `RouteBadge`: the route name, semibold, on its colour. */
export function RouteBadge({ name, size = 12 }: { name: RouteName; size?: number }) {
    const bg = ROUTES[name]
    return (
        <span
            style={{
                ...font.semibold,
                fontSize: size,
                color: textOn(bg),
                background: bg,
                padding: "2px 6px",
                borderRadius: 4,
                minWidth: size * 2,
                display: "inline-flex",
                justifyContent: "center",
                lineHeight: 1.25,
            }}
        >
            {name}
        </span>
    )
}

/** A round translucent button (back, gear, filter). */
export function GlassButton({ icon: Icon, size = 44, active }: { icon: LucideIcon; size?: number; active?: boolean }) {
    return (
        <div
            style={{
                width: size,
                height: size,
                borderRadius: size / 2,
                background: active ? C.primary : C.card + "EE",
                border: `0.5px solid ${C.border}`,
                display: "grid",
                placeItems: "center",
                flex: "none",
            }}
        >
            <Icon size={size * 0.45} color={active ? C.primaryForeground : C.foreground} strokeWidth={2.2} />
        </div>
    )
}

/** A pill of icon buttons (the board's bell / star / more). */
export function Capsule({ children }: { children: ReactNode }) {
    return (
        <div
            style={{
                display: "flex",
                alignItems: "center",
                height: 44,
                padding: "0 4px",
                borderRadius: 22,
                background: C.card + "EE",
                border: `0.5px solid ${C.border}`,
            }}
        >
            {children}
        </div>
    )
}

export function CapsuleIcon({ icon: Icon, color = C.foreground, fill = "none" }: { icon: LucideIcon; color?: string; fill?: string }) {
    return (
        <div style={{ width: 40, height: 44, display: "grid", placeItems: "center" }}>
            <Icon size={18} color={color} fill={fill} strokeWidth={2} />
        </div>
    )
}

export function Chip({ label, selected }: { label: string; selected?: boolean }) {
    return (
        <span
            style={{
                ...T.metaMedium,
                display: "inline-flex",
                alignItems: "center",
                height: 32,
                padding: "0 12px",
                borderRadius: 16,
                border: `1px solid ${selected ? C.primary : C.border}`,
                background: selected ? C.primary : C.background,
                color: selected ? C.primaryForeground : C.foreground,
                whiteSpace: "nowrap",
                flex: "none",
            }}
        >
            {label}
        </span>
    )
}

/** Planner result badges ("Direct", "1 transfer"). */
export function Badge({ text, variant = "secondary" }: { text: string; variant?: "default" | "secondary" }) {
    return (
        <span
            style={{
                ...T.metaMedium,
                fontSize: 12,
                padding: "3px 8px",
                borderRadius: 999,
                background: variant === "default" ? C.primary : C.muted,
                color: variant === "default" ? C.primaryForeground : C.foreground,
                whiteSpace: "nowrap",
            }}
        >
            {text}
        </span>
    )
}

/** `MarkerBody` "stop": a mode-coloured circle with its icon; stations are bigger. */
export function StopMarker({ major = true, mode = "train" }: { major?: boolean; mode?: Mode }) {
    const s = major ? 34 : 28
    const Icon = MODE_ICON[mode]
    return (
        <div
            style={{
                width: s,
                height: s,
                borderRadius: s / 2,
                background: MODE[mode],
                border: `${major ? 3 : 2.5}px solid #fff`,
                boxShadow: shadow,
                display: "grid",
                placeItems: "center",
            }}
        >
            <Icon size={major ? 17 : 14} color="#fff" strokeWidth={2.2} />
        </div>
    )
}

/** `MarkerBody` "vehicleTag": route-coloured pill with a heading arrow and the route name. */
export function VehicleTag({ name, mode }: { name: RouteName; mode: Mode }) {
    const bg = ROUTES[name]
    const fg = textOn(bg)
    const Icon = MODE_ICON[mode]
    return (
        <div
            style={{
                display: "flex",
                alignItems: "center",
                gap: 3,
                height: 26,
                padding: "0 7px",
                borderRadius: 13,
                background: bg,
                border: "2px solid #fff",
                boxShadow: shadow,
                whiteSpace: "nowrap",
            }}
        >
            <Icon size={12} color={fg} strokeWidth={2.4} />
            <span style={{ ...font.bold, fontSize: 12, color: fg }}>{name}</span>
        </div>
    )
}

export type Leg = { walk: number } | { route: RouteName; mins: number }

/** iOS `JourneyLegBar`: each piece as wide as its share of the time. */
export function LegBar({ legs, grow = 1 }: { legs: Leg[]; grow?: number }) {
    return (
        <div style={{ display: "flex", gap: 3, height: 26 }}>
            {legs.map((leg, i) => {
                const walk = "walk" in leg
                const bg = walk ? C.muted : ROUTES[leg.route]
                return (
                    <div
                        key={i}
                        style={{
                            flexGrow: walk ? leg.walk : leg.mins,
                            flexBasis: 0,
                            minWidth: walk ? 40 : 48,
                            borderRadius: 6,
                            background: bg,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 3,
                            transform: `scaleX(${grow})`,
                            transformOrigin: "left",
                        }}
                    >
                        {walk ? (
                            <>
                                <Footprints size={12} color={C.foreground} strokeWidth={2.2} />
                                <span style={{ ...T.metaMedium, fontSize: 12, color: C.foreground }}>{leg.walk}</span>
                            </>
                        ) : (
                            <span style={{ ...font.medium, fontSize: 12, color: textOn(bg) }}>{leg.route}</span>
                        )}
                    </div>
                )
            })}
        </div>
    )
}

const TABS: { label: string; icon: LucideIcon }[] = [
    { label: "Home", icon: House },
    { label: "Planner", icon: Route },
    { label: "Map", icon: Map },
    { label: "Updates", icon: Bell },
]

/** The native tab bar, as iOS 26 draws it: a floating glass capsule. */
export function TabBar({ selected }: { selected: "Home" | "Planner" | "Map" | "Updates" }) {
    return (
        <div
            style={{
                position: "absolute",
                left: 20,
                right: 20,
                bottom: 26,
                height: 62,
                borderRadius: 31,
                padding: 4,
                display: "flex",
                background: "rgba(255,255,255,0.82)",
                backdropFilter: "blur(16px)",
                border: "0.5px solid rgba(13,26,18,0.08)",
                boxShadow: "0 8px 24px rgba(13,26,18,0.12)",
                zIndex: 5,
            }}
        >
            {TABS.map(({ label, icon: Icon }) => {
                const on = label === selected
                return (
                    <div
                        key={label}
                        style={{
                            flex: 1,
                            borderRadius: 27,
                            background: on ? "rgba(13,26,18,0.07)" : "transparent",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 3,
                            color: on ? C.primary : C.foreground,
                        }}
                    >
                        <Icon size={21} strokeWidth={2.2} fill={on && label !== "Planner" ? "currentColor" : "none"} />
                        <span style={{ ...font.medium, fontSize: 10 }}>{label}</span>
                    </div>
                )
            })}
        </div>
    )
}

export function AppIcon({ size, style }: { size: number; style?: CSSProperties }) {
    return (
        <img
            src="./app-icon.png"
            width={size}
            height={size}
            style={{ borderRadius: size * 0.2237, display: "block", flex: "none", ...style }}
        />
    )
}
