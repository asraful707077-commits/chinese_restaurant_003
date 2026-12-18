import { useState } from 'react';
import { Palette, RotateCcw, Send } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { ThemePaletteConfig, ThemePeriod, WebsiteConfigContent, WebsiteConfigStore } from '../../types';
import { BTN_PRIMARY, BTN_SECONDARY, CARD_CLS, INPUT_CLS } from './adminShared';

interface Props {
  mode:
    | 'design-palette'
    | 'design-typography'
    | 'design-themes'
    | 'design-morning'
    | 'design-afternoon'
    | 'design-evening'
    | 'design-night'
    | 'design-shapes'
    | 'design-buttons'
    | 'design-cards'
    | 'design-animations'
    | 'design-layout';
  cms: WebsiteConfigStore;
  onCmsUpdated: (next: WebsiteConfigStore) => void;
  notify: (msg: string) => void;
}

const PRESETS: { name: string; morning: Partial<ThemePaletteConfig>; night: Partial<ThemePaletteConfig> }[] = [
  {
    name: 'Celadon & Hearth (Default)',
    morning: { bg: '#F5F4EE', surface: '#EAE8DF', accent: '#275849', secondary: '#BA7752' },
    night: { bg: '#0C1417', surface: '#131F24', accent: '#52A48E', secondary: '#CCA66B' },
  },
  {
    name: 'Jade & Terracotta',
    morning: { bg: '#F4F1EA', surface: '#E8E2D5', accent: '#1F6A58', secondary: '#C45B3B' },
    night: { bg: '#0D1715', surface: '#162421', accent: '#4EB092', secondary: '#E07C56' },
  },
  {
    name: 'Midnight Navy & Copper',
    morning: { bg: '#F3F4F6', surface: '#E5E7EB', accent: '#1E3A5F', secondary: '#C26D4A' },
    night: { bg: '#0B1220', surface: '#131E33', accent: '#60A5FA', secondary: '#E39A6F' },
  },
  {
    name: 'Plum & Antique Gold',
    morning: { bg: '#F7F2F4', surface: '#EDE3E8', accent: '#6B2D46', secondary: '#B08A4E' },
    night: { bg: '#1A1116', surface: '#261820', accent: '#D08FA2', secondary: '#D4B274' },
  },
];

export function AdminDesignCenter({ mode, cms, onCmsUpdated, notify }: Props) {
  const [design, setDesign] = useState<WebsiteConfigContent['design']>(() => structuredClone(cms.draft.design));
  const [saving, setSaving] = useState(false);
  const [activePeriod, setActivePeriod] = useState<ThemePeriod>(
    mode === 'design-afternoon'
      ? 'afternoon'
      : mode === 'design-evening'
      ? 'evening'
      : mode === 'design-night'
      ? 'night'
      : 'morning'
  );

  const selectedPeriod: ThemePeriod =
    mode === 'design-morning'
      ? 'morning'
      : mode === 'design-afternoon'
      ? 'afternoon'
      : mode === 'design-evening'
      ? 'evening'
      : mode === 'design-night'
      ? 'night'
      : activePeriod;

  const publishDesign = async () => {
    setSaving(true);
    try {
      const res = await apiRequest<{ websiteConfig: WebsiteConfigStore }>('/api/admin/design/publish', {
        method: 'PUT',
        body: JSON.stringify({ design }),
      });
      onCmsUpdated(res.websiteConfig);
      notify('Design & themes published live to customer website!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to publish design.');
    } finally {
      setSaving(false);
    }
  };

  const resetDefaults = async () => {
    try {
      const res = await apiRequest<{ websiteConfig: WebsiteConfigStore }>('/api/admin/design/reset', {
        method: 'POST',
      });
      onCmsUpdated(res.websiteConfig);
      setDesign(structuredClone(res.websiteConfig.draft.design));
      notify('Design reset to defaults. Click Publish Live to apply.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Reset failed.');
    }
  };

  const updateThemeField = <K extends keyof ThemePaletteConfig>(period: ThemePeriod, key: K, val: ThemePaletteConfig[K]) => {
    setDesign({
      ...design,
      themes: {
        ...design.themes,
        [period]: { ...design.themes[period], [key]: val },
      },
    });
  };

  const currentPalette = design.themes[selectedPeriod];

  return (
    <div className="space-y-5">
      <div className={`${CARD_CLS} p-4 flex flex-wrap items-center justify-between gap-3`}>
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-emerald-700" />
          <span className="text-sm font-semibold">Design & Appearance Control Center</span>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={resetDefaults} className={BTN_SECONDARY}>
            <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
          </button>
          <button type="button" disabled={saving} onClick={publishDesign} className={BTN_PRIMARY}>
            <Send className="w-3.5 h-3.5" /> Save & Publish Live
          </button>
        </div>
      </div>

      {/* Presets */}
      {mode === 'design-palette' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => {
                setDesign({
                  ...design,
                  themes: {
                    ...design.themes,
                    morning: { ...design.themes.morning, ...p.morning },
                    night: { ...design.themes.night, ...p.night },
                  },
                });
                notify(`Applied preset "${p.name}". Click Publish Live to update storefront.`);
              }}
              className={`${CARD_CLS} p-4 text-left hover:border-emerald-500 transition-colors cursor-pointer space-y-3`}
            >
              <p className="text-xs font-semibold">{p.name}</p>
              <div className="flex items-center gap-2">
                {[p.morning.bg, p.morning.accent, p.morning.secondary, p.night.bg, p.night.accent].map((hex, i) => (
                  <span key={i} className="w-7 h-7 rounded-full border border-slate-200 dark:border-slate-700" style={{ backgroundColor: hex }} />
                ))}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Typography & Component Appearance Editor */}
      {(mode === 'design-typography' ||
        mode === 'design-shapes' ||
        mode === 'design-buttons' ||
        mode === 'design-cards' ||
        mode === 'design-animations' ||
        mode === 'design-layout') && (
        <div className={`${CARD_CLS} p-6 grid grid-cols-1 md:grid-cols-2 gap-4`}>
          <label className="text-xs space-y-1">
            <span className="text-slate-500">Display Font</span>
            <select
              value={design.typography.displayFont}
              onChange={(e) => setDesign({ ...design, typography: { ...design.typography, displayFont: e.target.value as WebsiteConfigContent['design']['typography']['displayFont'] } })}
              className={INPUT_CLS}
            >
              <option value="Cormorant Garamond">Cormorant Garamond</option>
              <option value="Playfair Display">Playfair Display</option>
              <option value="Newsreader">Newsreader</option>
            </select>
          </label>
          <label className="text-xs space-y-1">
            <span className="text-slate-500">Body Font</span>
            <select
              value={design.typography.bodyFont}
              onChange={(e) => setDesign({ ...design, typography: { ...design.typography, bodyFont: e.target.value as WebsiteConfigContent['design']['typography']['bodyFont'] } })}
              className={INPUT_CLS}
            >
              <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
              <option value="DM Sans">DM Sans</option>
              <option value="Manrope">Manrope</option>
            </select>
          </label>
          <label className="text-xs space-y-1">
            <span className="text-slate-500">Card Style (No Arches / Semicircles)</span>
            <select
              value={design.components.cardVariant}
              onChange={(e) => setDesign({ ...design, components: { ...design.components, cardVariant: e.target.value as 'circular' | 'soft_rounded' | 'organic' } })}
              className={INPUT_CLS}
            >
              <option value="circular">Circular-First</option>
              <option value="soft_rounded">Soft Rounded</option>
              <option value="organic">Organic Pebble / Vessel</option>
            </select>
          </label>
          <label className="text-xs space-y-1">
            <span className="text-slate-500">Button Shape</span>
            <select
              value={design.components.buttonShape}
              onChange={(e) => setDesign({ ...design, components: { ...design.components, buttonShape: e.target.value as 'pill' | 'rounded' } })}
              className={INPUT_CLS}
            >
              <option value="pill">Full Capsule / Pill</option>
              <option value="rounded">Soft Rounded</option>
            </select>
          </label>
          <label className="text-xs space-y-1">
            <span className="text-slate-500">Card Shadow Depth</span>
            <select
              value={design.components.cardShadow}
              onChange={(e) => setDesign({ ...design, components: { ...design.components, cardShadow: e.target.value as 'subtle' | 'elevated' | 'flat' } })}
              className={INPUT_CLS}
            >
              <option value="subtle">Subtle Editorial</option>
              <option value="elevated">Elevated</option>
              <option value="flat">Flat Hairline</option>
            </select>
          </label>
          <label className="text-xs space-y-1">
            <span className="text-slate-500">Hover Animation</span>
            <select
              value={design.components.hoverAnimation}
              onChange={(e) => setDesign({ ...design, components: { ...design.components, hoverAnimation: e.target.value as 'lift' | 'scale' | 'none' } })}
              className={INPUT_CLS}
            >
              <option value="scale">Smooth Scale</option>
              <option value="lift">Gentle Lift</option>
              <option value="none">None</option>
            </select>
          </label>
          <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={design.components.showDecorativeRings}
              onChange={(e) => setDesign({ ...design, components: { ...design.components, showDecorativeRings: e.target.checked } })}
            />
            Show full concentric decorative rings on storefront
          </label>
        </div>
      )}

      {/* Time-Based Theme Schedule & Independent 4-Theme Palette Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className={`lg:col-span-8 ${CARD_CLS} p-6 space-y-5`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(['morning', 'afternoon', 'evening', 'night'] as ThemePeriod[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setActivePeriod(p)}
                  className={`h-8 px-4 rounded-full text-xs font-medium capitalize cursor-pointer ${
                    selectedPeriod === p
                      ? 'bg-emerald-700 text-white'
                      : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <select
              value={design.themeSchedule.manualOverride}
              onChange={(e) => setDesign({ ...design, themeSchedule: { ...design.themeSchedule, manualOverride: e.target.value as 'none' | ThemePeriod } })}
              className="h-8 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            >
              <option value="none">Auto-Detect by Local Clock</option>
              <option value="morning">Force Morning Theme</option>
              <option value="afternoon">Force Afternoon Theme</option>
              <option value="evening">Force Evening Theme</option>
              <option value="night">Force Night Theme</option>
            </select>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {(
              [
                ['bg', 'Background'],
                ['surface', 'Surface'],
                ['elevated', 'Card Elevated'],
                ['ink', 'Primary Ink'],
                ['muted', 'Muted Text'],
                ['border', 'Border'],
                ['accent', 'Accent / Primary'],
                ['accentHover', 'Accent Hover'],
                ['accentInk', 'Accent Text'],
                ['secondary', 'Secondary Tone'],
              ] as [keyof ThemePaletteConfig, string][]
            ).map(([key, label]) => (
              <label key={key} className="text-xs space-y-1">
                <span className="text-slate-500">{label}</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={String(currentPalette[key])}
                    onChange={(e) => updateThemeField(selectedPeriod, key, e.target.value)}
                    className="w-9 h-9 rounded-lg border border-slate-300 cursor-pointer shrink-0 p-0.5 bg-transparent"
                  />
                  <input
                    value={String(currentPalette[key])}
                    onChange={(e) => updateThemeField(selectedPeriod, key, e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>
              </label>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <label className="text-xs space-y-1">
              <span className="text-slate-500">Morning Hour</span>
              <input type="number" min={0} max={23} value={design.themeSchedule.morningStart} onChange={(e) => setDesign({ ...design, themeSchedule: { ...design.themeSchedule, morningStart: Number(e.target.value) } })} className={INPUT_CLS} />
            </label>
            <label className="text-xs space-y-1">
              <span className="text-slate-500">Afternoon Hour</span>
              <input type="number" min={0} max={23} value={design.themeSchedule.afternoonStart} onChange={(e) => setDesign({ ...design, themeSchedule: { ...design.themeSchedule, afternoonStart: Number(e.target.value) } })} className={INPUT_CLS} />
            </label>
            <label className="text-xs space-y-1">
              <span className="text-slate-500">Evening Hour</span>
              <input type="number" min={0} max={23} value={design.themeSchedule.eveningStart} onChange={(e) => setDesign({ ...design, themeSchedule: { ...design.themeSchedule, eveningStart: Number(e.target.value) } })} className={INPUT_CLS} />
            </label>
            <label className="text-xs space-y-1">
              <span className="text-slate-500">Night Hour</span>
              <input type="number" min={0} max={23} value={design.themeSchedule.nightStart} onChange={(e) => setDesign({ ...design, themeSchedule: { ...design.themeSchedule, nightStart: Number(e.target.value) } })} className={INPUT_CLS} />
            </label>
          </div>
        </div>

        {/* Live Theme Preview Card */}
        <div
          className="lg:col-span-4 rounded-3xl p-6 border flex flex-col justify-between gap-5"
          style={{
            backgroundColor: currentPalette.bg,
            borderColor: currentPalette.border,
            color: currentPalette.ink,
          }}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-widest" style={{ color: currentPalette.muted }}>
                Live {currentPalette.label} Preview
              </span>
              <span className="w-8 h-8 rounded-full border-2" style={{ backgroundColor: currentPalette.accent, borderColor: currentPalette.elevated }} />
            </div>
            <h3 className="font-display text-3xl font-medium leading-tight">
              Still Water, Living Fire.
            </h3>
            <p className="text-xs leading-relaxed" style={{ color: currentPalette.muted }}>
              {currentPalette.edition} palette previewing card surface, typography contrast, and full circular dish accent.
            </p>
          </div>
          <div className="p-4 rounded-2xl border flex items-center gap-3" style={{ backgroundColor: currentPalette.elevated, borderColor: currentPalette.border }}>
            <div className="w-12 h-12 rounded-full shrink-0" style={{ backgroundColor: currentPalette.secondary }} />
            <div className="min-w-0">
              <p className="font-display text-lg leading-tight">Peking Duck</p>
              <p className="text-[11px]" style={{ color: currentPalette.muted }}>21-Day Cedar Aged · $98</p>
            </div>
          </div>
          <span
            className="inline-flex items-center justify-center h-10 px-5 text-xs font-semibold"
            style={{
              backgroundColor: currentPalette.accent,
              color: currentPalette.accentInk,
              borderRadius: design.components.buttonShape === 'pill' ? '9999px' : '14px',
            }}
          >
            Explore the Menu
          </span>
        </div>
      </div>
    </div>
  );
}
