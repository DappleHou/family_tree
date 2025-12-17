const fs = require('fs');

// 读取当前文件内容
const content = fs.readFileSync('d:/Projects/family_site/app/page.tsx', 'utf8');

// 定义要处理的函数名
const functionsToFix = ['getChildren', 'getNodesToDelete', 'handleDeleteNode'];

// 首先备份当前文件
fs.writeFileSync('d:/Projects/family_site/app/page.tsx.bak5', content, 'utf8');

// 从备份文件中提取完整的函数定义
const backupContent = fs.readFileSync('d:/Projects/family_site/app/page.tsx.bak', 'utf8');

// 创建一个对象来存储每个函数的最后一个定义
const lastDefinitions = {};

// 提取每个函数的最后一个定义
functionsToFix.forEach(funcName => {
  // 查找所有函数定义的起始位置
  const regex = new RegExp(`const\s+${funcName}\s*=`, 'g');
  const matches = [];
  let match;
  
  while ((match = regex.exec(backupContent)) !== null) {
    matches.push(match.index);
  }
  
  if (matches.length > 0) {
    // 获取最后一个定义的起始位置
    const lastMatchIndex = matches[matches.length - 1];
    
    // 查找该定义的结束位置（下一个函数定义的开始或文件结束）
    let endIndex = backupContent.length;
    
    // 查找下一个函数定义的开始
    const nextFunctionRegex = /^\s*const\s+\w+\s*=/m;
    const nextFunctionMatch = nextFunctionRegex.exec(backupContent.slice(lastMatchIndex));
    
    if (nextFunctionMatch) {
      endIndex = lastMatchIndex + nextFunctionMatch.index;
    }
    
    // 提取函数定义
    lastDefinitions[funcName] = backupContent.slice(lastMatchIndex, endIndex).trim();
    console.log(`已提取 ${funcName} 的最后一个定义`);
  }
});

// 从当前文件中删除所有指定的函数定义
let fixedContent = content;
functionsToFix.forEach(funcName => {
  const regex = new RegExp(`const\s+${funcName}[\s\S]*?^};\s*`, 'gm');
  fixedContent = fixedContent.replace(regex, '');
});

// 在合适的位置重新添加所有函数定义（在handleDeleteNode原来的位置）
const handleDeleteNodeIndex = fixedContent.indexOf('const handleDeleteNode');

if (handleDeleteNodeIndex !== -1) {
  // 构建函数定义字符串
  const functionDefinitions = functionsToFix.map(funcName => lastDefinitions[funcName]).join('\n\n');
  
  // 插入函数定义
  fixedContent = fixedContent.slice(0, handleDeleteNodeIndex) + functionDefinitions + '\n\n' + fixedContent.slice(handleDeleteNodeIndex);
} else {
  // 如果找不到，就添加到文件末尾
  const functionDefinitions = functionsToFix.map(funcName => lastDefinitions[funcName]).join('\n\n');
  fixedContent += '\n\n' + functionDefinitions;
}

// 写入修复后的内容
fs.writeFileSync('d:/Projects/family_site/app/page.tsx', fixedContent, 'utf8');

console.log('已成功修复重复的函数定义！');

// 验证修复结果
functionsToFix.forEach(funcName => {
  const count = (fixedContent.match(new RegExp(`const\s+${funcName}`, 'g')) || []).length;
  console.log(`${funcName} 函数定义数量: ${count}`);
});
