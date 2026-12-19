const fs = require('node:fs');
const path = require('node:path');
const yaml = require('yaml');

function selected(root, dist) {
  const items = [];
  function visit(dir) {
    for (const entry of fs.readdirSync(dir, {withFileTypes:true})) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) { visit(file); continue; }
      if (!entry.isFile() || !file.endsWith('.md')) continue;
      const header = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(fs.readFileSync(file,'utf8'));
      if (!header || !/^homepage:/m.test(header[1])) continue;
      const meta = yaml.parse(header[1]);
      const {homepage, title, permalink, createTime} = meta;
      if (homepage?.featured !== true || meta.draft || meta.publish === false ||
          meta.password || meta.encrypt || meta.private || meta.public === false) continue;
      if (!/^\/(?:[\w-]+\/)+$/.test(permalink) || !title || !/^\d{4}/.test(createTime) ||
          !Number.isInteger(homepage.order) || !homepage.note?.trim()) {
        throw Error('Check homepage metadata: ' + file);
      }
      if (!fs.existsSync(path.join(dist, permalink, 'index.html'))) continue;
      items.push({path: permalink, year: String(createTime).slice(0,4), order: homepage.order,
                  title, note: homepage.note.trim()});
    }
  }
  visit(root);
  return items.sort((a,b) => a.order - b.order);
}
module.exports = selected;
if (require.main === module) {
  const root = process.argv[2];
  const dist = path.join(root,'.vuepress/dist');
  fs.writeFileSync(path.join(dist,'homepage.json'), JSON.stringify(selected(root,dist),null,2)+'\n');
}
