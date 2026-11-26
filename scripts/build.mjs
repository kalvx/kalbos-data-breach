import fs from 'node:fs';import path from 'node:path';
const root=process.cwd(),dest=path.join(root,'_site');fs.mkdirSync(dest,{recursive:true});for(const name of ['index.html','style.css','app.mjs','scene.mjs','content.mjs','.nojekyll','assets','data','game'])fs.cpSync(path.join(root,name),path.join(dest,name),{recursive:true,force:true});console.log('Static hosting package prepared in '+dest);
