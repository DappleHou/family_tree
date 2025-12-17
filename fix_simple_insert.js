const fs = require('fs');

// 读取当前文件内容
const content = fs.readFileSync('d:/Projects/family_site/app/page.tsx', 'utf8');

// 定义需要插入的函数
const functionsToInsert = `// 获取子女列表
const getChildren = (personId: string) => {
  if (!familyData) return [];
  return familyData.persons.filter(person => 
    person.father === personId || person.mother === personId
  );
};

// 递归获取所有需要删除的节点ID（包括目标节点及其所有后代）
const getNodesToDelete = (personId: string): string[] => {
  const nodesToDelete: string[] = [personId];
  
  // 获取该节点的所有直接子节点
  const children = getChildren(personId);
  
  // 递归获取子节点的所有后代
  children.forEach(child => {
    nodesToDelete.push(...getNodesToDelete(child.id));
  });
  
  return nodesToDelete;
};

// 删除节点功能
const handleDeleteNode = () => {
  if (!familyData || !selectedPerson) return;
  
  // 确认用户是否真的要删除
  if (!window.confirm('确定要删除该节点及其所有子节点吗？此操作不可恢复！')) {
    return;
  }
  
  try {
    // 获取所有需要删除的节点ID
    const nodesToDelete = getNodesToDelete(selectedPerson.id);
    console.log('需要删除的节点:', nodesToDelete);
    
    // 更新家族数据
    const updatedFamilyData: FamilyData = {
      ...familyData,
      // 过滤掉需要删除的节点
      persons: familyData.persons.filter(person => !nodesToDelete.includes(person.id)),
      // 更新最后更新时间
      meta: {
        ...familyData.meta,
        updatedAt: new Date().toISOString()
      }
    };
    
    // 更新剩余节点的父节点信息
    const finalFamilyData: FamilyData = {
      ...updatedFamilyData,
      persons: updatedFamilyData.persons.map(person => {
        // 如果该节点的父亲或母亲在删除列表中，将其设为null
        const updatedPerson = {
          ...person,
          father: nodesToDelete.includes(person.father || '') ? null : person.father,
          mother: nodesToDelete.includes(person.mother || '') ? null : person.mother
        };
        return updatedPerson;
      })
    };
    
    // 更新状态
    setFamilyData(finalFamilyData);
    setPersonMap(new Map(finalFamilyData.persons.map(person => [person.id, person])));
    
    // 如果删除的是当前选中的节点，取消选中
    if (nodesToDelete.includes(selectedPerson.id)) {
      setSelectedPerson(null);
    }
    
    // 保存到localStorage
    localStorage.setItem('familyData', JSON.stringify(finalFamilyData));
    
    alert('节点及其子节点已成功删除！');
  } catch (error) {
    console.error('删除节点时发生错误:', error);
    alert('删除失败，请查看控制台获取详细信息！');
  }
};
`;

// 找到renderFamilyTree函数的开始位置
const renderFamilyTreeStart = content.indexOf('// 递归渲染家谱树');

// 构建新的文件内容：
// 1. 文件开头到renderFamilyTree函数之前的内容
// 2. 需要插入的函数
// 3. renderFamilyTree函数之后的内容
const beginning = content.slice(0, renderFamilyTreeStart);
const end = content.slice(renderFamilyTreeStart);

const newContent = beginning + functionsToInsert + end;

// 写入修复后的文件
fs.writeFileSync('d:/Projects/family_site/app/page.tsx', newContent, 'utf8');

console.log('已成功在renderFamilyTree函数之前插入了必要的函数定义！');
