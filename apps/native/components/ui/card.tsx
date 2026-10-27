import type { PropsWithChildren } from "react";
import { YStack, type StackProps } from "./stack";
import { twMerge as cn } from "tailwind-merge";

type Props = PropsWithChildren<StackProps> & { className?: string; variant?: "primary" | "secondary" | "tertiary" | "warn" };

export function Card({ className, variant = "secondary", children, ...props }: Props) {
  return <YStack {...props} className={cn("rounded-[13px] border border-border bg-card p-4", variant === "tertiary" && "bg-background", variant === "warn" && "bg-warning/10", className)}>{children}</YStack>;
}
