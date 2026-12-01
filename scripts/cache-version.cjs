// Run after changing a cached asset: node scripts/cache-version.cjs
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
process.chdir(path.resolve(__dirname,'..'));
const sw=fs.readFileSync('sw.js','utf8');
const files=JSON.parse(sw.match(/const FILES = (\[[^;]+\]);/)[1].replace(/'/g,'"'));
const hash=crypto.createHash('sha256');
for(const file of files){
  const content=fs.readFileSync(file);
  hash.update(file+'\0').update(file.endsWith('.png')?content:content.toString('utf8').replace(/\r\n/g,'\n'));
}
const version='v3-'+hash.digest('hex').slice(0,16);
fs.writeFileSync('sw.js',sw.replace(/const VERSION = '[^']+';/,"const VERSION = '"+version+"';"));
console.log(version);
