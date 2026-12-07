import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./preview-alias.mjs', import.meta.url));

test('branch names become valid Cloudflare preview aliases', () => {
  for (const [branch, expected] of [
    ['dev', 'dev'],
    ['feature/foo', 'feature-foo'],
    ['Feature/Foo_Bar.v2', 'feature-foo-bar-v2'],
    ['feature///foo---bar', 'feature-foo-bar'],
    ['123/fix', 'branch-123-fix'],
    ['---', 'branch'],
    ['feature/日本語', 'feature'],
    ['a'.repeat(100), 'a'.repeat(48)],
    [`${'a'.repeat(47)}/foo`, 'a'.repeat(47)],
  ]) {
    const alias = execFileSync(process.execPath, [script, branch], { encoding: 'utf8' }).trim();
    assert.equal(alias, expected, branch);
    assert.match(alias, /^[a-z](?:[a-z0-9-]*[a-z0-9])?$/);
    assert.ok(`${alias}-buff-marketing`.length <= 63);
  }
});
