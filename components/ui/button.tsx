import * as React from "react";
import { cn } from "@/lib/utils";

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost";
  size?: "default" | "icon" | "sm";
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "default", ...props }, ref) => {
    const base =
      "inline-flex items-center justify-center font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

    const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
      primary:
        "bg-primary text-primary-foreground hover:bg-primary-container shadow-card rounded-full",
      ghost:
        "bg-transparent text-text hover:bg-primary-soft rounded-full border border-border-subtle",
    };

    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      default: "h-10 px-4 text-sm",
      icon: "h-9 w-9",
      sm: "h-8 px-3 text-xs",
    };

    return (
      <button
        ref={ref}
        className={cn(base, variants[variant], sizes[size], className || "")}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";

