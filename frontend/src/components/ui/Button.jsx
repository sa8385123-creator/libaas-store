import { forwardRef } from "react";
import { cva } from "class-variance-authority";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const buttonStyles = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        primary: "bg-rose text-white hover:bg-rose-dark",
        dark: "bg-ink text-white hover:bg-ink-soft",
        outline: "border border-ink/25 bg-transparent text-ink hover:border-ink hover:bg-ink hover:text-white",
        subtle: "bg-mist text-ink hover:bg-line",
        ghost: "text-ink hover:bg-mist",
        danger: "bg-white text-rose border border-rose/40 hover:bg-rose-tint",
      },
      size: {
        sm: "h-9 px-3.5 text-sm",
        md: "h-11 px-5 text-[15px]",
        lg: "h-13 px-7 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  }
);

export const Button = forwardRef(function Button(
  { as: Comp = "button", variant, size, loading = false, className, children, disabled, ...props },
  ref
) {
  return (
    <Comp
      ref={ref}
      className={cn(buttonStyles({ variant, size }), className)}
      disabled={Comp === "button" ? disabled || loading : undefined}
      {...props}
    >
      {loading && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </Comp>
  );
});
