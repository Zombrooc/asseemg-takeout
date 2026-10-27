import type { ComponentProps } from "react";
import { Card } from "./card";
export function Banner({ className, variant = "tertiary", ...props }: ComponentProps<typeof Card>) { return <Card {...props} className={`rounded-xl bg-card ${variant === "warn" ? "bg-warning/10" : ""} ${className ?? ""}`} variant={variant} />; }
