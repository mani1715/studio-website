import { mkdirSync, openSync, closeSync, writeFileSync, readFileSync, unlinkSync } from 'node:fs';
import path from 'node:path';

// Server, backup and recovery commands share a lock so a backup cannot race a purge.
export function acquireLock(directory) {
  mkdirSync(directory,{recursive:true}); const filename=path.join(directory,'studio.lock');
  for(let attempt=0;attempt<2;attempt++) {
    try { const fd=openSync(filename,'wx');writeFileSync(fd,String(process.pid));closeSync(fd);return ()=>{try{unlinkSync(filename);}catch(error){if(error.code!=='ENOENT')throw error;}}; }
    catch(error) {
      if(error.code!=='EEXIST')throw error;
      const pid=Number(readFileSync(filename,'utf8'));let running=true;
      if(Number.isSafeInteger(pid)&&pid>0){try{process.kill(pid,0);}catch(e){if(e.code==='ESRCH')running=false;}}
      if(running)throw new Error('The studio is already running, or maintenance is in progress. Stop it before continuing.');
      unlinkSync(filename);
    }
  }
  throw new Error('Could not acquire the studio data lock.');
}
