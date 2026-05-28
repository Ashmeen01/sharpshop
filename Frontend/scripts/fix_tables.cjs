const fs = require('fs');
const { resolve } = require('path');
const { readdir } = require('fs').promises;

async function getFiles(dir) {
  const dirents = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(dirents.map((dirent) => {
    const res = resolve(dir, dirent.name);
    return dirent.isDirectory() ? getFiles(res) : res;
  }));
  return Array.prototype.concat(...files);
}

async function fixTables() {
  const files = await getFiles('c:/SharpShop/Frontend/src/pages');
  let fixedCount = 0;

  for (const file of files) {
    if (!file.endsWith('.tsx')) continue;

    let content = fs.readFileSync(file, 'utf-8');
    if (!content.includes('<Table')) continue;

    let original = content;
    let newContent = content;
    
    // Remove existing wrappers just to be safe
    newContent = newContent.replace(/<div className="overflow-x-auto w-full">\s*(<Table\b[^>]*>)/g, '$1');
    newContent = newContent.replace(/(<\/Table>)\s*<\/div>/g, '$1');
    
    // Add wrappers
    newContent = newContent.replace(/(<Table\b[^>]*>)/g, '<div className="overflow-x-auto w-full">\n$1');
    newContent = newContent.replace(/(<\/Table>)/g, '$1\n</div>');

    if (original !== newContent) {
       fs.writeFileSync(file, newContent, 'utf-8');
       fixedCount++;
       console.log(`Fixed ${file}`);
    }
  }
  console.log(`Finished fixing ${fixedCount} files`);
}

fixTables().catch(console.error);
