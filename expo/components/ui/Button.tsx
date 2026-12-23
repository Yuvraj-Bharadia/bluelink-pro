import { Pressable, type PressableProps } from "react-native";

import { cn } from "@/lib/utils";

import { Text } from "./Text";

interface ButtonProps extends PressableProps {
  // Use tinted for secondary actions, not outline.
  variant?: "default" | "tinted" | "ghost";
  children: string;
}

const baseStyles = "min-h-[48px] items-center justify-center rounded-control px-4 py-3";

const variantStyles = {
  default: "bg-primary active:bg-primary/90",
  tinted: "bg-sky active:opacity-80",
  ghost: "active:bg-secondary",
};

const textVariantStyles = {
  default: "font-semibold text-primary-foreground",
  tinted: "font-semibold text-foreground",
  ghost: "font-semibold text-brand",
};

export function Button({ variant = "default", children, className, ...props }: ButtonProps) {
  return (
    <Pressable accessibilityRole="button" className={cn(baseStyles, variantStyles[variant], className)} {...props}>
      <Text className={textVariantStyles[variant]}>{children}</Text>
    </Pressable>
  );
}
