const fs = require('fs');

// 读取当前文件内容
const currentContent = fs.readFileSync('d:/Projects/family_site/app/page.tsx', 'utf8');

// 读取备份文件内容
const backupContent = fs.readFileSync('d:/Projects/family_site/app/page.tsx.bak', 'utf8');

// 找到当前文件中handleDeleteNode函数结束的位置
const handleDeleteNodeEnd = currentContent.lastIndexOf('};');

// 从备份文件中提取渲染代码（从renderFamilyTree函数开始到文件结束）
const renderFamilyTreeStart = backupContent.indexOf('// 递归渲染家谱树');
const renderCode = backupContent.slice(renderFamilyTreeStart);

// 合并内容：当前文件内容（到handleDeleteNode结束） + 渲染代码
const newContent = currentContent.slice(0, handleDeleteNodeEnd + 2) + '\n\n' + renderCode;

// 写入新文件
fs.writeFileSync('d:/Projects/family_site/app/page.tsx', newContent, 'utf8');

console.log('已成功修复页面渲染代码！');
console.log('当前文件行数:', newContent.split('\n').length);
