const fs=require('fs');let all=[];for(const j of fs.readdirSync('out')){try{all=all.concat(JSON.parse(fs.readFileSync(`out/${j}/result.json`)))}catch(e){all.push({job:j,test:'JOB',ok:false,fail:'no result'})}}
fs.writeFileSync('out/all.json',JSON.stringify(all));const bad=all.filter(r=>!r.ok);
fs.writeFileSync('out/README.md',`# ${all.length-bad.length} / ${all.length} passed\n\n| job | test | ready | detail |\n|---|---|---|---|\n`+bad.map(r=>`| ${r.job} | ${r.test} | ${r.ready||''} | ${String(r.fail||r.note||r.bar||JSON.stringify(r.broken)||r.status).replace(/\|/g,'/')} |`).join('\n'));
