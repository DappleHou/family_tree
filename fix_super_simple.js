const fs = require('fs');

// 读取备份文件内容
const backupContent = fs.readFileSync('d:/Projects/family_site/app/page.tsx.bak', 'utf8');

// 找到第一个函数定义的位置
const firstFuncIndex = backupContent.indexOf('const getChildren');

// 找到第二个函数定义块的开始位置
const secondFuncBlockStart = backupContent.indexOf('// 递归渲染家谱树');

// 构建新的文件内容：
// 1. 文件开头到第一个函数定义之前的内容
// 2. 第二个函数定义块到文件结束
const newContent = backupContent.slice(0, firstFuncIndex) + backupContent.slice(secondFuncBlockStart);

// 写入修复后的文件
fs.writeFileSync('d:/Projects/family_site/app/page.tsx', newContent, 'utf8');

console.log('已成功修复文件！');

// 验证修复结果
const checkContent = fs.readFileSync('d:/Projects/family_site/app/page.tsx', 'utf8');
console.log('getChildren函数定义数量:', (checkContent.match(/const getChildren/g) || []).length);
console.log('getNodesToDelete函数定义数量:', (checkContent.match(/const getNodesToDelete/g) || []).length);
console.log('handleDeleteNode函数定义数量:', (checkContent.match(/const handleDeleteNode/g) || []).length);
