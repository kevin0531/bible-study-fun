import { CHARACTER_IDS, CharacterId } from '../data/characters';

const STORAGE_KEY = 'bible_star_party_profile_v1';

export interface LocalPlayerProfile {
  name: string;
  characterId: CharacterId;
  soundMuted: boolean;
  totalStarsEarned: number;
  gamesPlayed: number;
  exploredBookIds: string[];
  unlockedCharacterIds: CharacterId[];
}

const DEFAULT_PROFILE: LocalPlayerProfile = {
  name: '星光旅人',
  characterId: 'moses',
  soundMuted: false,
  totalStarsEarned: 0,
  gamesPlayed: 0,
  exploredBookIds: ['gen', 'exo'],
  unlockedCharacterIds: ['moses', 'noah', 'daniel', 'david'],
};

export function loadLocalProfile(): LocalPlayerProfile {
  if (typeof window === 'undefined') return { ...DEFAULT_PROFILE };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROFILE };
    const parsed = JSON.parse(raw) as Partial<LocalPlayerProfile>;
    const charId = CHARACTER_IDS.includes(parsed.characterId as CharacterId)
      ? (parsed.characterId as CharacterId)
      : DEFAULT_PROFILE.characterId;

    return {
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.slice(0, 14) : DEFAULT_PROFILE.name,
      characterId: charId,
      soundMuted: Boolean(parsed.soundMuted),
      totalStarsEarned: Number.isFinite(parsed.totalStarsEarned) ? Number(parsed.totalStarsEarned) : 0,
      gamesPlayed: Number.isFinite(parsed.gamesPlayed) ? Number(parsed.gamesPlayed) : 0,
      exploredBookIds: Array.isArray(parsed.exploredBookIds)
        ? parsed.exploredBookIds.filter((x): x is string => typeof x === 'string')
        : DEFAULT_PROFILE.exploredBookIds,
      unlockedCharacterIds: Array.isArray(parsed.unlockedCharacterIds)
        ? parsed.unlockedCharacterIds.filter((x): x is CharacterId =>
            CHARACTER_IDS.includes(x as CharacterId),
          )
        : DEFAULT_PROFILE.unlockedCharacterIds,
    };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export function saveLocalProfile(profile: LocalPlayerProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore quota errors
  }
}
