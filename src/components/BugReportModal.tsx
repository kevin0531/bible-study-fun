import React, { useMemo, useState } from 'react';
import { Bug, Check, Copy, ExternalLink, X } from 'lucide-react';

const GITHUB_ISSUES_NEW_URL = 'https://github.com/kevin0531/bible-study-fun/issues/new';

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

export function buildGitHubIssueUrl(params: {
  categoryLabel: string;
  description: string;
  currentContext: string;
  deviceSummary: string;
}): string {
  const snippet = params.description.trim().replace(/\s+/g, ' ').slice(0, 32);
  const title = `[${params.categoryLabel}] ${snippet || '問題回報'}`;
  const body = buildBugReportText(params);
  const query = new URLSearchParams({
    title,
    body,
  });
  return `${GITHUB_ISSUES_NEW_URL}?${query.toString()}`;
}

export const BugReportModal: React.FC<BugReportModalProps> = ({ currentContext, onClose }) => {
  const [category, setCategory] = useState<BugCategoryId>('ui');
  const [description, setDescription] = useState('');
  const [includeEnv, setIncludeEnv] = useState(true);
  const [copied, setCopied] = useState(false);
  const [validationMsg, setValidationMsg] = useState<string | null>(null);

  const deviceSummary = useMemo(() => detectDeviceSummary(), []);
  const categoryObj = BUG_CATEGORIES.find((c) => c.id === category) ?? BUG_CATEGORIES[0];

  const reportPayload = {
    categoryLabel: categoryObj.label,
    description,
    currentContext,
    deviceSummary: includeEnv ? deviceSummary : '（未附加裝置資訊）',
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
      setValidationMsg('此瀏覽器不支援自動複製，請改用「前往 GitHub 回報」。');
    }
  };

  const handleOpenGitHubIssue = () => {
    if (!description.trim()) {
      setValidationMsg('請簡單描述遇到的狀況或建議，再送出喔！');
      return;
    }
    setValidationMsg(null);
    const url = buildGitHubIssueUrl(reportPayload);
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
            <p>發現畫面跑版、連線異常或題目錯字嗎？歡迎告訴我們一起把它變更好！</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="關閉回報視窗">
            <X size={20} />
          </button>
        </div>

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
            placeholder="例如：在「聖經記憶翻翻樂」點第 2 張卡時沒有翻開，或想許願新增某個聖經小遊戲…"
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
              <span className="nickname-tip">完全匿名，無須留下任何個人信箱或聯絡資訊。</span>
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
            附上目前畫面與裝置資訊（<code>{currentContext}</code> ・ <code>{deviceSummary}</code>）幫助快速定位問題
          </span>
        </label>

        {copied && (
          <div className="bug-copied-banner" role="status">
            ✅ 已複製回報內容！你可以直接貼到群組傳給維護者。
          </div>
        )}

        <div className="bug-actions-row">
          <button type="button" className="party-btn btn-cream" onClick={handleCopyReport}>
            {copied ? <Check size={17} /> : <Copy size={17} />}
            {copied ? '已複製內容' : '複製內容貼給管理員'}
          </button>
          <button type="button" className="party-btn btn-green" onClick={handleOpenGitHubIssue}>
            前往 GitHub 送出回報 <ExternalLink size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};
