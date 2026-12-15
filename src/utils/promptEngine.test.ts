import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDaypartCurvePoints,
  buildNegativeTagsWithoutNo,
  buildSingleTrackExample,
  buildStandardFilename,
  buildSystemPrompt,
  calculateCatalogStats,
  exportCatalogToCSV,
  exportCatalogToJSON,
  exportCatalogToM3U8,
  exportCatalogToMarkdown,
  formatDuration,
  generateBatchCatalog,
  exportCatalogToSeedcastPlaylist,
  matchAudioFilesToTracks,
} from './promptEngine';
import type { PromptConfig, TrackProductionRecord } from '../types/music';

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

test('exporters produce valid CSV, JSON, Markdown, and M3U8 outputs with statuses', () => {
  const tracks = generateBatchCatalog({
    count: 5,
    zoneFilter: 'all',
    daypartFilter: 'all',
    vocalPercent: 20,
    seed: 55,
  });

  const prodMap: Record<string, TrackProductionRecord> = {
    [tracks[0].code]: {
      status: 'on_air',
      note: 'Проверено в лобби',
      qcChecks: { entry: true },
      attachedFileName: 'flow_track_1.mp3',
      updatedAt: '2026-12-14',
    },
  };

  const csv = exportCatalogToCSV(tracks, prodMap);
  assert.equal(csv.split('\n').length, 6);
  assert.match(csv, /FlowMusicPrompt/);
  assert.match(csv, /В эфире/);
  assert.match(csv, /\.mp3/);

  const jsonParsed = JSON.parse(exportCatalogToJSON(tracks, prodMap)) as Array<{
    code: string;
    status: string;
    standard_filename: string;
  }>;
  assert.equal(jsonParsed.length, 5);
  assert.equal(jsonParsed[0].code, 'LF-0001');
  assert.equal(jsonParsed[0].status, 'on_air');
  assert.match(jsonParsed[0].standard_filename, /\.mp3$/);

  const md = exportCatalogToMarkdown(tracks, prodMap);
  assert.match(md, /# Каталог промптов FlowMusic \(5 композиций\)/);
  assert.match(md, /\[В эфире\]/);

  const m3u8 = exportCatalogToM3U8(tracks, prodMap);
  assert.match(m3u8, /^#EXTM3U/);
  assert.match(m3u8, /LF-0001/);
  assert.doesNotMatch(m3u8, /LF-0002/);
});

test('buildStandardFilename, buildNegativeTagsWithoutNo, and matchAudioFilesToTracks work accurately', () => {
  const tracks = generateBatchCatalog({
    count: 4,
    zoneFilter: 'all',
    daypartFilter: 'all',
    vocalPercent: 0,
    seed: 10,
  });

  const stdName = buildStandardFilename(tracks[0], 'flowmusic-render-final.MP3');
  assert.match(stdName, /^MORNING_RECEPTION_\d+_LF-0001_.*\.mp3$/);

  const cleanNeg = buildNegativeTagsWithoutNo('no loud drops, no harsh hi-hats, no sharp snares');
  assert.equal(cleanNeg, 'loud drops, harsh hi-hats, sharp snares');

  const prodMap: Record<string, TrackProductionRecord> = {
    [tracks[0].code]: {
      status: 'approved',
      note: '',
      qcChecks: {},
      attachedFileName: 'already.wav',
      updatedAt: '2026-12-14',
    },
  };

  const matches = matchAudioFilesToTracks(
    ['take_LF-0004_draft.mp3', 'untagged_chill.wav'],
    tracks,
    prodMap
  );
  assert.equal(matches.length, 2);
  assert.equal(matches[0].trackCode, 'LF-0004');
  assert.equal(matches[0].matchedBy, 'code');
  assert.equal(matches[1].trackCode, 'LF-0002');
  assert.equal(matches[1].matchedBy, 'queue');
});

test('formatDuration and buildDaypartCurvePoints work accurately', () => {
  assert.equal(formatDuration(185), '3:05');
  assert.equal(formatDuration(240), '4:00');
  const curve = buildDaypartCurvePoints();
  assert.equal(curve.length, 24);
  assert.equal(curve[0].label, '00:00');
  assert.equal(curve[23].label, '23:00');
});

test('exportCatalogToSeedcastPlaylist строит playlist.json для mixrender', () => {
  const tracks = generateBatchCatalog({
    count: 3,
    zoneFilter: 'all',
    daypartFilter: 'all',
    vocalPercent: 0,
    seed: 7,
  });
  tracks[0].audioKey = 'tracks/LF-0001.mp3';
  tracks[0].audioUrl = 'https://pub-x.r2.dev/tracks/LF-0001.mp3';
  tracks[1].audioKey = 'tracks/short.mp3';
  tracks[1].durationSec = 20; // < 30с — mixrender отфильтрует, исключаем заранее
  tracks[2].audioKey = ''; // без ключа — не в плейлист

  const playlist = JSON.parse(exportCatalogToSeedcastPlaylist(tracks));
  assert.equal(playlist.tracks.length, 1);

  const e = playlist.tracks[0];
  assert.equal(e.id, tracks[0].id);
  assert.equal(e.key, 'tracks/LF-0001.mp3');
  assert.equal(e.url, 'https://pub-x.r2.dev/tracks/LF-0001.mp3');
  assert.equal(e.mood, tracks[0].subgenre); // mood-блоки микшера строятся по поджанру
  assert.equal(e.bpm, tracks[0].bpm);
  assert.equal(e.scale, tracks[0].key);
  assert.ok(e.duration >= 30);
  assert.ok(e.gen.caption.includes('BPM'));
  assert.ok(typeof e.gen.ts === 'string' && e.gen.ts.includes('T'));
});
