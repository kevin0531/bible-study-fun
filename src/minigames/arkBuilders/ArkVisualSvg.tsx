import React, { useId } from 'react';
import type { ArkAnimal } from '../../data/arkQuestions';

interface ArkVisualSvgProps {
  /** 已完成的階段數 0..8 */
  completedSteps: number;
  /** 已登船的動物清單 */
  boardedAnimals: ArkAnimal[];
  /** 最近剛施工完成的脈衝鍵 */
  pulseKey: number;
}

/**
 * 即時漸進式建造方舟 SVG 舞台：
 * - 步驟 1：鋪設高脂樹木船底龍骨
 * - 步驟 2：內外塗上焦油防水層（木色加深＋光澤）
 * - 步驟 3：第 1 波動物成對登上底層甲板
 * - 步驟 4：升起三層船艙甲板
 * - 步驟 5：加上屋頂、1 肘尺透光窗與側邊大門
 * - 步驟 6：第 2 波動物成對登上船艙
 * - 步驟 7：挪亞一家 8 人登船揮手
 * - 步驟 8：升起七色彩虹與銜著橄欖葉的白鴿！
 */
export const ArkVisualSvg: React.FC<ArkVisualSvgProps> = ({
  completedSteps,
  boardedAnimals,
  pulseKey,
}) => {
  const uid = useId();
  const hasKeel = completedSteps >= 1;
  const hasTar = completedSteps >= 2;
  const hasDecks = completedSteps >= 4;
  const hasRoofAndDoor = completedSteps >= 5;
  const hasFamily = completedSteps >= 7;
  const hasRainbow = completedSteps >= 8;

  const hullFill = hasTar ? '#6F4423' : '#C68B4B';
  const hullStroke = hasTar ? '#3A210F' : '#6A401A';
  const deckFill = hasTar ? '#8D5A30' : '#D9A362';

  return (
    <div className="ark-visual-wrap" data-pulse={pulseKey}>
      <svg
        viewBox="0 0 560 205"
        className="ark-visual-svg"
        role="img"
        aria-label={`方舟建造進度：已完成 ${completedSteps}／8 個階段`}
      >
        <defs>
          <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={hasRainbow ? '#D7F3FF' : '#EBF6FF'} />
            <stop offset="100%" stopColor={hasRainbow ? '#FFF4D4' : '#FFFBF0'} />
          </linearGradient>
          <linearGradient id={`${uid}-water`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6EC6E6" />
            <stop offset="100%" stopColor="#3B98C7" />
          </linearGradient>
        </defs>

        {/* 天空背景 */}
        <rect x="0" y="0" width="560" height="205" rx="18" fill={`url(#${uid}-sky)`} />

        {/* 溫暖太陽 */}
        <circle cx="498" cy="40" r="22" fill="#FFD15C" stroke="#16324F" strokeWidth="2.5" />

        {/* 步驟 8：七色彩虹之約！ */}
        {hasRainbow && (
          <g className="ark-rainbow-group" opacity="0.92">
            <path d="M 48 160 A 232 132 0 0 1 512 160" fill="none" stroke="#FF6B6B" strokeWidth="7" strokeLinecap="round" />
            <path d="M 56 160 A 224 125 0 0 1 504 160" fill="none" stroke="#FFA94D" strokeWidth="7" strokeLinecap="round" />
            <path d="M 64 160 A 216 118 0 0 1 496 160" fill="none" stroke="#FFD43B" strokeWidth="7" strokeLinecap="round" />
            <path d="M 72 160 A 208 111 0 0 1 488 160" fill="none" stroke="#51CF66" strokeWidth="7" strokeLinecap="round" />
            <path d="M 80 160 A 200 104 0 0 1 480 160" fill="none" stroke="#339AF0" strokeWidth="7" strokeLinecap="round" />
            <path d="M 88 160 A 192 97 0 0 1 472 160" fill="none" stroke="#9775FA" strokeWidth="7" strokeLinecap="round" />
          </g>
        )}

        {/* 遠方亞拉臘山剪影 */}
        <path
          d="M 10 162 L 88 98 L 152 162 Z"
          fill={hasRainbow ? '#9BC4A8' : '#C8DEC9'}
          stroke="#16324F"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M 412 162 L 478 104 L 548 162 Z"
          fill={hasRainbow ? '#8AB89A' : '#BDD6BF'}
          stroke="#16324F"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* 未完工前的藍圖虛線輪廓 */}
        {!hasRoofAndDoor && (
          <g stroke="#8DA2B5" strokeWidth="2" strokeDasharray="6 5" fill="none" opacity="0.72">
            <path d="M 122 154 L 152 110 L 408 110 L 438 154 Z" />
            <rect x="160" y="66" width="240" height="44" rx="6" />
            <path d="M 148 66 L 280 42 L 412 66 Z" />
          </g>
        )}

        {/* 步驟 1–2：高脂樹木船底＋焦油防水塗層 */}
        {hasKeel && (
          <g className="ark-piece-pop">
            <path
              d="M 118 116 L 442 116 L 412 164 L 148 164 Z"
              fill={hullFill}
              stroke={hullStroke}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            {/* 木板紋理橫條 */}
            <line x1="128" y1="132" x2="432" y2="132" stroke={hullStroke} strokeWidth="2" opacity="0.55" />
            <line x1="138" y1="148" x2="422" y2="148" stroke={hullStroke} strokeWidth="2" opacity="0.55" />
            {/* 焦油防水微光 */}
            {hasTar && (
              <path
                d="M 144 123 L 245 123"
                stroke="#F5D6A3"
                strokeWidth="3"
                strokeLinecap="round"
                opacity="0.45"
              />
            )}
          </g>
        )}

        {/* 步驟 4：底層、二層、三層甲板船艙 */}
        {hasDecks && (
          <g className="ark-piece-pop">
            <rect
              x="156"
              y="72"
              width="248"
              height="45"
              rx="5"
              fill={deckFill}
              stroke={hullStroke}
              strokeWidth="3"
            />
            {/* 三層分隔橫樑 */}
            <line x1="158" y1="95" x2="402" y2="95" stroke={hullStroke} strokeWidth="2.2" />
            {/* 艙房立柱 */}
            <line x1="215" y1="73" x2="215" y2="116" stroke={hullStroke} strokeWidth="2" opacity="0.55" />
            <line x1="345" y1="73" x2="345" y2="116" stroke={hullStroke} strokeWidth="2" opacity="0.55" />
          </g>
        )}

        {/* 步驟 5：屋頂、1 肘尺透光窗與側邊大門 */}
        {hasRoofAndDoor && (
          <g className="ark-piece-pop">
            {/* 頂端透光窗（1 肘尺高光帶） */}
            <rect
              x="166"
              y="62"
              width="228"
              height="11"
              rx="3"
              fill="#FFF6CC"
              stroke={hullStroke}
              strokeWidth="2.4"
            />
            {/* 遮雨人字屋頂 */}
            <path
              d="M 144 64 L 280 38 L 416 64 Z"
              fill="#B95432"
              stroke="#16324F"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            {/* 側邊大門＋登船木斜坡 */}
            <rect
              x="258"
              y="112"
              width="44"
              height="44"
              rx="6"
              fill="#4E2D13"
              stroke="#16324F"
              strokeWidth="2.5"
            />
            <path d="M 272 134 L 288 134" stroke="#FFD15C" strokeWidth="3" strokeLinecap="round" />
          </g>
        )}

        {/* 已登船的可愛動物站在甲板窗口旁 */}
        {boardedAnimals.length > 0 && (
          <g>
            {boardedAnimals.slice(0, 6).map((animal, idx) => {
              const positions = [180, 212, 244, 318, 350, 382];
              const x = positions[idx] ?? 280;
              const y = hasDecks ? 90 : 112;
              return (
                <text
                  key={`${animal.id}-${idx}`}
                  x={x}
                  y={y}
                  textAnchor="middle"
                  fontSize="19"
                  aria-label={animal.name}
                >
                  {animal.icon}
                </text>
              );
            })}
          </g>
        )}

        {/* 步驟 7：挪亞一家登船旗幟與笑臉標誌 */}
        {hasFamily && (
          <g className="ark-piece-pop">
            <rect
              x="252"
              y="74"
              width="56"
              height="20"
              rx="10"
              fill="#FFF9E6"
              stroke="#16324F"
              strokeWidth="2"
            />
            <text x="280" y="88" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#16324F">
              👨‍👩‍👦‍👦 8人平安
            </text>
          </g>
        )}

        {/* 步驟 8：銜著橄欖葉的和平白鴿 */}
        {hasRainbow && (
          <g className="ark-piece-pop">
            <text x="112" y="58" fontSize="24">
              🕊️
            </text>
            <text x="134" y="64" fontSize="15">
              🌿
            </text>
          </g>
        )}

        {/* 柔和海浪／河岸 */}
        <path
          d="M 0 162 Q 35 153 70 162 T 140 162 T 210 162 T 280 162 T 350 162 T 420 162 T 490 162 T 560 162 L 560 205 L 0 205 Z"
          fill={`url(#${uid}-water)`}
        />
        <path
          d="M 0 162 Q 35 153 70 162 T 140 162 T 210 162 T 280 162 T 350 162 T 420 162 T 490 162 T 560 162"
          fill="none"
          stroke="#16324F"
          strokeWidth="2.4"
        />

        {/* 進度小牌 */}
        <rect x="14" y="12" width="132" height="26" rx="13" fill="#16324F" opacity="0.88" />
        <text x="80" y="29" textAnchor="middle" fontSize="12" fontWeight="800" fill="#FFE082">
          ⛵ 施工進度 {completedSteps}/8
        </text>
      </svg>
    </div>
  );
};
