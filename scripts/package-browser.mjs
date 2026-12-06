import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const version=JSON.parse(readFileSync(join(root,'apps/browser-extension/manifest.json'),'utf8')).version;
const out=join(root,'dist','release');
mkdirSync(out,{recursive:true});
for(const browser of ['chrome','opera']){
 const dir=join(root,'dist',browser);
 rmSync(dir,{recursive:true,force:true});
 execFileSync(process.execPath,[join(root,'scripts/prepare-browser.mjs'),browser],{stdio:'inherit'});
 const archive=join(out,'launchdeck-'+browser+'-'+version+'.zip');
 rmSync(archive,{force:true});
 if(process.platform==='win32'){
  execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command','Compress-Archive -LiteralPath @(' + ['manifest.json','index.html','src'].map(p=>"'"+join(dir,p).replaceAll("'","''")+"'").join(',') + ') -DestinationPath '+"'"+archive.replaceAll("'","''")+"'"],{stdio:'inherit'});
 }else{
  execFileSync('zip',['-qr',archive,'manifest.json','index.html','src'],{cwd:dir,stdio:'inherit'});
 }
 console.log(archive);
}
