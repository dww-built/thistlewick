// Runs the gadgets' own code on this computer, on top of a pretend board. Needs a C++ compiler.
import test from 'node:test';
import { execFile } from 'node:child_process';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile), cwd = new URL('../firmware/', import.meta.url);
await run('sh', ['pages.sh'], { cwd });
const out = await mkdtemp(join(tmpdir(), 'gadgets-'));
test.after(() => rm(out, { recursive: true }));

for (const name of (await readdir(new URL('test/', cwd))).filter(f => f.endsWith('_test.cpp'))) {
  test(name, { concurrency: true }, async () => {
    const program = join(out, name.replace('.cpp', ''));
    const shared = name === 'logic_test.cpp' ? [] : ['libraries/Gadget/src/Board.cpp', 'libraries/Gadget/src/Hotspot.cpp'];
    await run('c++', ['-std=c++17', '-Wall', '-I', 'test/pretend', '-I', 'libraries/Gadget/src', `test/${name}`, ...shared, '-o', program], { cwd });
    await run(program);
  });
}
