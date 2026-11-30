"use client";

import { useNotificationStore, type Notification } from "@/store/notification.store";
import { cn } from "@/lib/utils";
import { X, CheckCircle, AlertTriangle, Info } from "lucide-react";

const iconMap = {
  success: CheckCircle,
  error: AlertTriangle,
  info: Info,
  warning: AlertTriangle,
};

const colorMap = {
  success: "text-green-600",
  error: "text-destructive",
  info: "text-blue-600",
  warning: "text-amber-600",
};

function ToastItem({ notification }: { notification: Notification }) {
  const remove = useNotificationStore((s) => s.removeNotification);
  const Icon = iconMap[notification.type];

  return (
    <div
      role="alert"
      className="bg-background border-border flex w-full items-start gap-3 rounded-lg border p-4 shadow-lg"
    >
      <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", colorMap[notification.type])} aria-hidden />
      <div className="flex flex-1 flex-col gap-0.5">
        <p className="text-sm font-semibold">{notification.title}</p>
        {notification.message && (
          <p className="text-muted-foreground text-sm">{notification.message}</p>
        )}
      </div>
      <button
        onClick={() => remove(notification.id)}
        className="text-muted-foreground hover:text-foreground transition-colors"
        aria-label="Dismiss"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function ToastViewport() {
  const notifications = useNotificationStore((s) => s.notifications);

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed right-4 bottom-4 z-50 flex max-h-screen w-full max-w-sm flex-col gap-2"
    >
      {notifications.map((n) => (
        <ToastItem key={n.id} notification={n} />
      ))}
    </div>
  );
}
