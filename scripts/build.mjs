import {mkdir, copyFile, readFile, writeFile, readdir} from 'node:fs/promises';
await mkdir('dist', {recursive:true});
for (const file of await readdir('web')) await copyFile(`web/${file}`, `dist/${file}`);
const rows = (await readFile('results.txt','utf8')).trim().split(/\r?\n/).map(line => {
  const [key,value] = line.split('\t');
  const [metric,name] = key.split('|');
  if (!metric || !name || !Number.isFinite(Number(value))) throw new Error(`Invalid result: ${line}`);
  return {metric,name,value:Number(value)};
});
await writeFile('dist/data.json',JSON.stringify(rows));
console.log(`Built dashboard with ${rows.length} aggregate records.`);
