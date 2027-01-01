import { cn } from "@/lib/utils";

export function Button({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<"button"> & { variant?: "default" | "secondary" | null }) {
  const style = variant === "default" ? "primary" : variant;
  return <button className={cn("action-button", style, className)} {...props} />;
}
