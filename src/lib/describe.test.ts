import { describe, expect, it } from 'vitest';
import { findTemperature, matchWords, parseModel } from './describe';
import { telHref } from './team';

describe('free-text symptoms', () => {
  it('picks out clear warning words', () => {
    expect(matchWords('Shaky since the afternoon, mouth is sore, only ate a little rice')).toEqual(['chills']);
    expect(matchWords('She is short of breath and her ankles are swollen')).toEqual(['breathless', 'swelling']);
    expect(matchWords('Took a Dolo 650 an hour ago')).toEqual(['feverMedsTaken']);
    expect(matchWords('Feeling tired but fine')).toEqual([]);
  });
  it('reads a temperature only when it looks like one', () => {
    expect(findTemperature('temp was 38.4 this morning')).toBe(38.4);
    expect(findTemperature('101 F at night')).toBe(38.3);
    expect(findTemperature('37,9°')).toBe(37.9);
    expect(findTemperature('ate 38 grapes')).toBeUndefined();
    expect(findTemperature('Dolo 650')).toBeUndefined();
  });
  it('keeps only known keys and refuses advice in the question', () => {
    expect(parseModel('{"symptoms":["chills","made_up"],"question":"Do you feel cold when shaking?"}')).toEqual({ symptoms: ['chills'], question: 'Do you feel cold when shaking?' });
    expect(parseModel('{"symptoms":[],"question":"Should you go to hospital?"}').question).toBeUndefined();
    expect(parseModel('not json')).toEqual({ symptoms: [] });
  });
});

describe('team number', () => {
  it('builds a dialable link or nothing', () => {
    expect(telHref('+91 484 123 4567')).toBe('tel:+914841234567');
    expect(telHref('12')).toBeUndefined();
    expect(telHref(undefined)).toBeUndefined();
  });
});

describe('mergeFound', () => {
  it('never lets the AI tick fever medicine unless the person wrote it', async () => {
    const { mergeFound, matchWords } = await import('./describe');
    const text = 'shivering since evening, temp 38.4';
    expect(mergeFound(['chills', 'feverMedsTaken'] as any, matchWords(text))).not.toContain('feverMedsTaken');
    const t2 = 'shivering, took dolo 650 an hour ago';
    expect(mergeFound(['chills', 'feverMedsTaken'] as any, matchWords(t2))).toContain('feverMedsTaken');
  });
});
