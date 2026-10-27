import { Chip } from "@/components/ui";
import { View } from "@/lib/primitives";

/** Alinhado a GET /audit (status: CONFIRMED | DUPLICATE | FAILED | REVERSED) */
const OPTIONS = ["ALL", "CONFIRMED", "DUPLICATE", "FAILED", "REVERSED"] as const;

export type StatusFilter = (typeof OPTIONS)[number];

const STATUS_LABEL: Record<StatusFilter, string> = {
  ALL: "Todos",
  CONFIRMED: "Confirmado",
  DUPLICATE: "Duplicado",
  FAILED: "Falho",
  REVERSED: "Desfeito",
};

export function AuditFilters({
  value,
  onChange,
}: {
  value: StatusFilter;
  onChange: (value: StatusFilter) => void;
}) {
  return (
    <View className="flex-row flex-wrap gap-2">
      {OPTIONS.map((option) => (
        <Chip
          key={option}
          testID={`audit-filters-${option.toLowerCase()}`}
          color={value === option ? "primary" : "secondary"}
          onPress={() => onChange(option)}
        >
          <Chip.Label>{STATUS_LABEL[option]}</Chip.Label>
        </Chip>
      ))}
    </View>
  );
}
