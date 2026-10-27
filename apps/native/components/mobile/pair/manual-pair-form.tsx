import { Button, Input } from "@/components/ui";
import { Text } from "@/lib/primitives";

type Props = {
  baseUrl: string;
  pairingToken: string;
  operatorAlias: string;
  onChangeBaseUrl: (value: string) => void;
  onChangeToken: (value: string) => void;
  onChangeOperatorAlias: (value: string) => void;
  onSubmit: () => void;
  loading: boolean;
  error: string | null;
};

export function ManualPairForm({
  baseUrl,
  pairingToken,
  operatorAlias,
  onChangeBaseUrl,
  onChangeToken,
  onChangeOperatorAlias,
  onSubmit,
  loading,
  error,
}: Props) {
  return (
    <>
      <Text className="mb-1.5 font-medium text-foreground text-sm leading-snug">
        URL do servidor
      </Text>
      <Input
        placeholder="http://192.168.0.5:5555"
        value={baseUrl}
        onChangeText={onChangeBaseUrl}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        className="mb-4 min-h-[48px] w-full rounded-xl border border-border bg-card text-base"
      />
      <Text className="mb-1.5 font-medium text-foreground text-sm leading-snug">
        Token de acesso
      </Text>
      <Input
        placeholder="cole o token aqui..."
        value={pairingToken}
        onChangeText={onChangeToken}
        autoCapitalize="characters"
        autoCorrect={false}
        className="mb-6 min-h-[48px] w-full rounded-xl border border-border bg-card text-base"
      />
      <Text className="mb-1.5 font-medium text-foreground text-sm leading-snug">
        Nome do operador
      </Text>
      <Input
        placeholder="Ex: Posto 1 - Ana"
        value={operatorAlias}
        onChangeText={onChangeOperatorAlias}
        autoCorrect={false}
        className="mb-6 min-h-[48px] w-full rounded-xl border border-border bg-card text-base"
      />
      {error ? (
        <Text className="mb-4 text-danger text-sm leading-snug">{error}</Text>
      ) : null}
      <Button
        testID="pair-submit-button"
        className="min-h-[48px] rounded-xl px-4 py-3"
        onPress={onSubmit}
        isLoading={loading}
        isDisabled={loading}
      >
        Conectar
      </Button>
    </>
  );
}
