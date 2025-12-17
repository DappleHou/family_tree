const fs = require('fs');

// 读取完整的备份文件内容
const backupContent = fs.readFileSync('d:/Projects/family_site/app/page.tsx.bak', 'utf8');

// 定义要处理的函数名
const functionsToFix = ['getChildren', 'getNodesToDelete', 'handleDeleteNode'];

// 创建一个新的内容，从备份文件开始
let fixedContent = backupContent;

// 处理每个函数，删除除了最后一个定义之外的所有定义
functionsToFix.forEach(funcName => {
  console.log(`处理 ${funcName} 函数...`);
  
  // 查找所有函数定义的起始位置
  const regex = new RegExp(`const\s+${funcName}\s*=`, 'g');
  const matches = [];
  let match;
  
  while ((match = regex.exec(fixedContent)) !== null) {
    matches.push(match.index);
  }
  
  console.log(`找到 ${matches.length} 个 ${funcName} 函数定义`);
  
  if (matches.length > 1) {
    // 我们需要删除除了最后一个之外的所有定义
    // 从后往前处理，这样索引不会被破坏
    for (let i = matches.length - 2; i >= 0; i--) {
      const startIndex = matches[i];
      
      // 查找这个定义的结束位置
      let endIndex = fixedContent.length;
      
      // 查找下一个函数定义的开始
      if (i < matches.length - 1) {
        endIndex = matches[i + 1];
      }
      
      // 删除这个定义
      fixedContent = fixedContent.slice(0, startIndex) + fixedContent.slice(endIndex);
      console.log(`已删除 ${funcName} 的第 ${i + 1} 个定义`);
    }
  }
});

// 写入修复后的内容
fs.writeFileSync('d:/Projects/family_site/app/page.tsx', fixedContent, 'utf8');

console.log('\n修复完成！');

// 验证修复结果
functionsToFix.forEach(funcName => {
  const count = (fixedContent.match(new RegExp(`const\s+${funcName}`, 'g')) || []).length;
  console.log(`${funcName} 函数定义数量: ${count}`);
});
