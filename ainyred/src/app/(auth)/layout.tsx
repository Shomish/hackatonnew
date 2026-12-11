import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-canvas dark:bg-navy-950">
      {children}
    </div>
  );
}
