const fs = require('fs');

// 读取备份文件内容
const backupContent = fs.readFileSync('d:/Projects/family_site/app/page.tsx.bak', 'utf8');

// 定义函数名称和它们在文件中的预期顺序
const functionOrder = ['getChildren', 'getNodesToDelete', 'handleDeleteNode'];

// 存储每个函数的定义
const functionDefinitions = [];

// 对于每个函数，只保留最后一个定义
functionOrder.forEach(funcName => {
  // 使用正则表达式查找所有函数定义
  const regex = new RegExp(`const\s+${funcName}[\s\S]*?^};`, 'gm');
  const matches = backupContent.match(regex);
  
  if (matches && matches.length > 0) {
    // 保留最后一个匹配
    functionDefinitions.push(matches[matches.length - 1]);
    console.log(`保留 ${funcName} 的最后一个定义 (共 ${matches.length} 个)`);
  }
});

// 现在，我们需要构建一个新的文件内容，包含：
// 1. 文件开头到第一个函数定义之前的内容
// 2. 每个函数的最后一个定义
// 3. 最后一个函数定义之后的内容

// 找到第一个函数定义的位置
const firstFunctionIndex = backupContent.indexOf('const ' + functionOrder[0]);

// 找到最后一个函数定义的结束位置
const lastFunctionRegex = new RegExp(`const\s+${functionOrder[functionOrder.length - 1]}[\s\S]*?^};`, 'gm');
const lastFunctionMatches = backupContent.match(lastFunctionRegex);
let lastFunctionEndIndex = backupContent.length;

if (lastFunctionMatches && lastFunctionMatches.length > 0) {
  const lastFunction = lastFunctionMatches[lastFunctionMatches.length - 1];
  lastFunctionEndIndex = backupContent.lastIndexOf(lastFunction) + lastFunction.length;
}

// 构建新的文件内容
const beginning = backupContent.slice(0, firstFunctionIndex);
const end = backupContent.slice(lastFunctionEndIndex);
const functions = functionDefinitions.join('\n\n');

const newContent = beginning + functions + '\n\n' + end;

// 写入新的文件
fs.writeFileSync('d:/Projects/family_site/app/page.tsx', newContent, 'utf8');

console.log('\n修复完成！');

// 验证修复结果
functionOrder.forEach(funcName => {
  const count = (newContent.match(new RegExp(`const\s+${funcName}`, 'g')) || []).length;
  console.log(`${funcName} 函数定义数量: ${count}`);
});
