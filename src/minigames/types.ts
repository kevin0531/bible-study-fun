import type React from 'react';
import type { DisruptionKind, MiniGameId, PlayerState } from '../../shared/protocol';
import type { CharacterId, SkillEffectType } from '../data/characters';

export interface ActiveDisruption {
  id: number;
  fromName: string;
  fromCharacterId: CharacterId;
  kind: DisruptionKind;
  blockedByShield: boolean;
}

export interface MiniGameProgressPayload {
  score: number;
  progress: number;
  combo?: number;
  booksExploredDelta?: number;
  exploredBookId?: string;
  finished?: boolean;
}

export interface MiniGameComponentProps {
  seed: number;
  durationSec: number;
  remainingSec: number;
  myPlayer: PlayerState;
  players: PlayerState[];
  incomingDisruption: ActiveDisruption | null;
  onDismissDisruption: () => void;
  onProgress: (payload: MiniGameProgressPayload) => void;
  onTriggerSkill: (skillType: SkillEffectType) => void;
}

export interface MiniGameDefinition {
  id: MiniGameId;
  title: string;
  shortTitle: string;
  subtitle: string;
  icon: string;
  badge: string;
  durationSec: number;
  bibleFocus: string;
  accentColor: string;
  howToPlay: string;
  Component: React.FC<MiniGameComponentProps>;
}

export interface UpcomingMiniGameIdea {
  id: string;
  title: string;
  icon: string;
  tagline: string;
}
