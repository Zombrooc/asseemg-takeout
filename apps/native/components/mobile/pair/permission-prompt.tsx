import { Button } from "@/components/ui";
import { Text } from "@/lib/primitives";

type Props = {
  title: string;
  description: string;
  onConfirm: () => void;
  onBack: () => void;
};

export function PermissionPrompt({ title, description, onConfirm, onBack }: Props) {
  return (
    <>
      <Text className="mb-2 font-medium text-foreground">{title}</Text>
      <Text className="mb-4 text-muted-foreground text-sm">{description}</Text>
      <Button onPress={onConfirm}>Permitir câmera</Button>
      <Button variant="bordered" style={{ marginTop: 12 }} onPress={onBack}>Voltar</Button>
    </>
  );
}
