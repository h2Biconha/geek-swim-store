import {registerHooks,createRequire} from 'node:module';
import {readFileSync,existsSync} from 'node:fs';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import ts from 'typescript';
const root=process.cwd(),require=createRequire(import.meta.url);
const nextPaths=new Map(['next/cache','next/navigation','next/server'].map(name=>[name,pathToFileURL(require.resolve(name)).href]));
registerHooks({
  resolve(specifier,context,next){
    if(specifier==='server-only')return {url:'data:text/javascript,export{}',shortCircuit:true};
    if(context.parentURL?.includes('/node_modules/'))return next(specifier,context);
    let path;
    if(specifier.startsWith('@/'))path=resolve(root,specifier.slice(2));
    else if(specifier.startsWith('.')&&context.parentURL?.startsWith('file:'))path=resolve(dirname(fileURLToPath(context.parentURL)),specifier);
    if(path)for(const suffix of ['','.ts','.tsx','.js'])if(existsSync(path+suffix))return next(pathToFileURL(path+suffix).href,context);
    if(nextPaths.has(specifier))return next(nextPaths.get(specifier),context);
    return next(specifier,context);
  },
  load(url,context,next){
    if(url.startsWith('file:')&&/\.tsx?$/.test(url)&&!url.includes('/node_modules/'))return {format:'module',source:ts.transpileModule(readFileSync(fileURLToPath(url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,shortCircuit:true};
    return next(url,context);
  }
});
