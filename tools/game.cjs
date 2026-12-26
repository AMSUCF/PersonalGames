#!/usr/bin/env node
// Bundle a stand-alone studio. No server or package installation required.
const {readFile,writeFile}=require('node:fs/promises');
const {resolve}=require('node:path');
async function main(){
  if(![3,4].includes(process.argv.length))throw Error('Usage: node tools/game.cjs Reply-Tomorrow.html [Sample.html]');
  const {collect,bundle}=await import('../play/pack.js');
  const source=await collect(path=>readFile(resolve(__dirname,'..',path)));
  await writeFile(process.argv[2],bundle(source));
  if(process.argv[3]){
    const {sample}=await import('../play/project.js');
    await writeFile(process.argv[3],bundle(source,sample,true,true));
  }
}
main().catch(error=>{console.error(error);process.exitCode=1});
