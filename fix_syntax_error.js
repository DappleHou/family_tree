const fs = require('fs');
const path = require('path');

// 读取文件内容
const filePath = path.join(__dirname, 'app', 'page.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// 修复语法错误：在右花括号和const关键字之间添加换行符
const fixedContent = content.replace(/\}\s*const\s+renderFamilyTree/g, '}\nconst renderFamilyTree');

// 检查是否成功修复
if (content !== fixedContent) {
  // 写入修复后的内容
  fs.writeFileSync(filePath, fixedContent, 'utf8');
  console.log('已成功修复语法错误！');
} else {
  console.log('未找到需要修复的语法错误。');
}
