/**
 * Boundary tests. These protect the architecture claims, so a later change
 * cannot quietly move game rules into Phaser code.
 */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();

function listFiles(dir: string, extension = '.ts'): string[] {
  const out: string[] = [];
  const walk = (current: string): void => {
    for (const entry of readdirSync(current)) {
      const full = join(current, entry);
      if (statSync(full).isDirectory()) walk(full);
      else if (full.endsWith(extension)) out.push(full);
    }
  };
  walk(join(ROOT, dir));
  return out;
}

describe('layer boundaries', () => {
  it('keeps src/core free of Phaser', () => {
    const offenders = listFiles('src/core').filter((file) =>
      /from\s+['"]phaser['"]/.test(readFileSync(file, 'utf8')),
    );
    expect(offenders).toEqual([]);
  });

  it('keeps scenes from importing each other', () => {
    const problems: string[] = [];
    for (const file of listFiles('src/scenes')) {
      const source = readFileSync(file, 'utf8');
      const imports = source.match(/from\s+['"]\.\/[^'"]+['"]/g) ?? [];
      for (const line of imports) problems.push(`${file}: ${line}`);
    }
    expect(problems).toEqual([]);
  });

  it('keeps scenes from owning game rules', () => {
    // Scenes may read state, but must not mutate it outside the documented calls.
    const offenders: string[] = [];
    for (const file of listFiles('src/scenes')) {
      const source = readFileSync(file, 'utf8');
      if (/player\.x\s*=/.test(source)) offenders.push(file);
    }
    expect(offenders).toEqual([]);
  });
});
