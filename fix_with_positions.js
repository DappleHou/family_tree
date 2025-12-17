const fs = require('fs');

// 读取备份文件内容
const backupContent = fs.readFileSync('d:/Projects/family_site/app/page.tsx.bak', 'utf8');

// 函数定义的位置信息
const functionPositions = {
  getChildren: [11568, 39434],
  getNodesToDelete: [11813, 39679],
  handleDeleteNode: [12178, 40044]
};

// 获取每个函数的结束位置
const getFunctionEndIndex = (startIndex) => {
  let braceCount = 0;
  let inString = false;
  let escapeNext = false;
  
  for (let i = startIndex; i < backupContent.length; i++) {
    const char = backupContent[i];
    
    // 处理字符串和转义字符
    if (char === '"' && !escapeNext) {
      inString = !inString;
    }
    
    escapeNext = char === '\\' && !escapeNext;
    
    // 只在字符串外计算花括号
    if (!inString) {
      if (char === '{') {
        braceCount++;
      } else if (char === '}') {
        braceCount--;
        
        // 当花括号计数回到0，并且前面有分号，说明函数定义结束
        if (braceCount === 0 && backupContent[i + 1] === ';') {
          return i + 2; // 包括分号
        }
      }
    }
  }
  
  return backupContent.length;
};

// 计算每个函数定义的结束位置
const functionRanges = {};
for (const [funcName, positions] of Object.entries(functionPositions)) {
  functionRanges[funcName] = positions.map(pos => {
    const end = getFunctionEndIndex(pos);
    return { start: pos, end };
  });
}

// 构建新的文件内容：
// 1. 文件开头到第一个函数定义之前的内容
// 2. 只保留最后一个函数定义
// 3. 最后一个函数定义之后的内容
const firstFunctionStart = Math.min(...Object.values(functionPositions).flat());
const lastFunction = Object.keys(functionPositions).pop();
const lastFunctionEnd = functionRanges[lastFunction][functionRanges[lastFunction].length - 1].end;

// 构建新内容
let newContent = backupContent.slice(0, firstFunctionStart);

// 添加每个函数的最后一个定义
for (const [funcName, ranges] of Object.entries(functionRanges)) {
  if (ranges.length > 0) {
    const lastRange = ranges[ranges.length - 1];
    newContent += backupContent.slice(lastRange.start, lastRange.end) + '\n\n';
  }
}

// 添加最后一个函数定义之后的内容
newContent += backupContent.slice(lastFunctionEnd);

// 写入修复后的文件
fs.writeFileSync('d:/Projects/family_site/app/page.tsx', newContent, 'utf8');

console.log('已成功修复重复的函数定义！');

// 验证修复结果
Object.keys(functionPositions).forEach(funcName => {
  const count = (newContent.match(new RegExp(`const\s+${funcName}`, 'g')) || []).length;
  console.log(`${funcName} 函数定义数量: ${count}`);
});
