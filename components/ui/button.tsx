import * as React from "react";
import { cn } from "@/lib/utils";
type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost"; size?: "md" | "lg" };
export const Button = React.forwardRef<HTMLButtonElement, Props>(({ className, variant = "primary", size = "md", ...p }, ref) => (
  <button ref={ref} className={cn("inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:pointer-events-none",
    size === "lg" ? "h-12 px-6 text-[15px]" : "h-10 px-4 text-sm",
    variant === "primary" && "bg-accent text-white hover:bg-[#e8553d]",
    variant === "secondary" && "border border-line bg-white text-ink hover:bg-surface",
    variant === "ghost" && "text-muted hover:text-ink", className)} {...p} />
));
Button.displayName = "Button";
