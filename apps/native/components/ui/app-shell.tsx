import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Pressable } from "@/lib/primitives";

import { useTakeoutConnection } from "@/contexts/takeout-connection-context";
import { semanticLightTokens } from "@/theme/tokens";

type AppSection = "events" | "audit" | "settings";

type Props = {
  active: AppSection;
  children: React.ReactNode;
};

const navigation: Array<{ key: AppSection; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { key: "events", label: "Eventos", icon: "folder-open-outline" },
  { key: "audit", label: "Histórico", icon: "time-outline" },
  { key: "settings", label: "Ajustes", icon: "settings-outline" },
];

export function AppShell({ active, children }: Props) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { isReachable } = useTakeoutConnection();
  const isTablet = width >= 700;

  const go = (section: AppSection) => {
    if (section === "events") {
      router.push("/(drawer)");
    } else {
      router.push(`/(drawer)/${section}`);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View style={styles.brand} accessibilityLabel="Thevent Takeout">
          <View style={styles.brandSymbol}>
            <Text style={styles.brandSymbolText}>t.</Text>
          </View>
          <View>
            <Text style={styles.brandName}>
              the<Text style={styles.brandAccent}>vent</Text>
            </Text>
            <Text style={styles.brandCaption}>TAKEOUT</Text>
          </View>
        </View>

        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isReachable ? "Conectado. Abrir ajustes" : "Offline. Abrir ajustes"}
            onPress={() => router.push("/(drawer)/settings")}
            style={({ pressed }) => [styles.connection, !isReachable && styles.connectionLost, pressed && styles.pressed]}
          >
            <View style={[styles.connectionDot, !isReachable && styles.connectionLostDot]} />
            <Text style={[styles.connectionText, !isReachable && styles.connectionLostText]}>
              {isReachable ? "Conectado" : "Offline"}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Configurações"
            onPress={() => router.push("/(drawer)/settings")}
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
          >
            <Ionicons name="settings-outline" size={20} color={semanticLightTokens.textSecondary} />
          </Pressable>
        </View>
      </View>

      <View style={styles.body}>
        {isTablet ? (
          <View style={styles.sidebar}>
            <Text style={styles.sidebarLabel}>Operação</Text>
            {navigation.map((item) => (
              <NavButton key={item.key} item={item} active={active === item.key} onPress={() => go(item.key)} tablet />
            ))}
          </View>
        ) : null}
        <View style={styles.main}>{children}</View>
      </View>

      {!isTablet ? (
        <View style={[styles.mobileNav, { paddingBottom: Math.max(insets.bottom, 11) }]}>
          {navigation.map((item) => (
            <NavButton key={item.key} item={item} active={active === item.key} onPress={() => go(item.key)} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function NavButton({
  item,
  active,
  onPress,
  tablet = false,
}: {
  item: (typeof navigation)[number];
  active: boolean;
  onPress: () => void;
  tablet?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={item.label}
      onPress={onPress}
      style={({ pressed }) => [
        tablet ? styles.sideNavButton : styles.mobileNavButton,
        active && (tablet ? styles.sideNavButtonActive : styles.mobileNavButtonActive),
        pressed && styles.pressed,
      ]}
    >
      <Ionicons
        name={item.icon}
        size={tablet ? 19 : 21}
        color={active ? semanticLightTokens.accent : semanticLightTokens.textTertiary}
      />
      <Text style={[tablet ? styles.sideNavText : styles.mobileNavText, active && styles.activeNavText]}>
        {item.label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#ffffff" },
  header: {
    minHeight: 69,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#e7eaee",
    backgroundColor: "#ffffff",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  brand: { flexDirection: "row", alignItems: "center", gap: 10, minWidth: 0 },
  brandSymbol: { width: 36, height: 36, borderRadius: 10, backgroundColor: "#c93647", alignItems: "center", justifyContent: "center" },
  brandSymbolText: { color: "#ffffff", fontSize: 20, lineHeight: 22, fontWeight: "800", letterSpacing: -1 },
  brandName: { color: "#22282e", fontSize: 21, lineHeight: 21, fontWeight: "800", letterSpacing: -1.1 },
  brandAccent: { color: "#c93647" },
  brandCaption: { color: "#8c949e", fontSize: 9, lineHeight: 11, fontWeight: "800", letterSpacing: 1.2, marginTop: 5 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 5 },
  connection: { minHeight: 35, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1, borderColor: "#c6e8d6", backgroundColor: "#f0fbf5", flexDirection: "row", alignItems: "center", gap: 6 },
  connectionLost: { borderColor: "#f0dfb9", backgroundColor: "#fff7e9" },
  connectionDot: { width: 7, height: 7, borderRadius: 99, backgroundColor: "#17754e" },
  connectionLostDot: { backgroundColor: "#9d6914" },
  connectionText: { color: "#17754e", fontSize: 10, fontWeight: "800" },
  connectionLostText: { color: "#9d6914" },
  iconButton: { width: 43, height: 43, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  body: { flex: 1, minHeight: 0, flexDirection: "row" },
  sidebar: { width: 192, flexShrink: 0, paddingHorizontal: 10, paddingTop: 20, borderRightWidth: 1, borderRightColor: "#e7eaee", backgroundColor: "#fcfcfd" },
  sidebarLabel: { color: "#989fa8", fontSize: 10, fontWeight: "800", letterSpacing: 1, textTransform: "uppercase", paddingHorizontal: 13, marginBottom: 13 },
  main: { flex: 1, minWidth: 0, minHeight: 0, backgroundColor: "#ffffff" },
  sideNavButton: { minHeight: 47, width: "100%", paddingHorizontal: 12, marginVertical: 3, borderRadius: 9, flexDirection: "row", alignItems: "center", gap: 12 },
  sideNavButtonActive: { backgroundColor: "#f4f4f5", borderLeftWidth: 3, borderLeftColor: "#c93647", paddingLeft: 9 },
  sideNavText: { color: "#6e7884", fontSize: 13, fontWeight: "700" },
  mobileNav: { borderTopWidth: 1, borderTopColor: "#e7eaee", paddingHorizontal: 8, paddingTop: 8, backgroundColor: "#ffffff", flexDirection: "row", alignItems: "stretch", shadowColor: "#141a22", shadowOpacity: 0.03, shadowRadius: 9, shadowOffset: { width: 0, height: -4 } },
  mobileNavButton: { minHeight: 55, flex: 1, borderRadius: 10, alignItems: "center", justifyContent: "center", gap: 4 },
  mobileNavButtonActive: { backgroundColor: "#fff4f5" },
  mobileNavText: { color: "#7f8893", fontSize: 10, fontWeight: "700" },
  activeNavText: { color: "#c93647" },
  pressed: { opacity: 0.72 },
});
