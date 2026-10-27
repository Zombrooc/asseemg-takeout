import { memo } from "react";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";

import { Text, View } from "@/lib/primitives";

type DeliveryStatsProps = {
  total?: number;
  synchronized?: number;
  other?: number;
  style?: StyleProp<ViewStyle>;
};

/** Resumo visual das entregas exibido acima da lista de participantes. */
export const DeliveryStats = memo(function DeliveryStats({
  total = 0,
  synchronized = 0,
  other = 0,
  style,
}: DeliveryStatsProps) {
  const stats = [
    { key: "total", value: total, label: "Participantes", positive: false },
    {
      key: "synchronized",
      value: synchronized,
      label: "Entregas sincronizadas",
      positive: true,
    },
    { key: "other", value: other, label: "Demais situações", positive: false },
  ] as const;

  return (
    <View
      testID="delivery-stats"
      className="w-full flex-row"
      style={[styles.container, style]}
      accessible
      accessibilityLabel={`${total} participantes, ${synchronized} entregas sincronizadas, ${other} demais situações`}
    >
      {stats.map((stat, index) => (
        <View
          key={stat.key}
          className="min-w-0 flex-1"
          style={[styles.cell, index < stats.length - 1 && styles.separator]}
        >
          <Text
            testID={`delivery-stats-${stat.key}`}
            style={[styles.value, stat.positive && styles.positiveValue]}
            selectable
          >
            {stat.value}
          </Text>
          <Text style={styles.label}>{stat.label}</Text>
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderColor: "#e7eaee",
    borderRadius: 12,
    backgroundColor: "#ffffff",
  },
  cell: {
    paddingHorizontal: 10,
    paddingVertical: 13,
    backgroundColor: "#ffffff",
  },
  separator: {
    borderRightWidth: 1,
    borderRightColor: "#e7eaee",
  },
  value: {
    fontSize: 22,
    lineHeight: 24.2,
    letterSpacing: -1.1,
    fontWeight: "800",
    color: "#151a20",
    includeFontPadding: false,
    fontVariant: ["tabular-nums"],
  },
  positiveValue: {
    color: "#13845c",
  },
  label: {
    marginTop: 5,
    fontSize: 10,
    lineHeight: 13.5,
    color: "#64707e",
    includeFontPadding: false,
    flexShrink: 1,
  },
});
