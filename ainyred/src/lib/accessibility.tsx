"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode
} from "react";

interface AccessibilitySettings {
  fontScale: 100 | 112 | 125;
  contrast: "normal" | "high";
  reduceMotion: boolean;
  underlineLinks: boolean;
  soundAlerts: boolean;
  systemNotifications: boolean;
}

interface AccessibilityValue {
  settings: AccessibilitySettings;
  setSettings: (patch: Partial<AccessibilitySettings>) => void;
  playAlert: (kind?: "low" | "high", force?: boolean) => void;
  speakPage: () => void;
  stopSpeaking: () => void;
  requestSystemNotifications: () => Promise<boolean>;
  panelOpen: boolean;
  openPanel: () => void;
  closePanel: () => void;
}

const STORAGE_KEY = "ainyred_accessibility";

const DEFAULTS: AccessibilitySettings = {
  fontScale: 100,
  contrast: "normal",
  reduceMotion: false,
  underlineLinks: false,
  soundAlerts: true,
  systemNotifications: false
};

const AccessibilityContext = createContext<AccessibilityValue | null>(null);

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [settings, setSettingsState] = useState<AccessibilitySettings>(DEFAULTS);
  const [panelOpen, setPanelOpen] = useState(false);
  const audioRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = { ...DEFAULTS, ...(JSON.parse(stored) as Partial<AccessibilitySettings>) };
        setSettingsState(parsed);
      }
    } catch {
      // ignore corrupted preferences
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.style.fontSize = `${settings.fontScale}%`;
    root.dataset.contrast = settings.contrast;
    root.dataset.motion = settings.reduceMotion ? "reduced" : "normal";
    root.dataset.underlineLinks = settings.underlineLinks ? "on" : "off";
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // storage may be unavailable
    }
  }, [settings]);

  const setSettings = useCallback((patch: Partial<AccessibilitySettings>) => {
    setSettingsState((prev) => ({ ...prev, ...patch }));
  }, []);

  const getAudio = useCallback(() => {
    if (!audioRef.current) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      audioRef.current = new Ctor();
    }
    return audioRef.current;
  }, []);

  useEffect(() => {
    const unlock = () => {
      const context = getAudio();
      if (context?.state === "suspended") void context.resume();
    };
    document.addEventListener("pointerdown", unlock);
    document.addEventListener("keydown", unlock);
    return () => {
      document.removeEventListener("pointerdown", unlock);
      document.removeEventListener("keydown", unlock);
    };
  }, [getAudio]);

  const playAlert = useCallback(
    (kind: "low" | "high" = "high", force = false) => {
      if (!settings.soundAlerts && !force) return;
      try {
        const context = getAudio();
        if (!context) return;
        if (context.state === "suspended") void context.resume();
        const sequence = kind === "high" ? [880, 660, 880] : [660, 880];
        sequence.forEach((frequency, index) => {
          const oscillator = context.createOscillator();
          const gain = context.createGain();
          const start = context.currentTime + index * 0.22;
          oscillator.type = "sine";
          oscillator.frequency.setValueAtTime(frequency, start);
          gain.gain.setValueAtTime(0.0001, start);
          gain.gain.exponentialRampToValueAtTime(0.18, start + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.2);
          oscillator.connect(gain);
          gain.connect(context.destination);
          oscillator.start(start);
          oscillator.stop(start + 0.22);
        });
      } catch {
        // Audio may be blocked until a user gesture; the visual alert still appears.
      }
    },
    [getAudio, settings.soundAlerts]
  );

  const speakPage = useCallback(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const main = document.getElementById("contenido-principal");
    const text = (main?.innerText ?? document.body.innerText)
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 1200);
    if (!text) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "es-PE";
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  }, []);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const requestSystemNotifications = useCallback(async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return false;
    try {
      const permission =
        Notification.permission === "granted"
          ? "granted"
          : await Notification.requestPermission();
      const granted = permission === "granted";
      setSettings({ systemNotifications: granted });
      return granted;
    } catch {
      return false;
    }
  }, [setSettings]);

  const value = useMemo<AccessibilityValue>(
    () => ({
      settings,
      setSettings,
      playAlert,
      speakPage,
      stopSpeaking,
      requestSystemNotifications,
      panelOpen,
      openPanel: () => setPanelOpen(true),
      closePanel: () => setPanelOpen(false)
    }),
    [
      settings,
      setSettings,
      playAlert,
      speakPage,
      stopSpeaking,
      requestSystemNotifications,
      panelOpen
    ]
  );

  return <AccessibilityContext.Provider value={value}>{children}</AccessibilityContext.Provider>;
}

export function useAccessibility() {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) throw new Error("useAccessibility must be used within AccessibilityProvider");
  return ctx;
}
