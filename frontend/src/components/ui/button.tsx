import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:
    | "default"
    | "brand"
    | "secondary"
    | "secondaryContainer"
    | "destructive"
    | "outline"
    | "ghost"
    | "link";
  size?: "default" | "sm" | "lg" | "icon" | "xl";
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", ...props }, ref) => {
    return (
      <button
        className={cn(
          "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] cursor-pointer",
          variant === "default" && "bg-primary text-white hover:opacity-95 shadow-sm shadow-primary/10",
          variant === "brand" && "bg-primary-container text-white hover:opacity-95 shadow-sm shadow-primary/10",
          variant === "secondary" && "bg-secondary text-white hover:opacity-95 shadow-sm shadow-secondary/10",
          variant === "secondaryContainer" && "bg-secondary-container text-on-secondary-container hover:opacity-90",
          variant === "destructive" && "bg-error text-white hover:bg-error/90 shadow-sm",
          variant === "outline" && "border border-outline-variant bg-transparent text-on-surface hover:bg-surface-container-low dark:hover:bg-surface-container",
          variant === "ghost" && "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface dark:hover:bg-surface-container",
          variant === "link" && "text-primary hover:underline underline-offset-4 p-0 h-auto font-medium",
          size === "default" && "h-10 px-4 py-2",
          size === "sm" && "h-9 rounded-md px-3 text-xs",
          size === "lg" && "h-11 rounded-lg px-8 text-base",
          size === "xl" && "h-[58px] rounded-lg px-8 text-base font-bold",
          size === "icon" && "h-10 w-10 p-0 rounded-lg",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button };
