# LobbyFlow — Студия промптов FlowMusic

Промпт-архитектор и генератор каталогов для круглосуточной лаунж/чилаут-радиостанции
(отельные зоны: ресепшн, лобби, ресторан, спа, ночной бар). Статическое React-приложение
без сервера и без API-ключей: весь каталог считается локально (детерминированный
генератор с seed).

## Возможности

- **Промпт-архитектор** —5 системных промптов (мастер / ресепшн-лобби / ресторан /
  ночной бар / пакетный JSON), RU/EN, вокал-политики, профили структуры трека,
  фильтр транзиентов, защита речевой зоны300–3000 Гц.
- **Генератор каталога** —1–500 уникальных треков:5 зон ×5 слотов суток,
  BPM по слотам, антиповтор (сигнатуры, ведущий инструмент/тональность/поджанр
  не повторяются в соседних треках), экспорт CSV / JSON / Markdown.
- **Библиотека** — жизненный цикл трека: `Запланирован → Сгенерирован →
  QC пройден/отклонён → В ротации`, поля R2 (`key`, `url`) и
  **экспорт `playlist.json`** в формате нашего микшера `mixrender.py`.
- **Плейбук** —8 глав методологии (dayparting, «Звуковая библия» отеля) и
  QC-чеклист из8 пунктов.

## Команды

```bash
npm install            # при конфликте peer-зависимостей: npm install --legacy-peer-deps
npm run dev            # http://localhost:3000
npm run lint           # tsc --noEmit
npm test               # unit-тесты promptEngine (node:test через tsx)
npm run build          # статика в dist/
```

## Схема playlist.json (совместима с mixrender.py и factory.py)

```json
{
  "tracks": [
    {
      "id": "LF-0001-2026-0",
      "title": "Travertine Light",
      "url": "https://pub-<hash>.r2.dev/tracks/LF-0001.mp3",
      "key": "tracks/LF-0001.mp3",
      "mood": "Balearic Downtempo",
      "bpm": 88,
      "scale": "F maj7",
      "duration": 185,
      "gen": { "model": "lobbyflow", "caption": "<flowPrompt>", "ts": "ISO-8601" }
    }
  ]
}
```

В микшер попадают треки, у которых заполнен `key` и `duration ≥ 30`.
Поле `mood` заполняется поджанром — по нему микшер собирает «сеты» mood-блоков.

## Интеграция со стеком Seedcast

```
LobbyFlow (каталог слотов, антиповтор, QC)
   ├─→ FlowMusic (ручная генерация)      — ТОЛЬКО в эфир: ToS Google запрещает
   │                                        использовать outputs для обучения ML-моделей
   ├─→ ACE-Step фабрика (factory.py, Kaggle,0 ₽)
   └─→ playlist.json → mixrender.py (суточный микс в R2)
          └─→ Float Audio Lab: LUFS/TP, теги, §12-вердикт
```

Нормы громкости в промптах: **−16 LUFS** (ресепшн/спа), **−14 LUFS**
(ресторан/бар), True Peak ≤ −1.0 dBTP, кроссфейд6–8 с — проверяются
инструментом Float Audio Lab (ffmpeg ebur128).

## Структура

```
src/
  data/promptContent.ts    — системные промпты, слоты суток, чеклисты, методология
  utils/promptEngine.ts    — ядро: buildSystemPrompt, generateBatchCatalog,
                             экспорт CSV/JSON/MD/playlist.json
  utils/storage.ts         — localStorage (промпты, треки, состояние QC)
  components/              —5 разделов интерфейса (architect/batch/compare/playbook/library)
  types/music.ts           — доменные типы
```
