// Build a local, Metro-consumable component package without the example app.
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
const folder = mkdtempSync(join(tmpdir(), 'duet-otp-'));
try {
  const { version, dependencies } = JSON.parse(
    readFileSync('package.json', 'utf8'),
  );
  const names = [
    'react',
    'react-native',
    'react-native-reanimated',
    'react-native-worklets',
    'react-native-svg',
    'expo-font',
    '@expo-google-fonts/outfit',
  ];
  const peerDependencies = Object.fromEntries(
    names.map((k) => [k, dependencies[k]]),
  );
  cpSync('src', join(folder, 'src'), { recursive: true });
  cpSync('README.md', join(folder, 'README.md'));
  writeFileSync(
    join(folder, 'package.json'),
    JSON.stringify(
      {
        name: 'react-native-duet-otp',
        version,
        private: true,
        main: 'src/index.ts',
        'react-native': 'src/index.ts',
        types: 'src/index.ts',
        peerDependencies,
      },
      null,
      2,
    ),
  );
  execFileSync(process.execPath, [process.env.npm_execpath, 'pack', folder], {
    stdio: 'inherit',
  });
} finally {
  rmSync(folder, { recursive: true, force: true });
}
