import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir, cp, writeFile } from 'node:fs/promises';
import { DatabaseSync, backup } from 'node:sqlite';
import { acquireLock } from '../server/lock.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const directory=path.resolve(process.env.DATA_DIR||path.join(root,'data'));
const release=acquireLock(directory);
let db;
try{
  db=new DatabaseSync(path.join(directory,'studio.sqlite'),{readOnly:true});
  const target=path.join(root,'backups',new Date().toISOString().replace(/[:.]/g,'-'));
  await mkdir(target,{recursive:true});
  await backup(db,path.join(target,'studio.sqlite'));
  await cp(path.join(directory,'uploads'),path.join(target,'uploads'),{recursive:true});
  await writeFile(path.join(target,'RESTORE.txt'),'Stop the studio. Preserve the current data directory. Copy studio.sqlite and uploads into an empty DATA_DIR, then start the studio with that DATA_DIR. Account credentials and enquiries are included. Keep this backup private.\n');
  console.log(`Backup saved: ${target}\nRestart the studio when you are ready.`);
}finally{db?.close();release();}
