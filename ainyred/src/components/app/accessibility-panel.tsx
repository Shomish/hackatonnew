"use client";

import { Accessibility, Contrast, MousePointer2, Volume2, VolumeX, ZoomIn } from "lucide-react";
import { Button, InlineNotice, Modal, Switch } from "@/components/ui";
import { useAccessibility } from "@/lib/accessibility";
import { useI18n } from "@/lib/i18n";

export function AccessibilityPanel() {
  const { t } = useI18n();
  const {
    settings,
    setSettings,
    panelOpen,
    closePanel,
    playAlert,
    speakPage,
    requestSystemNotifications
  } = useAccessibility();

  return (
    <Modal
      open={panelOpen}
      onClose={closePanel}
      title={t("a11y.title")}
      description={t("a11y.subtitle")}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={speakPage}>
            <Volume2 aria-hidden="true" className="h-4 w-4" />
            {t("a11y.read")}
          </Button>
          <Button onClick={closePanel}>{t("action.close")}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-line p-3 dark:border-white/10">
          <ZoomIn aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-brand-700 dark:text-brand-300" />
          <div className="flex-1">
            <p className="text-xs font-semibold text-ink dark:text-slate-100">{t("a11y.fontSize")}</p>
            <div className="mt-2 flex gap-2">
              {([100, 112, 125] as const).map((scale) => (
                <button
                  key={scale}
                  type="button"
                  onClick={() => setSettings({ fontScale: scale })}
                  aria-pressed={settings.fontScale === scale}
                  className={
                    "rounded-xl border px-3 py-1.5 text-xs font-bold transition " +
                    (settings.fontScale === scale
                      ? "border-brand-600 bg-brand-50 text-brand-800 dark:border-brand-400 dark:bg-brand-500/15 dark:text-brand-100"
                      : "border-line text-ink hover:border-brand-300 dark:border-white/10 dark:text-slate-200")
                  }
                >
                  {scale}%
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-line p-3 dark:border-white/10">
          <Switch
            checked={settings.contrast === "high"}
            onChange={(checked) => setSettings({ contrast: checked ? "high" : "normal" })}
            label={t("a11y.contrast")}
            description={t("a11y.contrastHint")}
          />
        </div>
        <div className="rounded-xl border border-line p-3 dark:border-white/10">
          <Switch
            checked={settings.reduceMotion}
            onChange={(checked) => setSettings({ reduceMotion: checked })}
            label={t("a11y.motion")}
            description={t("a11y.motionHint")}
          />
        </div>
        <div className="rounded-xl border border-line p-3 dark:border-white/10">
          <Switch
            checked={settings.underlineLinks}
            onChange={(checked) => setSettings({ underlineLinks: checked })}
            label={t("a11y.underline")}
            description={t("a11y.underlineHint")}
          />
        </div>
        <div className="rounded-xl border border-line p-3 dark:border-white/10">
          <Switch
            checked={settings.soundAlerts}
            onChange={(checked) => setSettings({ soundAlerts: checked })}
            label={t("a11y.sound")}
            description={t("a11y.soundHint")}
          />
          <Button
            variant="secondary"
            size="sm"
            className="mt-2"
            onClick={() => playAlert("high", true)}
          >
            <Volume2 aria-hidden="true" className="h-3.5 w-3.5" />
            {t("a11y.test")}
          </Button>
          <div className="mt-3 border-t border-line pt-3 dark:border-white/10">
            <Switch
              checked={settings.systemNotifications}
              onChange={async (checked) => {
                if (checked) {
                  await requestSystemNotifications();
                } else {
                  setSettings({ systemNotifications: false });
                }
              }}
              label={t("a11y.systemNotifications")}
              description={t("a11y.systemHint")}
            />
          </div>
        </div>

        <InlineNotice tone="info">{t("a11y.note")}</InlineNotice>
        <div className="flex items-center gap-2 text-[0.65rem] text-muted dark:text-slate-400">
          <MousePointer2 aria-hidden="true" className="h-3.5 w-3.5" />
          {t("a11y.keyboard")}
        </div>
        <div className="flex items-center gap-2 text-[0.65rem] text-muted dark:text-slate-400">
          <Contrast aria-hidden="true" className="h-3.5 w-3.5" />
          {t("a11y.visual")}
        </div>
        <div className="flex items-center gap-2 text-[0.65rem] text-muted dark:text-slate-400">
          {settings.soundAlerts ? (
            <Volume2 aria-hidden="true" className="h-3.5 w-3.5" />
          ) : (
            <VolumeX aria-hidden="true" className="h-3.5 w-3.5" />
          )}
          {t("a11y.alertsHint")}
        </div>
        <div className="flex items-center gap-2 text-[0.65rem] text-muted dark:text-slate-500">
          <Accessibility aria-hidden="true" className="h-3.5 w-3.5" />
          {t("a11y.version")}
        </div>
      </div>
    </Modal>
  );
}
