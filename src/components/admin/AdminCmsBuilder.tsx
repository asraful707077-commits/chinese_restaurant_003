import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  History,
  ImagePlus,
  Plus,
  RotateCcw,
  Save,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type {
  CmsPageConfig,
  HomepageSectionConfig,
  MediaAssetRecord,
  WebsiteConfigContent,
  WebsiteConfigStore,
} from '../../types';
import { BTN_PRIMARY, BTN_SECONDARY, CARD_CLS, INPUT_CLS } from './adminShared';

interface Props {
  mode:
    | 'cms-homepage'
    | 'cms-header'
    | 'cms-hero'
    | 'cms-pages'
    | 'cms-sections'
    | 'cms-showcase'
    | 'cms-gallery'
    | 'cms-testimonials'
    | 'cms-footer'
    | 'cms-popup'
    | 'cms-seo'
    | 'cms-media';
  cms: WebsiteConfigStore;
  media: MediaAssetRecord[];
  onCmsUpdated: (next: WebsiteConfigStore) => void;
  onMediaRefresh: () => Promise<void>;
  notify: (msg: string) => void;
}

const SECTION_TYPES: HomepageSectionConfig['type'][] = [
  'hero',
  'atmosphere',
  'signature',
  'radial_philosophy',
  'promo_banner',
  'menu_explorer',
  'experiences',
  'gallery',
  'testimonials',
  'reservations',
  'newsletter',
  'contact',
];

export function AdminCmsBuilder({ mode, cms, media, onCmsUpdated, onMediaRefresh, notify }: Props) {
  const [draft, setDraft] = useState<WebsiteConfigContent>(() => structuredClone(cms.draft));
  const [publishLabel, setPublishLabel] = useState('');
  const [scheduledAt, setScheduledAt] = useState(cms.scheduledPublishAt || '');
  const [saving, setSaving] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [editingSecId, setEditingSecId] = useState<string | null>(null);
  const [selectedPageId, setSelectedPageId] = useState<string>(draft.pages[0]?.id || '');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [newPageTitle, setNewPageTitle] = useState('');
  const [uploading, setUploading] = useState(false);

  const saveDraft = async (nextContent: WebsiteConfigContent = draft) => {
    setSaving(true);
    try {
      const res = await apiRequest<{ websiteConfig: WebsiteConfigStore }>('/api/admin/cms/draft', {
        method: 'PUT',
        body: JSON.stringify({ content: nextContent, scheduledPublishAt: scheduledAt || undefined }),
      });
      onCmsUpdated(res.websiteConfig);
      notify('Draft saved.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save draft.');
    } finally {
      setSaving(false);
    }
  };

  const publishLive = async () => {
    setSaving(true);
    try {
      await apiRequest('/api/admin/cms/draft', {
        method: 'PUT',
        body: JSON.stringify({ content: draft }),
      });
      const res = await apiRequest<{ websiteConfig: WebsiteConfigStore }>('/api/admin/cms/publish', {
        method: 'POST',
        body: JSON.stringify({ label: publishLabel.trim() || 'Live Storefront Update' }),
      });
      onCmsUpdated(res.websiteConfig);
      setPublishLabel('');
      notify('Published live to customer storefront!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Publish failed.');
    } finally {
      setSaving(false);
    }
  };

  const restoreVersion = async (versionId: string) => {
    try {
      const res = await apiRequest<{ websiteConfig: WebsiteConfigStore }>(`/api/admin/cms/restore/${versionId}`, {
        method: 'POST',
      });
      onCmsUpdated(res.websiteConfig);
      setDraft(structuredClone(res.websiteConfig.draft));
      setVersionsOpen(false);
      notify('Restored version and published live.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Restore failed.');
    }
  };

  const uploadMediaFile = (file: File) => {
    setUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        await apiRequest('/api/admin/media', {
          method: 'POST',
          body: JSON.stringify({ title: file.name.replace(/\.[^.]+$/, ''), dataUrl: reader.result, folder: 'banners' }),
        });
        await onMediaRefresh();
        notify('Image uploaded to Media Library.');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Upload failed.');
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const moveSection = (from: number, to: number) => {
    if (to < 0 || to >= draft.homepageSections.length || from === to) return;
    const copy = [...draft.homepageSections];
    const [moved] = copy.splice(from, 1);
    copy.splice(to, 0, moved);
    setDraft({ ...draft, homepageSections: copy });
  };

  const addSection = (type: HomepageSectionConfig['type'] = 'promo_banner') => {
    const newSec: HomepageSectionConfig = {
      id: `sec-${Date.now()}`,
      type,
      title: `New ${type.replace(/_/g, ' ')} Section`,
      subtitle: 'Featured Update',
      body: 'Edit this description from the Homepage Builder.',
      ctaText: 'Explore Menu',
      ctaHref: '#menu',
      backgroundStyle: 'default',
      layoutVariant: 'circular',
      visible: true,
    };
    setDraft({ ...draft, homepageSections: [...draft.homepageSections, newSec] });
    setEditingSecId(newSec.id);
  };

  const duplicateSection = (sec: HomepageSectionConfig) => {
    const clone: HomepageSectionConfig = { ...sec, id: `sec-${Date.now()}`, title: `${sec.title} (Copy)` };
    setDraft({ ...draft, homepageSections: [...draft.homepageSections, clone] });
  };

  const Toolbar = (
    <div className={`${CARD_CLS} p-4 flex flex-wrap items-center justify-between gap-3`}>
      <div className="text-xs text-slate-500">
        <span className="font-semibold text-slate-900 dark:text-slate-100">Website CMS</span>
        <span className="mx-2">·</span>
        Last published: {new Date(cms.lastPublishedAt).toLocaleString()}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={publishLabel}
          onChange={(e) => setPublishLabel(e.target.value)}
          placeholder="Release note (optional)"
          className="h-9 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs w-44"
        />
        <button type="button" onClick={() => setPreviewOpen(true)} className={BTN_SECONDARY}>
          <Eye className="w-3.5 h-3.5" /> Preview
        </button>
        <button type="button" onClick={() => setVersionsOpen(true)} className={BTN_SECONDARY}>
          <History className="w-3.5 h-3.5" /> Versions ({cms.versions.length})
        </button>
        <button type="button" disabled={saving} onClick={() => saveDraft()} className={BTN_SECONDARY}>
          <Save className="w-3.5 h-3.5" /> Save Draft
        </button>
        <button type="button" disabled={saving} onClick={publishLive} className={BTN_PRIMARY}>
          <Send className="w-3.5 h-3.5" /> Publish Live
        </button>
      </div>
    </div>
  );

  // Media Library
  if (mode === 'cms-media') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Media Library</h2>
            <p className="text-xs text-slate-500">Upload and reuse images across menus, hero banners, pages, and gallery cards.</p>
          </div>
          <label className={BTN_PRIMARY}>
            <ImagePlus className="w-3.5 h-3.5" /> {uploading ? 'Uploading...' : 'Upload Image'}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) uploadMediaFile(file);
              }}
            />
          </label>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {media.map((m) => (
            <div key={m.id} className={`${CARD_CLS} overflow-hidden flex flex-col`}>
              <div className="aspect-[4/3] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <img src={m.url} alt={m.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              </div>
              <div className="p-3 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-medium truncate">{m.title}</p>
                  <p className="text-[10px] text-slate-400 uppercase">{m.folder}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(m.url);
                      notify('Image URL copied.');
                    }}
                    className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    title="Copy URL"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/admin/media/${m.id}`, { method: 'DELETE' });
                      await onMediaRefresh();
                    }}
                    className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Header & Navigation Manager
  if (mode === 'cms-header') {
    const h = draft.header;
    return (
      <div className="space-y-5">
        {Toolbar}
        <div className={`${CARD_CLS} p-6 space-y-4`}>
          <h2 className="text-base font-semibold">Header & Navigation Manager</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="text-xs space-y-1">
              <span className="text-slate-500">Brand Name</span>
              <input value={h.brandName} onChange={(e) => setDraft({ ...draft, header: { ...h, brandName: e.target.value } })} className={INPUT_CLS} />
            </label>
            <label className="text-xs space-y-1">
              <span className="text-slate-500">Tagline</span>
              <input value={h.tagline} onChange={(e) => setDraft({ ...draft, header: { ...h, tagline: e.target.value } })} className={INPUT_CLS} />
            </label>
            <label className="text-xs space-y-1">
              <span className="text-slate-500">Header CTA Label</span>
              <input value={h.ctaText} onChange={(e) => setDraft({ ...draft, header: { ...h, ctaText: e.target.value } })} className={INPUT_CLS} />
            </label>
            <label className="text-xs space-y-1">
              <span className="text-slate-500">Header CTA Target</span>
              <input value={h.ctaHref} onChange={(e) => setDraft({ ...draft, header: { ...h, ctaHref: e.target.value } })} className={INPUT_CLS} />
            </label>
          </div>
          <div className="flex gap-5 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={h.showHeader} onChange={(e) => setDraft({ ...draft, header: { ...h, showHeader: e.target.checked } })} />
              Header Visible
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={h.sticky} onChange={(e) => setDraft({ ...draft, header: { ...h, sticky: e.target.checked } })} />
              Sticky Floating Capsule Behavior
            </label>
          </div>
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Navigation Items</h3>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    header: {
                      ...h,
                      navItems: [...h.navItems, { id: `nav-${Date.now()}`, label: 'New Link', href: '#menu', type: 'section', visible: true }],
                    },
                  })
                }
                className={BTN_SECONDARY}
              >
                <Plus className="w-3.5 h-3.5" /> Add Link
              </button>
            </div>
            {h.navItems.map((item, idx) => (
              <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                <input
                  value={item.label}
                  onChange={(e) => {
                    const next = [...h.navItems];
                    next[idx] = { ...next[idx], label: e.target.value };
                    setDraft({ ...draft, header: { ...h, navItems: next } });
                  }}
                  className={`${INPUT_CLS} col-span-4`}
                />
                <input
                  value={item.href}
                  onChange={(e) => {
                    const next = [...h.navItems];
                    next[idx] = { ...next[idx], href: e.target.value };
                    setDraft({ ...draft, header: { ...h, navItems: next } });
                  }}
                  className={`${INPUT_CLS} col-span-5`}
                />
                <label className="col-span-2 flex items-center justify-center gap-1 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={item.visible}
                    onChange={(e) => {
                      const next = [...h.navItems];
                      next[idx] = { ...next[idx], visible: e.target.checked };
                      setDraft({ ...draft, header: { ...h, navItems: next } });
                    }}
                  />
                  Show
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setDraft({ ...draft, header: { ...h, navItems: h.navItems.filter((x) => x.id !== item.id) } })
                  }
                  className="col-span-1 flex justify-center text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Footer Manager
  if (mode === 'cms-footer') {
    const f = draft.footer;
    return (
      <div className="space-y-5">
        {Toolbar}
        <div className={`${CARD_CLS} p-6 space-y-4`}>
          <h2 className="text-base font-semibold">Footer Manager</h2>
          <label className="block text-xs space-y-1">
            <span className="text-slate-500">Brand Description</span>
            <textarea rows={2} value={f.description} onChange={(e) => setDraft({ ...draft, footer: { ...f, description: e.target.value } })} className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs" />
          </label>
          <label className="block text-xs space-y-1">
            <span className="text-slate-500">Copyright Text</span>
            <input value={f.copyright} onChange={(e) => setDraft({ ...draft, footer: { ...f, copyright: e.target.value } })} className={INPUT_CLS} />
          </label>
          <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
            <input type="checkbox" checked={f.newsletterEnabled} onChange={(e) => setDraft({ ...draft, footer: { ...f, newsletterEnabled: e.target.checked } })} />
            Show Newsletter Subscription Form in Footer
          </label>
        </div>
      </div>
    );
  }

  // Popup Manager
  if (mode === 'cms-popup') {
    const p = draft.popup;
    return (
      <div className="space-y-5">
        {Toolbar}
        <div className={`${CARD_CLS} p-6 max-w-2xl space-y-4`}>
          <h2 className="text-base font-semibold">Welcome Popup Manager</h2>
          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input type="checkbox" checked={p.enabled} onChange={(e) => setDraft({ ...draft, popup: { ...p, enabled: e.target.checked } })} />
            Enable Storefront Invitation Popup
          </label>
          <input placeholder="Popup Title" value={p.title} onChange={(e) => setDraft({ ...draft, popup: { ...p, title: e.target.value } })} className={INPUT_CLS} />
          <textarea rows={3} placeholder="Message" value={p.message} onChange={(e) => setDraft({ ...draft, popup: { ...p, message: e.target.value } })} className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs" />
          <div className="grid grid-cols-3 gap-3">
            <input placeholder="Coupon Code" value={p.couponCode} onChange={(e) => setDraft({ ...draft, popup: { ...p, couponCode: e.target.value } })} className={INPUT_CLS} />
            <input placeholder="CTA Button" value={p.ctaText} onChange={(e) => setDraft({ ...draft, popup: { ...p, ctaText: e.target.value } })} className={INPUT_CLS} />
            <input type="number" min={1} max={60} placeholder="Delay (s)" value={p.delaySeconds} onChange={(e) => setDraft({ ...draft, popup: { ...p, delaySeconds: Number(e.target.value) } })} className={INPUT_CLS} />
          </div>
        </div>
      </div>
    );
  }

  // SEO Manager
  if (mode === 'cms-seo') {
    const s = draft.seo;
    return (
      <div className="space-y-5">
        {Toolbar}
        <div className={`${CARD_CLS} p-6 max-w-2xl space-y-4`}>
          <h2 className="text-base font-semibold">Global SEO & Social Metadata</h2>
          <label className="block text-xs space-y-1">
            <span className="text-slate-500">Default Page Title</span>
            <input value={s.defaultTitle} onChange={(e) => setDraft({ ...draft, seo: { ...s, defaultTitle: e.target.value } })} className={INPUT_CLS} />
          </label>
          <label className="block text-xs space-y-1">
            <span className="text-slate-500">Meta Description</span>
            <textarea rows={3} value={s.defaultDescription} onChange={(e) => setDraft({ ...draft, seo: { ...s, defaultDescription: e.target.value } })} className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs" />
          </label>
          <label className="block text-xs space-y-1">
            <span className="text-slate-500">Keywords</span>
            <input value={s.keywords} onChange={(e) => setDraft({ ...draft, seo: { ...s, keywords: e.target.value } })} className={INPUT_CLS} />
          </label>
          <label className="block text-xs space-y-1">
            <span className="text-slate-500">OpenGraph Share Image URL</span>
            <input value={s.ogImage} onChange={(e) => setDraft({ ...draft, seo: { ...s, ogImage: e.target.value } })} className={INPUT_CLS} />
          </label>
          <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
            <input type="checkbox" checked={s.robotsIndex} onChange={(e) => setDraft({ ...draft, seo: { ...s, robotsIndex: e.target.checked } })} />
            Allow search engine indexing
          </label>
        </div>
      </div>
    );
  }

  // Individual Page Builder (All 9 Core Pages + Custom Pages)
  if (mode === 'cms-pages') {
    const activePage = draft.pages.find((p) => p.id === selectedPageId) || draft.pages[0];
    const updatePage = (patch: Partial<CmsPageConfig>) => {
      setDraft({
        ...draft,
        pages: draft.pages.map((p) => (p.id === activePage.id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p)),
      });
    };
    const createCustomPage = () => {
      if (!newPageTitle.trim()) return;
      const slug = newPageTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const pg: CmsPageConfig = {
        id: `pg-${Date.now()}`,
        slug,
        title: newPageTitle.trim(),
        metaTitle: `${newPageTitle.trim()} — ${draft.header.brandName}`,
        metaDescription: `Custom page: ${newPageTitle.trim()}`,
        heroHeading: newPageTitle.trim(),
        heroSubheading: 'Add your page narrative and content blocks below.',
        layout: 'editorial',
        visible: true,
        published: true,
        isSystem: false,
        blocks: [{ id: `blk-${Date.now()}`, heading: 'Overview', body: 'Write content for this custom page.' }],
        updatedAt: new Date().toISOString(),
      };
      setDraft({ ...draft, pages: [...draft.pages, pg] });
      setSelectedPageId(pg.id);
      setNewPageTitle('');
      notify(`Created custom page "/#/page/${slug}".`);
    };

    return (
      <div className="space-y-5">
        {Toolbar}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className={`lg:col-span-4 ${CARD_CLS} p-4 space-y-3`}>
            <h3 className="text-sm font-semibold">Pages ({draft.pages.length})</h3>
            <div className="space-y-1 max-h-[380px] overflow-y-auto">
              {draft.pages.map((pg) => (
                <button
                  key={pg.id}
                  type="button"
                  onClick={() => setSelectedPageId(pg.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs cursor-pointer ${
                    pg.id === activePage?.id
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 font-semibold'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>{pg.title}</span>
                  <span className="text-[10px] font-mono text-slate-400">/{pg.slug}</span>
                </button>
              ))}
            </div>
            <div className="flex gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <input value={newPageTitle} onChange={(e) => setNewPageTitle(e.target.value)} placeholder="New custom page..." className={INPUT_CLS} />
              <button type="button" onClick={createCustomPage} className={BTN_PRIMARY}><Plus className="w-3.5 h-3.5" /></button>
            </div>
          </div>

          {activePage && (
            <div className={`lg:col-span-8 ${CARD_CLS} p-6 space-y-4`}>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold">{activePage.title}</h3>
                  <p className="text-[11px] font-mono text-slate-400">Route: {activePage.isSystem ? `#${activePage.slug}` : `#/page/${activePage.slug}`}</p>
                </div>
                {!activePage.isSystem && (
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, pages: draft.pages.filter((x) => x.id !== activePage.id) })}
                    className="text-xs text-red-600 hover:underline cursor-pointer"
                  >
                    Delete Page
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="text-xs space-y-1">
                  <span className="text-slate-500">Page Title</span>
                  <input value={activePage.title} onChange={(e) => updatePage({ title: e.target.value })} className={INPUT_CLS} />
                </label>
                <label className="text-xs space-y-1">
                  <span className="text-slate-500">Layout</span>
                  <select value={activePage.layout} onChange={(e) => updatePage({ layout: e.target.value as CmsPageConfig['layout'] })} className={INPUT_CLS}>
                    <option value="standard">Standard</option>
                    <option value="wide">Wide</option>
                    <option value="editorial">Editorial</option>
                  </select>
                </label>
                <label className="text-xs space-y-1 sm:col-span-2">
                  <span className="text-slate-500">Hero Heading</span>
                  <input value={activePage.heroHeading} onChange={(e) => updatePage({ heroHeading: e.target.value })} className={INPUT_CLS} />
                </label>
                <label className="text-xs space-y-1 sm:col-span-2">
                  <span className="text-slate-500">Hero Subheading</span>
                  <input value={activePage.heroSubheading} onChange={(e) => updatePage({ heroSubheading: e.target.value })} className={INPUT_CLS} />
                </label>
                <label className="text-xs space-y-1 sm:col-span-2">
                  <span className="text-slate-500">SEO Meta Description</span>
                  <textarea rows={2} value={activePage.metaDescription} onChange={(e) => updatePage({ metaDescription: e.target.value })} className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs" />
                </label>
              </div>
              <div className="flex gap-5 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={activePage.published} onChange={(e) => updatePage({ published: e.target.checked })} />
                  Published
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={activePage.visible} onChange={(e) => updatePage({ visible: e.target.checked })} />
                  Visible in Navigation
                </label>
              </div>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Content Blocks</span>
                  <button
                    type="button"
                    onClick={() => updatePage({ blocks: [...activePage.blocks, { id: `blk-${Date.now()}`, heading: 'New Section', body: 'Content...' }] })}
                    className={BTN_SECONDARY}
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Block
                  </button>
                </div>
                {activePage.blocks.map((blk, i) => (
                  <div key={blk.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                    <div className="flex gap-2">
                      <input value={blk.heading} onChange={(e) => {
                        const next = [...activePage.blocks];
                        next[i] = { ...next[i], heading: e.target.value };
                        updatePage({ blocks: next });
                      }} className={INPUT_CLS} />
                      <button type="button" onClick={() => updatePage({ blocks: activePage.blocks.filter((x) => x.id !== blk.id) })} className="text-slate-400 hover:text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                    <textarea rows={2} value={blk.body} onChange={(e) => {
                      const next = [...activePage.blocks];
                      next[i] = { ...next[i], body: e.target.value };
                      updatePage({ blocks: next });
                    }} className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Homepage / Section / Hero / Showcase / Gallery / Testimonials Builder
  const filterFocus =
    mode === 'cms-hero'
      ? 'hero'
      : mode === 'cms-showcase'
      ? 'signature'
      : mode === 'cms-gallery'
      ? 'gallery'
      : mode === 'cms-testimonials'
      ? 'testimonials'
      : null;

  const sectionsToDisplay = filterFocus
    ? draft.homepageSections.filter((s) => s.type === filterFocus)
    : draft.homepageSections;

  return (
    <div className="space-y-5">
      {Toolbar}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">
            {filterFocus ? `Section Editor: ${filterFocus.replace(/_/g, ' ')}` : 'Homepage Builder (Drag & Drop)'}
          </h2>
          <p className="text-xs text-slate-500">
            Reorder sections, toggle visibility, duplicate, edit headings/CTAs/images, schedule, save drafts, or publish directly to your storefront.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            title="Schedule publish time"
            className="h-9 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
          />
          <button type="button" onClick={() => addSection('promo_banner')} className={BTN_SECONDARY}>
            <Plus className="w-3.5 h-3.5" /> Add Section
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {sectionsToDisplay.map((sec) => {
          const realIdx = draft.homepageSections.findIndex((s) => s.id === sec.id);
          const expanded = editingSecId === sec.id || Boolean(filterFocus);
          return (
            <div
              key={sec.id}
              draggable={!filterFocus}
              onDragStart={() => setDragIdx(realIdx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIdx !== null) moveSection(dragIdx, realIdx);
                setDragIdx(null);
              }}
              className={`${CARD_CLS} p-4 space-y-3 ${!sec.visible ? 'opacity-65' : ''}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {!filterFocus && <GripVertical className="w-4 h-4 text-slate-400 cursor-grab shrink-0" />}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{sec.title}</p>
                    <p className="text-[11px] font-mono text-slate-400 uppercase">{sec.type.replace(/_/g, ' ')} · {sec.layoutVariant} · {sec.backgroundStyle}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {!filterFocus && (
                    <>
                      <button type="button" onClick={() => moveSection(realIdx, realIdx - 1)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"><ArrowUp className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => moveSection(realIdx, realIdx + 1)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"><ArrowDown className="w-3.5 h-3.5" /></button>
                    </>
                  )}
                  <button type="button" onClick={() => duplicateSection(sec)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer" title="Duplicate"><Copy className="w-3.5 h-3.5" /></button>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        homepageSections: draft.homepageSections.map((x) => (x.id === sec.id ? { ...x, visible: !x.visible } : x)),
                      })
                    }
                    className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {sec.visible ? <Eye className="w-3.5 h-3.5 text-emerald-600" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingSecId(expanded && !filterFocus ? null : sec.id)}
                    className={BTN_SECONDARY}
                  >
                    {expanded ? 'Collapse' : 'Edit'}
                  </button>
                  {!filterFocus && (
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, homepageSections: draft.homepageSections.filter((x) => x.id !== sec.id) })}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {expanded && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-3">
                  <label className="text-xs space-y-1">
                    <span className="text-slate-500">Section Type</span>
                    <select
                      value={sec.type}
                      onChange={(e) => {
                        const next = draft.homepageSections.map((x) => (x.id === sec.id ? { ...x, type: e.target.value as HomepageSectionConfig['type'] } : x));
                        setDraft({ ...draft, homepageSections: next });
                      }}
                      className={INPUT_CLS}
                    >
                      {SECTION_TYPES.map((t) => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                    </select>
                  </label>
                  <label className="text-xs space-y-1">
                    <span className="text-slate-500">Background Style</span>
                    <select
                      value={sec.backgroundStyle}
                      onChange={(e) => {
                        const next = draft.homepageSections.map((x) => (x.id === sec.id ? { ...x, backgroundStyle: e.target.value as HomepageSectionConfig['backgroundStyle'] } : x));
                        setDraft({ ...draft, homepageSections: next });
                      }}
                      className={INPUT_CLS}
                    >
                      <option value="default">Default Canvas</option>
                      <option value="surface">Soft Tinted Surface</option>
                      <option value="accent_wash">Subtle Accent Wash</option>
                    </select>
                  </label>
                  <label className="text-xs space-y-1">
                    <span className="text-slate-500">Heading</span>
                    <input
                      value={sec.title}
                      onChange={(e) => {
                        const next = draft.homepageSections.map((x) => (x.id === sec.id ? { ...x, title: e.target.value } : x));
                        setDraft({ ...draft, homepageSections: next });
                      }}
                      className={INPUT_CLS}
                    />
                  </label>
                  <label className="text-xs space-y-1">
                    <span className="text-slate-500">Subtitle / Kicker</span>
                    <input
                      value={sec.subtitle}
                      onChange={(e) => {
                        const next = draft.homepageSections.map((x) => (x.id === sec.id ? { ...x, subtitle: e.target.value } : x));
                        setDraft({ ...draft, homepageSections: next });
                      }}
                      className={INPUT_CLS}
                    />
                  </label>
                  <label className="text-xs space-y-1 md:col-span-2">
                    <span className="text-slate-500">Description</span>
                    <textarea
                      rows={2}
                      value={sec.body}
                      onChange={(e) => {
                        const next = draft.homepageSections.map((x) => (x.id === sec.id ? { ...x, body: e.target.value } : x));
                        setDraft({ ...draft, homepageSections: next });
                      }}
                      className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                  </label>
                  <label className="text-xs space-y-1">
                    <span className="text-slate-500">CTA Text</span>
                    <input
                      value={sec.ctaText}
                      onChange={(e) => {
                        const next = draft.homepageSections.map((x) => (x.id === sec.id ? { ...x, ctaText: e.target.value } : x));
                        setDraft({ ...draft, homepageSections: next });
                      }}
                      className={INPUT_CLS}
                    />
                  </label>
                  <label className="text-xs space-y-1">
                    <span className="text-slate-500">CTA Link / Target</span>
                    <input
                      value={sec.ctaHref}
                      onChange={(e) => {
                        const next = draft.homepageSections.map((x) => (x.id === sec.id ? { ...x, ctaHref: e.target.value } : x));
                        setDraft({ ...draft, homepageSections: next });
                      }}
                      className={INPUT_CLS}
                    />
                  </label>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Version History Modal */}
      {versionsOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setVersionsOpen(false)}>
          <div className={`${CARD_CLS} w-full max-w-lg p-6 space-y-4 max-h-[80vh] overflow-y-auto`} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">CMS Version History</h3>
              <button type="button" onClick={() => setVersionsOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-2">
              {cms.versions.map((v) => (
                <div key={v.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold">{v.label}</p>
                    <p className="text-[11px] text-slate-500">{v.author} · {new Date(v.createdAt).toLocaleString()}</p>
                  </div>
                  <button type="button" onClick={() => restoreVersion(v.id)} className={BTN_SECONDARY}>
                    <RotateCcw className="w-3.5 h-3.5" /> Restore
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Live Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setPreviewOpen(false)}>
          <div className={`${CARD_CLS} w-full max-w-4xl max-h-[85vh] overflow-y-auto p-6 space-y-4`} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-semibold">Draft Storefront Structure Preview</h3>
                <p className="text-xs text-slate-500">{draft.header.brandName} · {draft.homepageSections.filter((s) => s.visible).length} visible sections</p>
              </div>
              <button type="button" onClick={() => setPreviewOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-3">
              {draft.homepageSections.filter((s) => s.visible).map((s, idx) => (
                <div
                  key={s.id}
                  className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-4"
                  style={{ backgroundColor: draft.design.themes.morning.surface, color: draft.design.themes.morning.ink }}
                >
                  <div>
                    <p className="text-[10px] uppercase tracking-widest opacity-70">{idx + 1}. {s.subtitle || s.type}</p>
                    <p className="font-display text-2xl font-medium mt-0.5">{s.title}</p>
                    <p className="text-xs opacity-75 mt-1 max-w-xl">{s.body}</p>
                  </div>
                  {s.ctaText && (
                    <span className="px-4 py-2 rounded-full text-xs font-semibold shrink-0" style={{ backgroundColor: draft.design.themes.morning.accent, color: draft.design.themes.morning.accentInk }}>
                      {s.ctaText}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
