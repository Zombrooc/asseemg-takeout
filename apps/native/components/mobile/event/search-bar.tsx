import Ionicons from "@expo/vector-icons/Ionicons";
import { Input } from "@/components/ui";
import { Pressable, View } from "@/lib/primitives";
import { StyleSheet } from "react-native";

export function SearchBar({
  value,
  onChange,
  placeholder = "Buscar por nome, CPF ou ingresso...",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <View className="relative w-full">
      <View className="pointer-events-none absolute top-0 bottom-0 left-3 z-10 justify-center">
        <Ionicons name="search" size={20} color="#64748b" />
      </View>
      <Input
        placeholder={placeholder}
        value={value}
        onChangeText={onChange}
        autoCapitalize="none"
        autoCorrect={false}
        className="w-full border border-border bg-card pr-9 pl-9 text-base text-foreground"
        style={styles.field}
      />
      {value.length > 0 ? (
        <Pressable
          onPress={() => onChange("")}
          className="absolute top-0 right-3 bottom-0 z-10 justify-center p-1 active:opacity-70"
          accessibilityLabel="Limpar busca"
        >
          <Ionicons name="close-circle" size={20} color="#64748b" />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { height: 52, minHeight: 52, borderRadius: 11 },
});
