// Ship only the component, its assets, the example and the API client.
import {
  cpSync,
  readFileSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = JSON.parse(readFileSync('package.json', 'utf8'));
const folder = mkdtempSync(join(tmpdir(), 'duet-otp-'));
try {
  const manifest = {
    name: root.name,
    version: root.version,
    description: root.description,
    repository: root.repository,
    main: root['react-native'],
    'react-native': root['react-native'],
    types: root.types,
    exports: root.exports,
    peerDependencies: root.peerDependencies,
  };
  for (const path of [...root.files, 'README.md']) {
    cpSync(path, join(folder, path), { recursive: true });
  }
  writeFileSync(
    join(folder, 'package.json'),
    JSON.stringify(manifest, null, 2),
  );
  execFileSync(process.execPath, [process.env.npm_execpath, 'pack', folder], {
    stdio: 'inherit',
  });
} finally {
  rmSync(folder, { recursive: true, force: true });
}
