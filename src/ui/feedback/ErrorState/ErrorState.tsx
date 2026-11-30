import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/ui/primitives/Button";

interface ErrorStateProps {
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
  className?: string;
}

export function ErrorState({ title, description, action, className }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn("flex flex-col items-center justify-center gap-4 py-16 text-center", className)}
    >
      <AlertTriangle className="text-destructive h-12 w-12" aria-hidden />
      <div className="flex flex-col gap-1">
        <p className="text-h3 font-semibold">{title}</p>
        {description && <p className="text-muted-foreground text-sm">{description}</p>}
      </div>
      {action && (
        <Button variant="destructive" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  );
}
