import { describe, expect, it } from 'vitest';
import { ARK_ANIMALS, ARK_BLUEPRINT_STAGE_POOLS } from '../arkQuestions.ts';
import { BIBLE_BOOKS, BIBLE_BOOKS_BY_ID } from '../bibleBooks.ts';
import { BIBLE_MAP_LOCATIONS } from '../bibleMapLocations.ts';
import { CHARACTERS, CHARACTERS_BY_ID } from '../characters.ts';
import { JIGSAW_PUZZLES } from '../jigsawPuzzles.ts';
import {
  BOARD_SURPRISE_CARDS,
  CLUE_RALLY_QUESTIONS,
  GUESS_WHO_ROSTER,
  TIMELINE_EVENTS,
  TRAIT_LINK_PAIRS,
} from '../traitQuestions.ts';

const FORBIDDEN_VIOLENT_TERMS = ['血腥', '流血', '鮮血', '斬首', '屠殺', '砍殺', '殺人', '刺死', '砸死', '處死'];

describe('Study Bible 66-book and character data integrity', () => {
  it('contains all 66 Study Bible books in exact 1..66 order (39 Hebrew + 27 Greek)', () => {
    expect(BIBLE_BOOKS).toHaveLength(66);
    const hebrew = BIBLE_BOOKS.filter((b) => b.testament === 'hebrew');
    const greek = BIBLE_BOOKS.filter((b) => b.testament === 'greek');
    expect(hebrew).toHaveLength(39);
    expect(greek).toHaveLength(27);

    BIBLE_BOOKS.forEach((book, idx) => {
      expect(book.order).toBe(idx + 1);
      expect(book.name.length).toBeGreaterThan(0);
      expect(book.shortHint.length).toBeGreaterThan(4);
    });
  });

  it('has 10 playable characters with valid 6-face custom dice and book references', () => {
    expect(CHARACTERS).toHaveLength(10);
    for (const c of CHARACTERS) {
      expect(c.customDice).toHaveLength(6);
      expect(c.traits).toHaveLength(3);
      for (const bid of c.bookIds) {
        expect(BIBLE_BOOKS_BY_ID[bid]).toBeDefined();
      }
    }
  });

  it('ensures every mini-game question references valid Bible books and characters', () => {
    for (const pair of TRAIT_LINK_PAIRS) {
      expect(BIBLE_BOOKS_BY_ID[pair.bookId]).toBeDefined();
      if (pair.characterId) expect(CHARACTERS_BY_ID[pair.characterId]).toBeDefined();
    }

    for (const person of GUESS_WHO_ROSTER) {
      expect(BIBLE_BOOKS_BY_ID[person.bookId]).toBeDefined();
    }

    for (const q of CLUE_RALLY_QUESTIONS) {
      expect(BIBLE_BOOKS_BY_ID[q.bookId]).toBeDefined();
      expect(q.options).toContain(q.answer);
      expect(q.clues).toHaveLength(3);
    }

    for (const ev of TIMELINE_EVENTS) {
      expect(BIBLE_BOOKS_BY_ID[ev.bookId]).toBeDefined();
    }

    expect(ARK_BLUEPRINT_STAGE_POOLS).toHaveLength(6);
    expect(ARK_ANIMALS.length).toBeGreaterThanOrEqual(8);
    for (const pool of ARK_BLUEPRINT_STAGE_POOLS) {
      expect(pool.questions.length).toBeGreaterThanOrEqual(2);
      for (const q of pool.questions) {
        expect(BIBLE_BOOKS_BY_ID[q.bookId]).toBeDefined();
        expect(q.options).toHaveLength(4);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(4);
      }
    }

    expect(JIGSAW_PUZZLES).toHaveLength(6);
    for (const p of JIGSAW_PUZZLES) {
      expect(BIBLE_BOOKS_BY_ID[p.bookId]).toBeDefined();
      expect(CHARACTERS_BY_ID[p.characterId]).toBeDefined();
      expect(p.imageUrl.startsWith('./puzzles/')).toBe(true);
    }

    expect(BIBLE_MAP_LOCATIONS).toHaveLength(12);
    for (const loc of BIBLE_MAP_LOCATIONS) {
      expect(BIBLE_BOOKS_BY_ID[loc.bookId]).toBeDefined();
      expect(loc.clues).toHaveLength(2);
      expect(loc.x).toBeGreaterThan(20);
      expect(loc.x).toBeLessThan(620);
      expect(loc.y).toBeGreaterThan(35);
      expect(loc.y).toBeLessThan(405);
    }
  });

  it('enforces 100% zero bloodshed / zero violence wording across all game text', () => {
    const corpus = JSON.stringify({
      BIBLE_BOOKS,
      CHARACTERS,
      TRAIT_LINK_PAIRS,
      GUESS_WHO_ROSTER,
      CLUE_RALLY_QUESTIONS,
      TIMELINE_EVENTS,
      BOARD_SURPRISE_CARDS,
      ARK_BLUEPRINT_STAGE_POOLS,
      ARK_ANIMALS,
      JIGSAW_PUZZLES,
      BIBLE_MAP_LOCATIONS,
    });

    for (const term of FORBIDDEN_VIOLENT_TERMS) {
      expect(corpus).not.toContain(term);
    }
  });
});
