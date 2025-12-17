const fs = require('fs');

// 读取当前文件内容
const content = fs.readFileSync('d:/Projects/family_site/app/page.tsx', 'utf8');

// 定义要处理的函数名
const functionsToFix = ['getChildren', 'getNodesToDelete', 'handleDeleteNode'];

let fixedContent = content;

// 处理每个函数，删除除了最后一个定义之外的所有定义
functionsToFix.forEach(funcName => {
  // 使用正则表达式查找所有函数定义
  const regex = new RegExp(`const\s+${funcName}\s*=\s*[\s\S]*?^};`, 'gm');
  const matches = fixedContent.match(regex);
  
  if (matches && matches.length > 1) {
    console.log(`找到 ${matches.length} 个 ${funcName} 函数定义`);
    
    // 保留最后一个定义
    const lastMatch = matches[matches.length - 1];
    
    // 删除所有定义
    fixedContent = fixedContent.replace(regex, '');
    
    // 在合适的位置重新添加最后一个定义（在handleDeleteNode函数之前）
    const handleDeleteNodeIndex = fixedContent.indexOf('const handleDeleteNode');
    if (handleDeleteNodeIndex !== -1) {
      fixedContent = fixedContent.slice(0, handleDeleteNodeIndex) + lastMatch + '\n\n' + fixedContent.slice(handleDeleteNodeIndex);
    }
  }
});

// 写入修复后的内容
fs.writeFileSync('d:/Projects/family_site/app/page.tsx', fixedContent, 'utf8');

console.log('已成功删除重复的函数定义！');

// 验证修复结果
functionsToFix.forEach(funcName => {
  const count = (fixedContent.match(new RegExp(`const\s+${funcName}`, 'g')) || []).length;
  console.log(`${funcName} 函数定义数量: ${count}`);
});
