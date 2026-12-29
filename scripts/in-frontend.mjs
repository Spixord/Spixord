import {spawnSync} from 'node:child_process';
import path from 'node:path';

const [bin, ...args] = process.argv.slice(2);
const cwd = path.resolve('frontend');
const mapped = args.map((a) =>
    a.startsWith('frontend/') ? a.slice('frontend/'.length) : a
);
const result = spawnSync(
    process.execPath,
    [path.join(cwd, 'node_modules', bin), ...mapped],
    { cwd, stdio: 'inherit' }
);
process.exit(result.status ?? 1);
