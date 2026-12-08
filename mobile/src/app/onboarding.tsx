import * as Location from "expo-location"
import * as Notifications from "expo-notifications"
import { router } from "expo-router"
import { Bell, Check, Cloud, MapPin } from "@/components/icons"
import { Toggle } from "@/components/alerts"
import { TransitNative } from "../../modules/transit-native/src"
import { useEffect, useState } from "react"
import { AppState, Linking, ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { groupByCountry } from "@transit/shared/regions"
import { Button, Card, Muted, SectionLabel } from "@/components/ui"
import { notificationsAllowed, requestNotifications } from "@/lib/push"
import { regions, useRegion } from "@/lib/region"
import { useSettings } from "@/lib/saved"
import { spacing, type, useColors } from "@/theme"
import { readable, useLayout } from "@/lib/layout"

/** `ask`: the system prompt can still be shown. `off`: declined, so only system settings can change it. */
type Access = "ask" | "on" | "off"

async function locationAccess(): Promise<Access> {
    const p = await Location.getForegroundPermissionsAsync()
    return p.granted ? "on" : p.canAskAgain ? "ask" : "off"
}

async function notificationAccess(): Promise<Access> {
    if (await notificationsAllowed()) return "on"
    return (await Notifications.getPermissionsAsync()).canAskAgain ? "ask" : "off"
}

/**
 * Leads to the system permission prompt. App Review (5.1.1(iv)) rejects
 * "Allow" or similar here: the button must stay neutral, like "Continue".
 */
function AccessButton({ access, name, onAsk }: { access: Access; name: string; onAsk: () => void }) {
    if (access === "on") return <Button title={`${name} on`} variant="secondary" disabled />
    if (access === "off") return <Button title="Open Settings" accessibilityLabel={`${name} off. Open Settings`} variant="secondary" onPress={() => Linking.openSettings()} />
    return <Button title="Continue" accessibilityLabel={`Continue, ${name}`} onPress={onAsk} />
}

/** First launch - iOS `OnboardingView`: pick a region, then location, notifications and iCloud sync (all optional). */
export default function Onboarding() {
    const colors = useColors()
    const { wide } = useLayout()
    const { region, setRegion } = useRegion()
    const [settings, update] = useSettings()
    const [step, setStep] = useState<"region" | "permissions">("region")
    const [location, setLocation] = useState<Access>("ask")
    const [notifications, setNotifications] = useState<Access>("ask")

    // Already decided (a reinstall, or changed in system settings while we were away): say so.
    useEffect(() => {
        const refresh = () => {
            locationAccess().then(setLocation).catch(() => {})
            notificationAccess().then(setNotifications).catch(() => {})
        }
        refresh()
        const sub = AppState.addEventListener("change", (state) => {
            if (state === "active") refresh()
        })
        return () => sub.remove()
    }, [])

    const askLocation = async () => {
        await Location.requestForegroundPermissionsAsync()
        setLocation(await locationAccess())
    }
    const askNotifications = async () => {
        await requestNotifications()
        setNotifications(await notificationAccess())
    }

    const finish = () => {
        update({ onboarded: true })
        router.replace("/(tabs)")
    }

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
            <ScrollView contentContainerStyle={[styles.content, readable(wide)]}>
                <Text style={[type.pageTitle, { color: colors.foreground, fontSize: 24 }]}>Welcome to Transit</Text>
                <Muted style={{ marginTop: spacing.xs }}>Live departures, journey planning and alerts for your trips.</Muted>

                {step === "region" ? (
                    <>
                        <SectionLabel>Where do you travel?</SectionLabel>
                        {groupByCountry(regions).map((g) => (
                            <View key={g.country} style={{ gap: spacing.sm, marginBottom: spacing.md }}>
                                <Muted>{g.name}</Muted>
                                {g.options.map((o) => (
                                    <Card key={o.url} onPress={() => setRegion(o)} accessibilityLabel={o.displayName} style={o.url === region.url ? { borderColor: colors.primary, borderWidth: 1.5 } : undefined}>
                                        <View style={styles.row}>
                                            <Text style={[type.bodyMedium, { color: colors.foreground, flex: 1 }]}>{o.displayName}</Text>
                                            {o.url === region.url ? <Check size={18} color={colors.primary} /> : null}
                                        </View>
                                    </Card>
                                ))}
                            </View>
                        ))}
                        <Button title="Next" onPress={() => setStep("permissions")} />
                    </>
                ) : (
                    <>
                        <SectionLabel>Optional</SectionLabel>
                        <Card style={{ gap: spacing.sm }}>
                            <View style={styles.row}><MapPin size={20} color={colors.foreground} /><Text style={[type.bodyMedium, { color: colors.foreground, flex: 1 }]}>Stops near you</Text></View>
                            <Muted>See departures from the stops around you, and track journeys as you go.</Muted>
                            <AccessButton access={location} name="Location" onAsk={askLocation} />
                        </Card>
                        <Card style={{ gap: spacing.sm, marginTop: spacing.md }}>
                            <View style={styles.row}><Bell size={20} color={colors.foreground} /><Text style={[type.bodyMedium, { color: colors.foreground, flex: 1 }]}>Reminders and alerts</Text></View>
                            <Muted>When to leave, when to get off, and disruptions at your stops.</Muted>
                            <AccessButton access={notifications} name="Notifications" onAsk={askNotifications} />
                        </Card>
                        {TransitNative.cloudAvailable ? (
                            <Card style={{ gap: spacing.sm, marginTop: spacing.md }}>
                                <View style={styles.row}><Cloud size={20} color={colors.foreground} /><Text style={[type.bodyMedium, { color: colors.foreground, flex: 1 }]}>Sync with iCloud</Text></View>
                                <Muted>Your saved stops, places and trips follow you to your other iPhones and iPads, through your own iCloud account. Only you can see it.</Muted>
                                <Toggle label="iCloud sync" detail={settings.iCloudSync ? "On" : "Off - everything stays on this device"} value={settings.iCloudSync} onChange={(v) => update({ iCloudSync: v })} />
                            </Card>
                        ) : null}
                        <Button title="Done" onPress={finish} style={{ marginTop: spacing.xl }} />
                    </>
                )}
            </ScrollView>
        </SafeAreaView>
    )
}

const styles = StyleSheet.create({
    content: { padding: spacing.lg, paddingBottom: 60 },
    row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
})
