# @gamehub/sabi-data

Question bank, 38 niche definitions, CC0 geometric SVG flags, and 50,000–100,000+ Neon Postgres ingestion & seeding CLI for **Sabi** (`docs/games/sabi.md`).

## Built-in curated flagship bank

Always available offline, in local dev, and in CI tests: ~650+ curated & structured verified questions across all 38 niches, 20+ Chain ("Name Anything") prompt sets (~1,000+ accepted items), and 65+ CC0 SVG flags.

## Scaling Neon Postgres to 50,000–100,000+ questions (100% free)

Run the open-licensed ingestion scripts (CC0 Wikidata + CC BY-SA 4.0 OpenTriviaQA & OpenTDB) and seed into your Neon Postgres Free database (~42 MB for 100k rows out of 512 MB Free):

```bash
pnpm --filter @gamehub/sabi-data ingest:all
DATABASE_URL=... pnpm --filter @gamehub/sabi-data seed
```
