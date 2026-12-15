import { useEffect, useState } from 'react';
import {
  Clapperboard,
  Download,
  Moon,
  Palette,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { ArenaSettings, BalanceMode, StageBackdrop, StageSpeed } from '../types/warvel';
import { playResolveChime } from '../engine/matchupEngine';

interface SettingsModalProps {
  open: boolean;
  settings: ArenaSettings;
  balanceMode: BalanceMode;
  historyCount: number;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<ArenaSettings>) => void;
  onChangeBalanceMode: (mode: BalanceMode) => void;
  onResetDefaults: () => void;
  onExportCsv: () => void;
  onClearHistory: () => void;
}

function SettingSwitchRow({
  id,
  label,
  description,
  checked,
  disabled,
  onToggle,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 first:pt-1 last:pb-1">
      <div className="min-w-0 flex flex-col gap-0.5">
        <label
          htmlFor={id}
          className="text-sm font-semibold text-[#131b18] dark:text-[#f2efe9] cursor-pointer"
        >
          {label}
        </label>
        <p className="text-xs text-[#43534d] dark:text-[#c0cbc6] leading-relaxed">
          {description}
        </p>
      </div>

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={onToggle}
        className={`min-h-[38px] min-w-[78px] px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
          checked
            ? 'border-[#1b4b36] bg-[#28664b] text-white dark:bg-[#36986d] dark:border-[#36986d] dark:text-[#0e1613]'
            : 'border-[#cfd9d4] dark:border-[#293832] bg-[#eef2f0] dark:bg-[#1e2c27] text-[#43534d] dark:text-[#c0cbc6]'
        }`}
      >
        <span>{checked ? 'On' : 'Off'}</span>
      </button>
    </div>
  );
}

export function SettingsModal({
  open,
  settings,
  balanceMode,
  historyCount,
  onClose,
  onUpdateSettings,
  onChangeBalanceMode,
  onResetDefaults,
  onExportCsv,
  onClearHistory,
}: SettingsModalProps) {
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmClearHistory(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const backdropOptions: Array<{ id: StageBackdrop; label: string }> = [
    { id: 'auto', label: 'Arena Auto' },
    { id: 'emerald', label: 'Emerald' },
    { id: 'obsidian', label: 'Obsidian' },
    { id: 'crimson', label: 'Crimson' },
  ];

  const speedOptions: StageSpeed[] = [0.5, 1, 2];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0b110f]/70 backdrop-blur-xs"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="w-full max-w-[680px] max-h-[88vh] flex flex-col rounded-2xl border border-[#cfd9d4] dark:border-[#293832] bg-[#ffffff] dark:bg-[#16221e] text-[#131b18] dark:text-[#f2efe9] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#cfd9d4] dark:border-[#293832] flex items-center justify-between gap-4 bg-[#e3eae6] dark:bg-[#1e2c27]">
          <div className="flex items-center gap-3 min-w-0">
            <SlidersHorizontal className="w-4 h-4 text-[#28664b] dark:text-[#36986d] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2
                id="settings-modal-title"
                className="font-headline font-bold text-lg text-[#131b18] dark:text-[#f2efe9] leading-tight"
              >
                Arena Settings
              </h2>
              <p className="text-xs text-[#43534d] dark:text-[#c0cbc6] truncate">
                Sound effects, color theme, ultimate cutscenes, and match preferences
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="min-h-[40px] min-w-[40px] px-2.5 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#ffffff] dark:bg-[#16221e] text-[#131b18] dark:text-[#f2efe9] inline-flex items-center justify-center hover:bg-[#eef2f0] dark:hover:bg-[#253630] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="px-6 py-5 overflow-y-auto flex flex-col gap-6">
          {/* Section 1: Sound & Audio */}
          <section aria-labelledby="settings-audio-heading" className="flex flex-col gap-2">
            <div className="flex items-center gap-2 pb-2 border-b border-[#cfd9d4] dark:border-[#293832]">
              {settings.soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#28664b] dark:text-[#36986d]" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#64756f] dark:text-[#8ea098]" aria-hidden="true" />
              )}
              <h3
                id="settings-audio-heading"
                className="font-headline font-bold text-sm uppercase tracking-wider text-[#28664b] dark:text-[#36986d]"
              >
                Sound &amp; Audio
              </h3>
            </div>

            <div className="flex flex-col divide-y divide-[#cfd9d4]/70 dark:divide-[#293832]/80">
              <SettingSwitchRow
                id="setting-master-sound"
                label="Master Sound"
                description="Enable synthesized wheel ticks, victory chimes, and arena audio cues."
                checked={settings.soundEnabled}
                onToggle={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
              />

              <div className="py-3 flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0 flex flex-col gap-0.5">
                  <label
                    htmlFor="setting-volume"
                    className="text-sm font-semibold text-[#131b18] dark:text-[#f2efe9]"
                  >
                    Sound Volume
                  </label>
                  <p className="text-xs text-[#43534d] dark:text-[#c0cbc6]">
                    Adjust master volume level across wheel spins and battle FX.
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <input
                    id="setting-volume"
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    disabled={!settings.soundEnabled}
                    value={settings.soundVolume}
                    onChange={(e) =>
                      onUpdateSettings({ soundVolume: Number(e.target.value) })
                    }
                    className="w-28 sm:w-36 accent-[#28664b] dark:accent-[#36986d] cursor-pointer disabled:opacity-40"
                  />
                  <span className="font-mono-label text-xs font-semibold tabular-nums w-10 text-right text-[#131b18] dark:text-[#f2efe9]">
                    {settings.soundEnabled ? `${settings.soundVolume}%` : 'Mute'}
                  </span>
                  <button
                    type="button"
                    disabled={!settings.soundEnabled || settings.soundVolume === 0}
                    onClick={() => playResolveChime(true, settings.soundVolume)}
                    className="min-h-[36px] px-3 py-1 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#eef2f0] dark:bg-[#1e2c27] text-xs font-semibold text-[#131b18] dark:text-[#f2efe9] hover:bg-[#e3eae6] dark:hover:bg-[#253630] transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap"
                  >
                    Test
                  </button>
                </div>
              </div>

              <SettingSwitchRow
                id="setting-combat-sfx"
                label="Combat Strike &amp; Ultimate SFX"
                description="Play impact, guard block, healing, and ultimate surge sounds during animated fights."
                checked={settings.combatSfxEnabled}
                disabled={!settings.soundEnabled}
                onToggle={() =>
                  onUpdateSettings({ combatSfxEnabled: !settings.combatSfxEnabled })
                }
              />
            </div>
          </section>

          {/* Section 2: Theme & Stage Visuals */}
          <section aria-labelledby="settings-theme-heading" className="flex flex-col gap-2">
            <div className="flex items-center gap-2 pb-2 border-b border-[#cfd9d4] dark:border-[#293832]">
              <Palette className="w-4 h-4 text-[#8c5e14] dark:text-[#dfa53a]" aria-hidden="true" />
              <h3
                id="settings-theme-heading"
                className="font-headline font-bold text-sm uppercase tracking-wider text-[#8c5e14] dark:text-[#dfa53a]"
              >
                Theme &amp; Visuals
              </h3>
            </div>

            <div className="flex flex-col divide-y divide-[#cfd9d4]/70 dark:divide-[#293832]/80">
              <div className="py-3 first:pt-1 flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0 flex flex-col gap-0.5">
                  <span className="text-sm font-semibold text-[#131b18] dark:text-[#f2efe9]">
                    Interface Color Theme
                  </span>
                  <p className="text-xs text-[#43534d] dark:text-[#c0cbc6]">
                    Switch between Dark Tabletop and Light Editorial surfaces.
                  </p>
                </div>

                <div
                  className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#e3eae6] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832]"
                  role="group"
                  aria-label="Interface color theme"
                >
                  <button
                    type="button"
                    aria-pressed={settings.isDark}
                    onClick={() => onUpdateSettings({ isDark: true })}
                    className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      settings.isDark
                        ? 'bg-[#ffffff] dark:bg-[#16221e] text-[#131b18] dark:text-[#f2efe9] shadow-sm'
                        : 'text-[#43534d] dark:text-[#c0cbc6]'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5 text-[#5398db]" aria-hidden="true" />
                    Dark Tabletop
                  </button>
                  <button
                    type="button"
                    aria-pressed={!settings.isDark}
                    onClick={() => onUpdateSettings({ isDark: false })}
                    className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      !settings.isDark
                        ? 'bg-[#ffffff] dark:bg-[#16221e] text-[#131b18] dark:text-[#f2efe9] shadow-sm'
                        : 'text-[#43534d] dark:text-[#c0cbc6]'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5 text-[#8c5e14]" aria-hidden="true" />
                    Light Editorial
                  </button>
                </div>
              </div>

              <div className="py-3 flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0 flex flex-col gap-0.5">
                  <span className="text-sm font-semibold text-[#131b18] dark:text-[#f2efe9]">
                    Fight Stage Backdrop
                  </span>
                  <p className="text-xs text-[#43534d] dark:text-[#c0cbc6]">
                    Match the canvas backdrop to the rolled arena condition or lock a fixed palette.
                  </p>
                </div>

                <div
                  className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#e3eae6] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832]"
                  role="group"
                  aria-label="Fight stage backdrop theme"
                >
                  {backdropOptions.map((opt) => {
                    const active = settings.stageBackdrop === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onUpdateSettings({ stageBackdrop: opt.id })}
                        className={`min-h-[32px] px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#ffffff] dark:bg-[#16221e] text-[#131b18] dark:text-[#f2efe9] shadow-sm'
                            : 'text-[#43534d] dark:text-[#c0cbc6]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <SettingSwitchRow
                id="setting-screen-shake"
                label="Screen Shake &amp; Impact Zoom"
                description="Enable camera shake, impact flash, and zoom punch on critical hits and ultimates."
                checked={settings.screenShakeEnabled}
                onToggle={() =>
                  onUpdateSettings({ screenShakeEnabled: !settings.screenShakeEnabled })
                }
              />

              <SettingSwitchRow
                id="setting-floating-damage"
                label="Floating Damage Numbers"
                description="Show damage percentages, crit labels, and healing popups over fighters."
                checked={settings.showFloatingDamage}
                onToggle={() =>
                  onUpdateSettings({ showFloatingDamage: !settings.showFloatingDamage })
                }
              />
            </div>
          </section>

          {/* Section 3: Cutscenes & Playback */}
          <section aria-labelledby="settings-cutscene-heading" className="flex flex-col gap-2">
            <div className="flex items-center gap-2 pb-2 border-b border-[#cfd9d4] dark:border-[#293832]">
              <Clapperboard className="w-4 h-4 text-[#a42c2d] dark:text-[#e05656]" aria-hidden="true" />
              <h3
                id="settings-cutscene-heading"
                className="font-headline font-bold text-sm uppercase tracking-wider text-[#a42c2d] dark:text-[#e05656]"
              >
                Cutscenes &amp; Playback
              </h3>
            </div>

            <div className="flex flex-col divide-y divide-[#cfd9d4]/70 dark:divide-[#293832]/80">
              <SettingSwitchRow
                id="setting-cutscenes"
                label="Ultimate Cutscenes"
                description="Display the dramatic full-stage cutscene banner when an Ultimate triggers. Turn off to play ultimates directly without pausing."
                checked={settings.cutscenesEnabled}
                onToggle={() =>
                  onUpdateSettings({ cutscenesEnabled: !settings.cutscenesEnabled })
                }
              />

              <div className="py-3 flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0 flex flex-col gap-0.5">
                  <span className="text-sm font-semibold text-[#131b18] dark:text-[#f2efe9]">
                    Default Fight Animation Speed
                  </span>
                  <p className="text-xs text-[#43534d] dark:text-[#c0cbc6]">
                    Set the default playback tempo for the Animated Fight Stage.
                  </p>
                </div>

                <div
                  className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#e3eae6] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832]"
                  role="group"
                  aria-label="Default fight animation speed"
                >
                  {speedOptions.map((spd) => {
                    const active = settings.defaultSpeed === spd;
                    return (
                      <button
                        key={spd}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onUpdateSettings({ defaultSpeed: spd })}
                        className={`min-h-[32px] px-3 py-1 rounded-md text-xs font-mono-label font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#ffffff] dark:bg-[#16221e] text-[#131b18] dark:text-[#f2efe9] shadow-sm'
                            : 'text-[#43534d] dark:text-[#c0cbc6]'
                        }`}
                      >
                        {spd}x
                      </button>
                    );
                  })}
                </div>
              </div>

              <SettingSwitchRow
                id="setting-fast-mode"
                label="Instant Match Resolution"
                description="Skip wheel spin and 4-phase reveal timers so duel results resolve immediately."
                checked={settings.fastMode}
                onToggle={() => onUpdateSettings({ fastMode: !settings.fastMode })}
              />
            </div>
          </section>

          {/* Section 4: Match Rules & Data */}
          <section aria-labelledby="settings-rules-heading" className="flex flex-col gap-2">
            <div className="flex items-center gap-2 pb-2 border-b border-[#cfd9d4] dark:border-[#293832]">
              <h3
                id="settings-rules-heading"
                className="font-headline font-bold text-sm uppercase tracking-wider text-[#1e5274] dark:text-[#5398db]"
              >
                Match Rules &amp; Data
              </h3>
            </div>

            <div className="flex flex-col divide-y divide-[#cfd9d4]/70 dark:divide-[#293832]/80">
              <div className="py-3 first:pt-1 flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0 flex flex-col gap-0.5">
                  <span className="text-sm font-semibold text-[#131b18] dark:text-[#f2efe9]">
                    Battle Balance Ruleset
                  </span>
                  <p className="text-xs text-[#43534d] dark:text-[#c0cbc6]">
                    Lore Canon uses canonical powers; Balanced Fight equalizes stats and kits.
                  </p>
                </div>

                <div
                  className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#e3eae6] dark:bg-[#1e2c27] border border-[#cfd9d4] dark:border-[#293832]"
                  role="group"
                  aria-label="Battle balance ruleset"
                >
                  <button
                    type="button"
                    aria-pressed={balanceMode === 'lore'}
                    onClick={() => onChangeBalanceMode('lore')}
                    className={`min-h-[32px] px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                      balanceMode === 'lore'
                        ? 'bg-[#28664b] text-white dark:bg-[#36986d] dark:text-[#0e1613]'
                        : 'text-[#43534d] dark:text-[#c0cbc6]'
                    }`}
                  >
                    Lore Canon
                  </button>
                  <button
                    type="button"
                    aria-pressed={balanceMode === 'balanced'}
                    onClick={() => onChangeBalanceMode('balanced')}
                    className={`min-h-[32px] px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                      balanceMode === 'balanced'
                        ? 'bg-[#8c5e14] text-white dark:bg-[#dfa53a] dark:text-[#0e1613]'
                        : 'text-[#43534d] dark:text-[#c0cbc6]'
                    }`}
                  >
                    Balanced Fight
                  </button>
                </div>
              </div>

              <SettingSwitchRow
                id="setting-mirror"
                label="Allow Mirror Matchups (1v1)"
                description="Allow Fate Wheels to select the same character in both Corner A and Corner B."
                checked={settings.allowMirror}
                onToggle={() => onUpdateSettings({ allowMirror: !settings.allowMirror })}
              />

              <div className="pt-4 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={historyCount === 0}
                    onClick={onExportCsv}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#eef2f0] dark:bg-[#1e2c27] text-xs font-semibold text-[#131b18] dark:text-[#f2efe9] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    Export Log ({historyCount})
                  </button>

                  {confirmClearHistory ? (
                    <button
                      type="button"
                      onClick={() => {
                        onClearHistory();
                        setConfirmClearHistory(false);
                      }}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#a42c2d] bg-[#a42c2d] text-white dark:bg-[#e05656] dark:border-[#e05656] dark:text-[#0e1613] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Confirm Clear ({historyCount})
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={historyCount === 0}
                      onClick={() => setConfirmClearHistory(true)}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#e3bcbc] dark:border-[#e05656]/40 bg-[#fbf0f0] dark:bg-[#e05656]/10 text-xs font-semibold text-[#7a1e1f] dark:text-[#f28585] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Clear History
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onResetDefaults}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#cfd9d4] dark:border-[#293832] bg-[#ffffff] dark:bg-[#16221e] text-xs font-semibold text-[#43534d] dark:text-[#c0cbc6] hover:text-[#131b18] dark:hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Reset Settings
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#cfd9d4] dark:border-[#293832] bg-[#e3eae6] dark:bg-[#1e2c27] flex items-center justify-between gap-4">
          <span className="text-xs text-[#43534d] dark:text-[#c0cbc6]">
            Settings save automatically to this browser.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 py-2 rounded-lg border border-[#1b4b36] bg-[#28664b] dark:bg-[#36986d] dark:border-[#36986d] text-white dark:text-[#0e1613] text-xs font-semibold cursor-pointer hover:opacity-90 transition-opacity"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
