import React, { createContext, useCallback, useContext, useState } from "react";
import { extractErrorMessage } from "../utils/errors";

export type ToastKind = "success" | "error" | "info";

export interface ToastItem {
  id: number;
  kind: ToastKind;
  title: string;
  message?: string;
}

interface ToastContextValue {
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, "id">) => void;
  pushSuccess: (title: string, message?: string) => void;
  pushError: (title: string, err: unknown) => void;
  dismissToast: (id: number) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

let nextId = 1;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastItem, "id">) => {
      const id = nextId++;
      setToasts((prev) => [...prev, { ...toast, id }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 6000);
    },
    []
  );

  const pushSuccess = useCallback(
    (title: string, message?: string) => {
      pushToast({ kind: "success", title, message });
    },
    [pushToast]
  );

  const pushError = useCallback(
    (title: string, err: unknown) => {
      pushToast({ kind: "error", title, message: extractErrorMessage(err) });
    },
    [pushToast]
  );

  return (
    <ToastContext.Provider value={{ toasts, pushToast, pushSuccess, pushError, dismissToast }}>
      {children}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}
