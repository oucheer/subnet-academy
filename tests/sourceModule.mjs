import { readFile } from 'node:fs/promises'
import ts from 'typescript'
export async function sourceModule(name){const text=await readFile(new URL('../src/'+name+'.ts',import.meta.url),'utf8');const compiled=ts.transpileModule(text,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText;return import('data:text/javascript;base64,'+Buffer.from(compiled).toString('base64'))}
