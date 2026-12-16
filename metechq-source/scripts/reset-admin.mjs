import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { createInterface } from 'node:readline/promises';
import { acquireLock } from '../server/lock.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const directory=path.resolve(process.env.DATA_DIR||path.join(root,'data'));
const rl=createInterface({input:process.stdin,output:process.stdout});
try {
  const answer=await rl.question('Stop the server first. This removes the owner account and all sessions, retaining studio content. Type RESET OWNER to continue: ');
  if(answer!=='RESET OWNER'){console.log('No changes made.');process.exitCode=1;}
  else{const release=acquireLock(directory);let db;try{db=new DatabaseSync(path.join(directory,'studio.sqlite'));db.exec('BEGIN IMMEDIATE; DELETE FROM sessions; DELETE FROM users; COMMIT;');console.log('Owner account reset. Restart the server, then use its new setup code on the admin page.');}finally{db?.close();release();}}
}finally{rl.close();}
