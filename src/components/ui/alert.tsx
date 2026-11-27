import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { AlertTriangle, CheckCircle2, Info, OctagonAlert } from "lucide-react";
import { cn } from "@/lib/utils";

const alertVariants = cva(
  "relative grid w-full grid-cols-[auto_1fr] items-start gap-x-3 gap-y-1 rounded-lg border px-4 py-3.5 text-sm [&>svg]:mt-0.5 [&>svg]:size-4",
  {
    variants: {
      variant: {
        info: "border-border bg-info-subtle text-foreground [&>svg]:text-primary",
        success: "border-success/25 bg-success-subtle text-foreground [&>svg]:text-success",
        warning: "border-warning/30 bg-warning-subtle text-foreground [&>svg]:text-warning",
        destructive: "border-destructive/30 bg-destructive-subtle text-foreground [&>svg]:text-destructive",
      },
    },
    defaultVariants: { variant: "info" },
  }
);

const icons = { info: Info, success: CheckCircle2, warning: AlertTriangle, destructive: OctagonAlert };

/**
 * Inline status message. Uses role="alert" (announced immediately) only for
 * destructive; others are role="status" so they don't interrupt.
 */
export function Alert({
  className,
  variant = "info",
  icon,
  children,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof alertVariants> & { icon?: React.ReactNode | false }) {
  const Icon = icons[variant ?? "info"];
  return (
    <div
      data-slot="alert"
      role={variant === "destructive" ? "alert" : "status"}
      className={cn(alertVariants({ variant }), className)}
      {...props}
    >
      {icon === false ? <span aria-hidden="true" /> : (icon ?? <Icon aria-hidden="true" />)}
      <div className="col-start-2 grid gap-1">{children}</div>
    </div>
  );
}

export function AlertTitle({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="alert-title" className={cn("font-medium leading-snug", className)} {...props} />;
}

export function AlertDescription({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="alert-description" className={cn("leading-relaxed text-muted-foreground [&_p]:leading-relaxed", className)} {...props} />;
}
