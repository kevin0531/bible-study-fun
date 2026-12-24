import React from 'react';
import { Sparkles, Shield } from 'lucide-react';
import { CHARACTERS_BY_ID, CharacterId, SkillEffectType } from '../../data/characters';
import { CharacterAvatar } from '../../components/CharacterAvatar';

interface SkillBarProps {
  characterId: CharacterId;
  energy: number; // 0..100
  shieldCharges: number;
  activeBuffLabel: string | null;
  onCast: (skillType: SkillEffectType) => void;
}

export const SkillBar: React.FC<SkillBarProps> = ({
  characterId,
  energy,
  shieldCharges,
  activeBuffLabel,
  onCast,
}) => {
  const char = CHARACTERS_BY_ID[characterId];
  const ready = energy >= 100;

  return (
    <div className={`skill-bar ${ready ? 'is-ready' : ''}`}>
      <div className="skill-bar-left">
        <CharacterAvatar characterId={characterId} size={46} />
        <div className="skill-meta">
          <div className="skill-title-row">
            <strong>
              {char.name}・{char.skill.name}
            </strong>
            {shieldCharges > 0 && (
              <span className="mini-chip chip-teal">
                <Shield size={13} /> 護盾 ×{shieldCharges}
              </span>
            )}
            {activeBuffLabel && <span className="mini-chip chip-gold">{activeBuffLabel}</span>}
          </div>
          <div className="skill-energy-track" aria-label={`技能能量 ${Math.round(energy)}%`}>
            <div
              className="skill-energy-fill"
              style={{
                width: `${Math.min(100, Math.max(0, energy))}%`,
                background: ready ? '#F5A623' : char.color,
              }}
            />
          </div>
          <span className="skill-hint">{char.skill.shortDesc}</span>
        </div>
      </div>

      <button
        type="button"
        className={`party-btn ${ready ? 'btn-amber skill-pulse' : 'btn-cream'} skill-cast-btn`}
        disabled={!ready}
        onClick={() => onCast(char.skill.type)}
      >
        <Sparkles size={18} />
        <span>{ready ? '發動技能！' : `${Math.round(energy)}%`}</span>
      </button>
    </div>
  );
};
