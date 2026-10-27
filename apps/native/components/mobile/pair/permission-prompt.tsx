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
      <Text className="text-foreground font-medium mb-2">{title}</Text>
      <Text className="text-muted-foreground text-sm mb-4">{description}</Text>
      <Button onPress={onConfirm}>Permitir câmera</Button>
      <Button variant="bordered" style={{ marginTop: 12 }} onPress={onBack}>Voltar</Button>
    </>
  );
}
