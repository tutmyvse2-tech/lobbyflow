import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDaypartCurvePoints,
  buildSingleTrackExample,
  buildSystemPrompt,
  calculateCatalogStats,
  exportCatalogToCSV,
  exportCatalogToJSON,
  exportCatalogToMarkdown,
  formatDuration,
  generateBatchCatalog,
} from './promptEngine';
import type { PromptConfig } from '../types/music';

const baseConfig: PromptConfig = {
  variantId: 'master',
  language: 'ru',
  vocalPolicy: 'instrumental',
  batchSize: 25,
  structureProfile: 'seamless_radio',
  avoidTransients: true,
  protectSpeechBand: true,
  brandNote: 'Бутик-отель у моря',
};

test('buildSystemPrompt adapts language, brand note, batch size, and vocal policy', () => {
  const ruPrompt = buildSystemPrompt(baseConfig);
  assert.match(ruPrompt, /FlowMusic/);
  assert.match(ruPrompt, /Бутик-отель у моря/);
  assert.match(ruPrompt, /25 уникальных треков/);
  assert.match(ruPrompt, /300–3000 Гц/);
  assert.match(ruPrompt, /Строго инструментальная музыка/);

  const enBatchPrompt = buildSystemPrompt({
    ...baseConfig,
    variantId: 'batch_json',
    language: 'en',
    vocalPolicy: 'texture',
    batchSize: 50,
  });
  assert.match(enBatchPrompt, /JSON array of 50 unique objects/);
  assert.match(enBatchPrompt, /wordless vocal textures/);
});

test('buildSingleTrackExample reflects variant BPM and acoustic guards', () => {
  const restExample = buildSingleTrackExample({
    ...baseConfig,
    variantId: 'restaurant',
    vocalPolicy: 'instrumental',
  });
  assert.match(restExample, /94 BPM/);
  assert.match(restExample, /nylon acoustic guitar/);
  assert.match(restExample, /strictly instrumental/);
});

test('generateBatchCatalog creates exact 300 unique tracks with anti-repetition spacing', () => {
  const tracks = generateBatchCatalog({
    count: 300,
    zoneFilter: 'all',
    daypartFilter: 'all',
    vocalPercent: 10,
    seed: 1042,
  });

  assert.equal(tracks.length, 300);

  const codes = new Set(tracks.map((t) => t.code));
  assert.equal(codes.size, 300);

  const stats = calculateCatalogStats(tracks);
  assert.equal(stats.totalTracks, 300);
  assert.equal(stats.uniquePromptCount, 300);
  assert.ok(stats.avgBpm >= 70 && stats.avgBpm <= 104);
  assert.ok(stats.instrumentalPercent >= 88 && stats.instrumentalPercent <= 92);

  for (let i = 1; i < tracks.length; i++) {
    assert.notEqual(
      tracks[i].leadInstrument,
      tracks[i - 1].leadInstrument,
      `Adjacent tracks ${i - 1} and ${i} repeated lead instrument`
    );
  }

  for (const track of tracks) {
    if (track.zone === 'night_bar') {
      assert.ok(
        track.daypart === 'sunset' || track.daypart === 'evening' || track.daypart === 'night',
        `Unexpected daypart ${track.daypart} for night_bar`
      );
    }
    if (track.zone === 'restaurant') {
      assert.notEqual(track.daypart, 'night', 'restaurant should not receive nocturnal slot');
    }
  }
});

test('generateBatchCatalog respects zone and daypart filters', () => {
  const tracks = generateBatchCatalog({
    count: 40,
    zoneFilter: 'restaurant',
    daypartFilter: 'sunset',
    vocalPercent: 0,
    seed: 77,
  });

  assert.equal(tracks.length, 40);
  assert.ok(tracks.every((t) => t.zone === 'restaurant'));
  assert.ok(tracks.every((t) => t.daypart === 'sunset'));
  assert.ok(tracks.every((t) => t.isInstrumental));
  assert.ok(tracks.every((t) => t.bpm >= 90 && t.bpm <= 104));
});

test('exporters produce valid CSV, JSON, and Markdown outputs', () => {
  const tracks = generateBatchCatalog({
    count: 5,
    zoneFilter: 'all',
    daypartFilter: 'all',
    vocalPercent: 20,
    seed: 55,
  });

  const csv = exportCatalogToCSV(tracks);
  assert.equal(csv.split('\n').length, 6);
  assert.match(csv, /FlowMusicPrompt/);

  const jsonParsed = JSON.parse(exportCatalogToJSON(tracks)) as Array<{ code: string }>;
  assert.equal(jsonParsed.length, 5);
  assert.equal(jsonParsed[0].code, 'LF-0001');

  const md = exportCatalogToMarkdown(tracks);
  assert.match(md, /# Каталог промптов FlowMusic \(5 композиций\)/);
});

test('formatDuration and buildDaypartCurvePoints work accurately', () => {
  assert.equal(formatDuration(185), '3:05');
  assert.equal(formatDuration(240), '4:00');
  const curve = buildDaypartCurvePoints();
  assert.equal(curve.length, 24);
  assert.equal(curve[0].label, '00:00');
  assert.equal(curve[23].label, '23:00');
});
