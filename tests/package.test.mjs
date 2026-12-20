import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
const peers = ['react', 'react-native'];

test('Metro and TypeScript resolve the same library entry, without the demo', () => {
  assert.deepEqual(Object.keys(manifest.peerDependencies).sort(), peers);
  assert.equal(manifest.exports['.'], './src/index.ts');
  assert.equal(manifest.types, manifest.exports['.']);
  assert.equal(manifest['react-native'], manifest.exports['.']);
  assert.ok(existsSync(manifest.types));
  assert.deepEqual(manifest.files, ['src', 'examples']);
});

test('OTP sources load only declared peers and bundled images', () => {
  for (const file of readdirSync('src').filter((name) =>
    /\.tsx?$/.test(name),
  )) {
    const source = readFileSync(join('src', file), 'utf8');
    for (const [, name] of source.matchAll(
      /(?:from\s+|import\s+|require\()['"]([^'"]+)['"]/g,
    )) {
      if (!name.startsWith('.'))
        assert.ok(peers.includes(name), file + ' imports ' + name);
      if (name.endsWith('.png')) assert.ok(existsSync(join('src', name)), name);
    }
  }
});
