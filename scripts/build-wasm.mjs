import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import WabtModule from 'wabt';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const watPath = resolve(root, 'src/wasm/shader_math.wat');
const wasmPath = resolve(root, 'src/wasm/shader_math.wasm');
const source = readFileSync(watPath, 'utf8');
const wabt = await WabtModule();
const module = wabt.parseWat('shader_math.wat', source, { multi_value: true });
module.resolveNames();
module.validate();
const { buffer } = module.toBinary({ log: false, write_debug_names: false });
writeFileSync(wasmPath, Buffer.from(buffer));
console.log(`Built ${wasmPath} (${buffer.length} bytes)`);
