"use client";

import { useEffect, useState } from "react";

export function useQueryValue(key: string) {
  const [value, setValue] = useState<string | null>(null);
  useEffect(() => {
    const read = () => {
      const params = new URLSearchParams(window.location.search);
      setValue((prev) => {
        const next = params.get(key);
        return prev === next ? prev : next;
      });
    };
    read();
    window.addEventListener("popstate", read);
    const timer = window.setInterval(read, 350);
    return () => {
      window.removeEventListener("popstate", read);
      window.clearInterval(timer);
    };
  }, [key]);
  return value;
}
