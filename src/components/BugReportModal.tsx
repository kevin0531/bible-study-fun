import React, { useMemo, useState } from 'react';
import { Bug, Check, CheckCircle2, Copy, ExternalLink, Loader2, Send, X } from 'lucide-react';
import { partyAudio } from '../utils/audio';

const GOOGLE_FORM_ID = '1FAIpQLScwRJ6g3ClSAVXLvzV3lY7QXBYoGT95k5-4HCfX6fi4YN_fFw';
const GOOGLE_FORM_ACTION_URL = `https://docs.google.com/forms/d/e/${GOOGLE_FORM_ID}/formResponse`;
const GOOGLE_FORM_VIEW_URL = `https://docs.google.com/forms/d/e/${GOOGLE_FORM_ID}/viewform`;

const GOOGLE_FORM_FIELDS = {
  category: 'entry.1229029512',
  screen: 'entry.1846449079',
  device: 'entry.1094245026',
  description: 'entry.1398400065',
} as const;

const BUG_CATEGORIES = [
  { id: 'ui', label: '畫面排版異常', emoji: '📱' },
  { id: 'multiplayer', label: '多人連線／掃碼問題', emoji: '🔗' },
  { id: 'content', label: '題目或精讀本資料有誤', emoji: '📖' },
  { id: 'idea', label: '新玩法或功能建議', emoji: '💡' },
] as const;

type BugCategoryId = (typeof BUG_CATEGORIES)[number]['id'];

interface BugReportModalProps {
  currentContext: string;
  onClose: () => void;
}

function detectDeviceSummary(): string {
  if (typeof window === 'undefined') return 'Unknown';
  const ua = navigator.userAgent || '';
  const os = /iPhone|iPad|iPod/i.test(ua)
    ? 'iOS'
    : /Android/i.test(ua)
      ? 'Android'
      : /Mac/i.test(ua)
        ? 'macOS'
        : /Windows/i.test(ua)
          ? 'Windows'
          : '其他裝置';
  const browser = /CriOS|Chrome/i.test(ua)
    ? 'Chrome'
    : /Safari/i.test(ua)
      ? 'Safari'
      : /Firefox/i.test(ua)
        ? 'Firefox'
        : '瀏覽器';
  return `${os}・${browser}（${window.innerWidth}×${window.innerHeight}）`;
}

export function buildBugReportText(params: {
  categoryLabel: string;
  description: string;
  currentContext: string;
  deviceSummary: string;
}): string {
  const cleanDesc = params.description.trim().slice(0, 800) || '（尚未填寫詳細說明）';
  return [
    `【聖經考查趣 問題回報】`,
    `類型：${params.categoryLabel}`,
    `所在畫面：${params.currentContext}`,
    `裝置環境：${params.deviceSummary}`,
    ``,
    `問題說明：`,
    cleanDesc,
  ].join('\n');
}

export function buildGoogleFormParams(params: {
  categoryLabel: string;
  description: string;
  currentContext: string;
  deviceSummary: string;
}): URLSearchParams {
  return new URLSearchParams({
    [GOOGLE_FORM_FIELDS.category]: params.categoryLabel,
    [GOOGLE_FORM_FIELDS.screen]: params.currentContext,
    [GOOGLE_FORM_FIELDS.device]: params.deviceSummary,
    [GOOGLE_FORM_FIELDS.description]: params.description.trim().slice(0, 800),
  });
}

export function buildGoogleFormPrefillUrl(params: {
  categoryLabel: string;
  description: string;
  currentContext: string;
  deviceSummary: string;
}): string {
  const query = buildGoogleFormParams(params);
  query.set('usp', 'pp_url');
  return `${GOOGLE_FORM_VIEW_URL}?${query.toString()}`;
}

export const BugReportModal: React.FC<BugReportModalProps> = ({ currentContext, onClose }) => {
  const [category, setCategory] = useState<BugCategoryId>('ui');
  const [description, setDescription] = useState('');
  const [includeEnv, setIncludeEnv] = useState(true);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [lastSubmittedAt, setLastSubmittedAt] = useState(0);
  const [validationMsg, setValidationMsg] = useState<string | null>(null);

  const deviceSummary = useMemo(() => detectDeviceSummary(), []);
  const categoryObj = BUG_CATEGORIES.find((c) => c.id === category) ?? BUG_CATEGORIES[0];

  const reportPayload = {
    categoryLabel: categoryObj.label,
    description,
    currentContext,
    deviceSummary: includeEnv ? deviceSummary : '（未附加裝置資訊）',
  };

  const handleSubmitGoogleForm = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (submitting) return;
    if (Date.now() - lastSubmittedAt < 5000) {
      setValidationMsg('剛才已送出過回報，請等 5 秒後再送出下一則喔！');
      return;
    }
    if (!description.trim()) {
      setValidationMsg('請簡單描述遇到的狀況或建議，再送出喔！');
      return;
    }

    setValidationMsg(null);
    setSubmitting(true);
    partyAudio.playTap();

    try {
      const body = buildGoogleFormParams(reportPayload);
      await fetch(GOOGLE_FORM_ACTION_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        },
        body: body.toString(),
      });
      partyAudio.playMatch(2);
      setLastSubmittedAt(Date.now());
      setSubmitted(true);
    } catch {
      setValidationMsg('網路暫時無法直接送出，請點下方「開啟 Google 表單頁」或先複製內容！');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyReport = async () => {
    if (!description.trim()) {
      setValidationMsg('請簡單描述遇到的狀況或建議喔！');
      return;
    }
    const text = buildBugReportText(reportPayload);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setValidationMsg(null);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      setValidationMsg('此瀏覽器不支援自動複製，請直接點「送出回報」。');
    }
  };

  const handleOpenFallbackForm = () => {
    const url = buildGoogleFormPrefillUrl(reportPayload);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="回報問題或建議">
      <div className="party-card modal-sheet bug-report-modal">
        <div className="modal-head">
          <div>
            <h2>
              <Bug size={22} className="inline-icon" /> 回報問題或建議
            </h2>
            <p>免登入帳號！填寫後一鍵直接送出，開發者就會收到通知並協助修正。</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="關閉回報視窗">
            <X size={20} />
          </button>
        </div>

        {submitted ? (
          <div className="bug-submitted-box" role="status">
            <CheckCircle2 size={44} className="bug-submitted-icon" />
            <h3>已收到你的回報，謝謝幫忙！</h3>
            <p>
              你的「<strong>{categoryObj.label}</strong>」回報已成功送出至問題追蹤表單，開發者會收到通知並盡快檢視處理！
            </p>
            <div className="bug-actions-row">
              <button
                type="button"
                className="party-btn btn-cream"
                onClick={() => {
                  setDescription('');
                  setSubmitted(false);
                }}
              >
                再回報一則
              </button>
              <button type="button" className="party-btn btn-green" onClick={onClose}>
                完成並回到遊戲
              </button>
            </div>
          </div>
        ) : (
          <form className="bug-form-body" onSubmit={handleSubmitGoogleForm}>
            {/* 問題類型選擇 */}
            <div className="bug-field-block">
              <span className="bug-label">1. 選擇類型</span>
              <div className="bug-category-grid" role="radiogroup" aria-label="問題類型">
                {BUG_CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={category === c.id}
                    className={`bug-cat-btn ${category === c.id ? 'is-selected' : ''}`}
                    onClick={() => setCategory(c.id)}
                  >
                    <span>{c.emoji}</span>
                    <span>{c.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 問題描述 */}
            <div className="bug-field-block">
              <label htmlFor="bug-desc-input" className="bug-label">
                2. 簡述遇到的情況（或建議）
              </label>
              <textarea
                id="bug-desc-input"
                className="bug-textarea"
                rows={4}
                maxLength={600}
                value={description}
                placeholder="例如：在「同心建方舟」某個畫面排版有點擠，或想許願新增某個聖經小遊戲…"
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (validationMsg) setValidationMsg(null);
                }}
              />
              <div className="nickname-meta-row">
                {validationMsg ? (
                  <span className="nickname-error-text" role="alert">
                    {validationMsg}
                  </span>
                ) : (
                  <span className="nickname-tip">完全匿名免登入，無須提供個人信箱。</span>
                )}
                <span className="nickname-counter">{description.trim().length} / 600</span>
              </div>
            </div>

            {/* 自動環境資訊勾選 */}
            <label className="bug-env-toggle">
              <input
                type="checkbox"
                checked={includeEnv}
                onChange={(e) => setIncludeEnv(e.target.checked)}
              />
              <span>
                附上目前畫面與裝置資訊（<code>{currentContext}</code> ・{' '}
                <code>{deviceSummary}</code>）幫助快速定位問題
              </span>
            </label>

            {copied && (
              <div className="bug-copied-banner" role="status">
                ✅ 已複製回報內容！你可以直接貼到群組傳給維護者。
              </div>
            )}

            <div className="bug-actions-row">
              <button
                type="button"
                className="party-btn btn-cream"
                onClick={handleCopyReport}
                disabled={submitting}
              >
                {copied ? <Check size={17} /> : <Copy size={17} />}
                {copied ? '已複製內容' : '複製內容'}
              </button>
              <button
                type="submit"
                className="party-btn btn-green"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 size={17} className="spin-icon" /> 送出中…
                  </>
                ) : (
                  <>
                    <Send size={16} /> 直接送出回報
                  </>
                )}
              </button>
            </div>

            <div className="bug-fallback-row">
              <button
                type="button"
                className="footer-bug-link"
                onClick={handleOpenFallbackForm}
              >
                無法直接送出？改用 Google 表單網頁開啟 <ExternalLink size={12} />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
