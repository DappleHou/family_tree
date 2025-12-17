const fs = require('fs');
const path = require('path');

// 读取当前文件内容
const filePath = path.join(__dirname, 'app', 'page.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// 定义要修复的函数
const functions = ['getChildren', 'getNodesToDelete', 'handleDeleteNode'];

// 找到第一个函数块的开始
const firstGetChildren = content.indexOf('const getChildren');
if (firstGetChildren === -1) {
  console.log('未找到getChildren函数定义');
  process.exit(1);
}

// 找到第二个函数块的开始
const secondGetChildren = content.indexOf('const getChildren', firstGetChildren + 1);
if (secondGetChildren === -1) {
  console.log('未找到重复的getChildren函数定义');
  process.exit(0);
}

// 找到第二个函数块中最后一个函数的结束位置
let lastFuncEnd = content.indexOf('const handleDeleteNode', secondGetChildren) + 'const handleDeleteNode'.length;
let braceCount = 0;
let inComment = false;
let inString = false;
let stringChar = '';

for (let i = lastFuncEnd; i < content.length; i++) {
  const char = content[i];
  
  // 处理注释
  if (!inString) {
    if (char === '/' && content[i+1] === '/') {
      inComment = true;
    } else if (char === '\n' && inComment) {
      inComment = false;
    } else if (char === '/' && content[i+1] === '*') {
      inComment = true;
      i++;
    } else if (char === '*' && content[i+1] === '/') {
      inComment = false;
      i++;
    }
  }
  
  // 处理字符串
  if (!inComment) {
    if ((char === '"' || char === "'") && (content[i-1] !== '\\' || (content[i-1] === '\\' && content[i-2] === '\\'))) {
      if (inString) {
        if (char === stringChar) {
          inString = false;
        }
      } else {
        inString = true;
        stringChar = char;
      }
    }
  }
  
  // 处理括号
  if (!inComment && !inString) {
    if (char === '{') {
      braceCount++;
    } else if (char === '}') {
      braceCount--;
      if (braceCount === 0) {
        lastFuncEnd = i + 1;
        break;
      }
    }
  }
}

// 构建修复后的内容：保留第一个函数块，删除第二个
const fixedContent = content.substring(0, secondGetChildren) + content.substring(lastFuncEnd);

// 写入修复后的内容
fs.writeFileSync(filePath, fixedContent, 'utf8');
console.log('已成功删除重复的函数定义！');

// 验证修复结果
functions.forEach(funcName => {
  const count = (fixedContent.match(new RegExp(`const ${funcName} =`, 'g')) || []).length;
  console.log(`${funcName} 函数定义数量: ${count}`);
});