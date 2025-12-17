const fs = require('fs');

// 读取当前文件内容
const content = fs.readFileSync('d:/Projects/family_site/app/page.tsx', 'utf8');

// 找到renderFamilyTree函数的开始位置
const renderFamilyTreeStart = content.indexOf('// 递归渲染家谱树');

// 找到getChildren函数的开始位置
const getChildrenStart = content.indexOf('// 获取子女列表');

// 找到getChildren函数块的结束位置（即文件结束）
const functionsEnd = content.length;

// 提取三个函数的定义
const functions = content.slice(getChildrenStart, functionsEnd);

// 提取renderFamilyTree函数块
const renderFamilyTreeRegex = /const renderFamilyTree[\s\S]*?^  \);/m;
const renderFamilyTreeMatch = content.match(renderFamilyTreeRegex);
const renderFamilyTreeFunction = renderFamilyTreeMatch ? renderFamilyTreeMatch[0] : '';

// 构建新的文件内容：
// 1. 文件开头到renderFamilyTree函数之前的内容
// 2. 三个函数的定义
// 3. renderFamilyTree函数
// 4. renderFamilyTree函数之后到getChildren函数之前的内容
const beginning = content.slice(0, renderFamilyTreeStart);
const middle = content.slice(renderFamilyTreeStart + renderFamilyTreeFunction.length, getChildrenStart);

const newContent = beginning + functions + renderFamilyTreeFunction + middle;

// 写入修复后的文件
fs.writeFileSync('d:/Projects/family_site/app/page.tsx', newContent, 'utf8');

console.log('已成功修复函数定义顺序！');
console.log('getChildren函数现在定义在renderFamilyTree函数之前。');
