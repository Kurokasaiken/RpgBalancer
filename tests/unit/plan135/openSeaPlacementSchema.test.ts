import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

const VALIDATOR = 'scripts/plan135/validate-open-sea-placement-schema.py';
const CATALOG = '.mw/specs/mappa2-apron/open-sea-reefs/placement-catalog.json';
const MANIFEST = '.mw/specs/mappa2-apron/open-sea-reefs/v12manual-input/open-sea-reefs-build-manifest.json';

function runValidator(args: string[]) {
  const proc = spawnSync('python3', [VALIDATOR, ...args], { encoding: 'utf8' });
  const report = proc.stdout ? JSON.parse(proc.stdout) : { pass: false, errors: [proc.stderr] };
  return { status: proc.status, report };
}

function mutatedCatalog(mutate: (catalog: any) => void): string {
  const catalog = JSON.parse(readFileSync(CATALOG, 'utf8'));
  mutate(catalog);
  const dir = mkdtempSync(path.join(tmpdir(), 'plan139-schema-'));
  const file = path.join(dir, 'catalog.json');
  writeFileSync(file, JSON.stringify(catalog));
  return file;
}

describe('PLAN-139 T5 open-sea placement data contract', () => {
  it('accepts the gated catalog and build manifest', { timeout: 90000 }, () => {
    const { status, report } = runValidator(['--catalog', CATALOG, '--manifest', MANIFEST]);
    expect(report.errors).toEqual([]);
    expect(status).toBe(0);
  });

  it.each([
    [
      'entry center outside canvas',
      (c: any) => {
        c.entries[0].center = { x: -40, y: 100 };
      },
      'outside canvas',
    ],
    [
      'unknown class',
      (c: any) => {
        c.entries[0].class = 'castle';
      },
      'unknown class',
    ],
    [
      'unknown maskPolicy',
      (c: any) => {
        c.entries.find((e: any) => e.status === 'approved').maskPolicy = 'maybe';
      },
      'unknown maskPolicy',
    ],
    [
      'empty footprint',
      (c: any) => {
        const entry = c.entries.find((e: any) => e.status === 'approved');
        entry.production ??= {};
        entry.production.footprint ??= {};
        entry.production.footprint.solidPixels = 0;
      },
      'footprint empty',
    ],
    [
      'second latentCandidate over cap',
      (c: any) => {
        const extra = JSON.parse(JSON.stringify(c.entries.find((e: any) => e.id === 'osr-west-south-islet')));
        extra.id = 'osr-second-latent';
        extra.class = 'latentCandidate';
        extra.center = { x: 1500, y: 400 };
        c.entries.push(extra);
      },
      'exceeds cap',
    ],
    [
      'POI/runtime key on an entry',
      (c: any) => {
        c.entries[0].poiId = 'poi-1';
      },
      'forbidden POI/runtime/UI keys',
    ],
  ])('rejects %s', { timeout: 90000 }, (_name, mutate, expected) => {
    const file = mutatedCatalog(mutate as (catalog: any) => void);
    const { status, report } = runValidator(['--catalog', file]);
    expect(status).toBe(2);
    expect(report.errors.join('\n')).toContain(expected);
  });
});
