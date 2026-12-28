// The ?v= of a script or stylesheet: a short hash of its contents, so browsers can keep the file for a year and still
// fetch it again the moment it changes. Line endings are ignored (git may rewrite them on Windows).
import crypto from 'node:crypto';
import fs from 'node:fs';
export const fileVersion = file => crypto.createHash('sha256').update(fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 10);
