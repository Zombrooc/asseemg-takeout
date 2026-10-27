import { Pressable, Text, View } from "@/lib/primitives";

export type PairingMethod = "qr" | "manual";

const TABS: { value: PairingMethod; label: string }[] = [
  { value: "qr", label: "QR Code" },
  { value: "manual", label: "Manual" },
];

export function PairingMethodTabs({
  method,
  onChange,
}: {
  method: PairingMethod;
  onChange: (method: PairingMethod) => void;
}) {
  return (
    <View className="mb-4 flex-row gap-2">
      {TABS.map((tab) => {
        const isActive = method === tab.value;
        return (
          <Pressable
            key={tab.value}
            onPress={() => onChange(tab.value)}
            className={`min-h-[44px] flex-1 items-center justify-center rounded-xl border py-2.5 ${
              isActive
                ? "border-border bg-card"
                : "border-transparent bg-muted/10"
            }`}
            style={
              isActive
                ? {
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: 0.05,
                    shadowRadius: 2,
                    elevation: 1,
                  }
                : undefined
            }
          >
            <Text
              className={`font-semibold text-sm leading-tight ${
                isActive ? "text-accent" : "text-muted-foreground"
              }`}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
