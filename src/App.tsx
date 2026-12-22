import { BookOpen, Check, FileText, Mail, MessageCircle, PenLine } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ComposeView } from './components/ComposeView';
import { GuideView } from './components/GuideView';
import { HistoryView } from './components/HistoryView';
import {
  APP_BRAND_NAME,
  SUPPORT_TOPICS,
  UI_COPY,
  WHATSAPP_CHANNEL_URL,
  buildMailtoHref,
  buildSupportEmail,
  formatFullPhone,
} from './data/templates';
import type { ActiveView, ComposerFormState, SavedDraft, UiLanguage } from './types';

const STORAGE_DRAFTS_KEY = 'god_of_rome_method_drafts_v1';
const STORAGE_LANG_KEY = 'god_of_rome_method_lang_v1';

const DEFAULT_FORM: ComposerFormState = {
  topicId: 'technical',
  draftLanguage: 'en',
  fullName: '',
  countryCode: '+94',
  phoneNumber: '',
  platform: 'Android',
  appVersion: '',
  deviceModel: '',
  issueDetails: '',
  recipientEmail: 'support@support.whatsapp.com',
};

function readInitialDrafts(): SavedDraft[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_DRAFTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readInitialLang(): UiLanguage {
  try {
    const raw = window.localStorage.getItem(STORAGE_LANG_KEY);
    return raw === 'en' ? 'en' : 'si';
  } catch {
    return 'si';
  }
}

export default function App() {
  const [uiLang, setUiLang] = useState<UiLanguage>(readInitialLang);
  const [activeView, setActiveView] = useState<ActiveView>('compose');
  const [form, setForm] = useState<ComposerFormState>(DEFAULT_FORM);
  const [drafts, setDrafts] = useState<SavedDraft[]>(readInitialDrafts);

  const [isManualEdit, setIsManualEdit] = useState(false);
  const [manualSubject, setManualSubject] = useState('');
  const [manualBody, setManualBody] = useState('');

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const t = UI_COPY[uiLang];

  const generated = useMemo(() => buildSupportEmail(form), [form]);
  const subject = isManualEdit ? manualSubject : generated.subject;
  const body = isManualEdit ? manualBody : generated.body;
  const mailtoHref = useMemo(
    () => buildMailtoHref(form.recipientEmail, subject, body),
    [form.recipientEmail, subject, body],
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_DRAFTS_KEY, JSON.stringify(drafts));
    } catch {
      // Ignore storage quota errors
    }
  }, [drafts]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_LANG_KEY, uiLang);
    } catch {
      // Ignore storage errors
    }
  }, [uiLang]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2400);
  }, []);

  const handleUpdateForm = useCallback((patch: Partial<ComposerFormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleManualSubjectChange = useCallback(
    (value: string) => {
      if (!isManualEdit) {
        setManualBody(generated.body);
        setIsManualEdit(true);
      }
      setManualSubject(value);
    },
    [isManualEdit, generated.body],
  );

  const handleManualBodyChange = useCallback(
    (value: string) => {
      if (!isManualEdit) {
        setManualSubject(generated.subject);
        setIsManualEdit(true);
      }
      setManualBody(value);
    },
    [isManualEdit, generated.subject],
  );

  const handleResetManualEdit = useCallback(() => {
    setIsManualEdit(false);
    setManualSubject('');
    setManualBody('');
    showToast(UI_COPY[uiLang].toastReset);
  }, [showToast, uiLang]);

  const handleCopy = useCallback(
    async (text: string) => {
      try {
        await navigator.clipboard.writeText(text);
        showToast(UI_COPY[uiLang].toastCopied);
      } catch {
        const helper = document.createElement('textarea');
        helper.value = text;
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        document.execCommand('copy');
        document.body.removeChild(helper);
        showToast(UI_COPY[uiLang].toastCopied);
      }
    },
    [showToast, uiLang],
  );

  const handleSaveDraft = useCallback(() => {
    const newDraft: SavedDraft = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: Date.now(),
      topicId: form.topicId,
      draftLanguage: form.draftLanguage,
      fullName: form.fullName.trim(),
      fullPhone: formatFullPhone(form.countryCode, form.phoneNumber),
      platform: form.platform,
      recipientEmail: form.recipientEmail,
      subject,
      body,
      formSnapshot: { ...form },
    };
    setDrafts((prev) => [newDraft, ...prev].slice(0, 50));
    showToast(UI_COPY[uiLang].toastSaved);
  }, [form, subject, body, showToast, uiLang]);

  const handleLoadDraft = useCallback((draft: SavedDraft) => {
    setForm({ ...draft.formSnapshot });
    setManualSubject(draft.subject);
    setManualBody(draft.body);
    setIsManualEdit(true);
    setActiveView('compose');
  }, []);

  const handleDeleteDraft = useCallback(
    (id: string) => {
      setDrafts((prev) => prev.filter((item) => item.id !== id));
      showToast(UI_COPY[uiLang].toastDeleted);
    },
    [showToast, uiLang],
  );

  const handleClearAll = useCallback(() => {
    setDrafts([]);
    showToast(UI_COPY[uiLang].toastCleared);
  }, [showToast, uiLang]);

  const navItems: Array<{ id: ActiveView; label: string; icon: typeof PenLine; count?: number }> = [
    { id: 'compose', label: t.navCompose, icon: PenLine },
    { id: 'history', label: t.navHistory, icon: FileText, count: drafts.length },
    { id: 'guide', label: t.navGuide, icon: BookOpen },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => setActiveView('compose')}
          className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {APP_BRAND_NAME}
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600" aria-label="Primary navigation">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                  isActive
                    ? 'text-slate-900 border-emerald-700'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                {item.label}
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="ml-1.5 font-mono text-xs text-slate-500 tabular-nums">
                    ({item.count})
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <a
            href={mailtoHref}
            className="inline-flex items-center gap-2 h-9 sm:h-10 px-3.5 sm:px-4 text-xs sm:text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
          >
            <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{t.topCta}</span>
            <span className="sm:hidden">Email</span>
          </a>
        </div>
      </header>

      <nav
        className="md:hidden bg-white border-b border-slate-200 px-4 flex items-center gap-1 overflow-x-auto"
        aria-label="Mobile navigation"
      >
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveView(item.id)}
              className={`px-3 py-2.5 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                isActive
                  ? 'text-slate-900 border-emerald-700'
                  : 'text-slate-600 border-transparent'
              }`}
            >
              {item.label}
              {typeof item.count === 'number' && item.count > 0 && (
                <span className="ml-1 font-mono text-[11px] text-slate-500 tabular-nums">
                  ({item.count})
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex flex-col lg:flex-row gap-6 lg:gap-8">
        <aside className="hidden lg:flex lg:w-64 shrink-0 flex-col gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
            <h2 className="text-xs font-semibold text-slate-500 px-2">
              {t.topicsHeading}
            </h2>
            <div className="flex flex-col gap-0.5">
              {SUPPORT_TOPICS.map((topic) => {
                const isSelected = activeView === 'compose' && form.topicId === topic.id;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => {
                      setForm((prev) => ({
                        ...prev,
                        topicId: topic.id,
                        recipientEmail: topic.defaultRecipient,
                      }));
                      setIsManualEdit(false);
                      setActiveView('compose');
                    }}
                    className={`w-full text-left px-2.5 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-50 text-emerald-900 font-medium'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {topic.label[uiLang]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">{t.channelTitle}</h2>
            <p className="text-xs leading-relaxed text-slate-600">{t.channelDesc}</p>
            <a
              href={WHATSAPP_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 h-10 px-3 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              {t.channelButton}
            </a>
          </div>
        </aside>

        <main className="flex-1 min-w-0">
          {activeView === 'compose' && (
            <ComposeView
              uiLang={uiLang}
              onChangeUiLang={setUiLang}
              form={form}
              onUpdateForm={handleUpdateForm}
              subject={subject}
              body={body}
              isManualEdit={isManualEdit}
              onManualSubjectChange={handleManualSubjectChange}
              onManualBodyChange={handleManualBodyChange}
              onResetManualEdit={handleResetManualEdit}
              onSaveDraft={handleSaveDraft}
              onCopy={handleCopy}
            />
          )}

          {activeView === 'history' && (
            <HistoryView
              uiLang={uiLang}
              drafts={drafts}
              onLoadDraft={handleLoadDraft}
              onDeleteDraft={handleDeleteDraft}
              onClearAll={handleClearAll}
              onCopy={handleCopy}
              onGoCompose={() => setActiveView('compose')}
            />
          )}

          {activeView === 'guide' && (
            <GuideView
              uiLang={uiLang}
              onGoCompose={() => setActiveView('compose')}
            />
          )}

          <div className="lg:hidden mt-8 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">{t.channelTitle}</h2>
            <p className="text-xs leading-relaxed text-slate-600">{t.channelDesc}</p>
            <a
              href={WHATSAPP_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 h-10 px-4 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              {t.channelButton}
            </a>
          </div>
        </main>
      </div>

      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-700">{APP_BRAND_NAME}</span>
            <span aria-hidden="true">·</span>
            <span>{t.footerNote}</span>
          </div>
          <a
            href={WHATSAPP_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-medium text-emerald-700 hover:text-emerald-800 underline underline-offset-2 whitespace-nowrap shrink-0"
          >
            <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {t.channelButton}
          </a>
        </div>
      </footer>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-slate-900 rounded-lg shadow-lg"
        >
          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
          <span className="whitespace-nowrap">{toast}</span>
        </div>
      )}
    </div>
  );
}
