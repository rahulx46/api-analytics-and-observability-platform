import { cn } from "@/lib/utils";

const variants = {
  default: "border-transparent bg-primary text-primary-foreground",
  secondary: "border-transparent bg-secondary text-secondary-foreground",
  destructive: "border-transparent bg-destructive text-white",
  outline: "border-border text-foreground",
  success:
    "border-transparent bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400",
  warning:
    "border-transparent bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400",
};

export function Badge({ className, variant = "default", children, ...props }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors",
        variants[variant] ?? variants.default,
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
