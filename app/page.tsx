'use client';
import { useState, useEffect } from 'react';
import './globals.css';

interface Person {
  id: string;
  name: string;
  gender: 'M' | 'F';
  birth: string | null;
  death: string | null;
  father: string | null;
  mother: string | null;
  spouse: string | null;
  children: string[] | null;
  note: string | null;
}

// 用于编辑表单的扩展接口，包含临时字段
interface EditPerson extends Partial<Person> {
  _childrenString?: string;
}

interface FamilyData {
  meta: {
    familyName: string;
    origin: string;
    updatedAt: string;
  };
  persons: Person[];
}

export default function Home() {
  const [familyData, setFamilyData] = useState<FamilyData | null>(null);
  const [personMap, setPersonMap] = useState<Map<string, Person>>(new Map());
  const [expandedPersons, setExpandedPersons] = useState<Set<string>>(new Set(['p001']));
  const [selectedPerson, setSelectedPerson] = useState<Person | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editFormData, setEditFormData] = useState<EditPerson>({});
  const [isAddingNode, setIsAddingNode] = useState(false);
  const [newNodeForm, setNewNodeForm] = useState<{
    name: string;
    gender: "M" | "F";
    birth: string;
    death: string;
    father: string | null;
    mother: string | null;
    spouse: string | null;
    children: string;
    note: string;
    setAsParent?: string;
  }>({
    name: '',
    gender: 'M',
    birth: '',
    death: '',
    father: null,
    mother: null,
    spouse: null,
    children: '',
    note: '',
    setAsParent: 'false'
  });
  
  // 搜索状态管理
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Person[]>([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  
  // 图形展示状态管理
  const [showMermaidChart, setShowMermaidChart] = useState(false);
  const [mermaidChartCode, setMermaidChartCode] = useState('');

  // 初始化mermaid库
  useEffect(() => {
    const loadMermaid = async () => {
      if (typeof window !== 'undefined' && showMermaidChart) {
        try {
          // 动态加载mermaid库
          const { default: mermaid } = await import('mermaid');
          
          // 初始化mermaid
          mermaid.initialize({
            startOnLoad: true,
            theme: 'default'
          });
          
          // 渲染图表
          mermaid.contentLoaded();
        } catch (error) {
          console.error('Failed to load mermaid:', error);
        }
      }
    };
    
    loadMermaid();
  }, [showMermaidChart]);
  
  // 处理搜索查询变化
  const handleSearchQueryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    
    if (!familyData || !query.trim()) {
      setSearchResults([]);
      return;
    }
    
    // 获取所有匹配的人物
    const results = familyData.persons.filter(p => 
      p.name.includes(query) || p.id.includes(query)
    );
    setSearchResults(results);
    setShowSearchResults(true);
  };

  // 生成Mermaid图代码
  const generateMermaidChart = (personId: string) => {
    if (!familyData) return;
    
    const person = familyData.persons.find(p => p.id === personId);
    if (!person) return;
    
    let chartCode = 'graph TD\n';
    
    // 添加当前节点
    chartCode += `    ${person.id}(${person.name})\n`;
    
    // 获取一级子节点
    const children = getChildren(person.id);
    
    // 添加一级子节点和关系
    children.forEach(child => {
      chartCode += `    ${child.id}(${child.name})\n`;
      chartCode += `    ${person.id} --> ${child.id}\n`;
      
      // 获取二级子节点（孙节点）
      const grandchildren = getChildren(child.id);
      
      // 添加二级子节点和关系
      grandchildren.forEach(grandchild => {
        chartCode += `    ${grandchild.id}(${grandchild.name})\n`;
        chartCode += `    ${child.id} --> ${grandchild.id}\n`;
      });
    });
    
    setMermaidChartCode(chartCode);
    setShowMermaidChart(true);
  };

  // 处理图形展示按钮点击
  const handleShowMermaidChart = () => {
    if (selectedPerson) {
      generateMermaidChart(selectedPerson.id);
    }
  };

  // 处理搜索结果点击
  const handleSearchResultClick = (person: Person) => {
    locatePerson(person.id);
    setSearchQuery(person.name);
    setShowSearchResults(false);
  };

  // 处理搜索表单提交
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchResults.length > 0) {
      handleSearchResultClick(searchResults[0]);
    }
  };

  // 定位并展开人物
  const locatePerson = (personId: string) => {
    if (!familyData) return;
    const person = familyData.persons.find(p => p.id === personId);
    if (!person) return;

    // 展开路径上的所有人物
    const path = new Set<string>();
    let current: Person | undefined = person;
    while (current) {
      path.add(current.id);
      // 先检查current是否有father和mother，避免undefined检查
      const fatherId: string | null = current.father;
      const motherId: string | null = current.mother;
      
      const father: Person | undefined = fatherId ? familyData.persons.find(p => p.id === fatherId) : undefined;
      const mother: Person | undefined = motherId ? familyData.persons.find(p => p.id === motherId) : undefined;
      
      if (!father && !mother) break;
      current = father || mother;
    }

    setExpandedPersons(new Set(path));
    setSelectedPerson(person);
  };

  // 加载数据
  const loadData = async () => {
    try {
      // 首先检查localStorage中是否有数据
      const localStorageData = localStorage.getItem('familyData');
      
      if (localStorageData) {
        // 如果有，使用localStorage中的数据
        const data = JSON.parse(localStorageData);
        setFamilyData(data);
        
        // 构建personMap
        const map = new Map<string, Person>();
        data.persons.forEach((person: Person) => {
          map.set(person.id, person);
        });
        setPersonMap(map);
        
        // 默认选择第一个人物
        if (data.persons.length > 0) {
          setSelectedPerson(data.persons[0]);
        }
      } else {
        // 如果没有，从JSON文件加载
        const response = await fetch('/data/family.json');
        const data = await response.json();
        setFamilyData(data);
        
        // 构建personMap
        const map = new Map<string, Person>();
        data.persons.forEach((person: Person) => {
          map.set(person.id, person);
        });
        setPersonMap(map);
        
        // 默认选择第一个人物
        if (data.persons.length > 0) {
          setSelectedPerson(data.persons[0]);
        }
        
        // 将数据保存到localStorage
        localStorage.setItem('familyData', JSON.stringify(data));
      }
    } catch (error) {
      console.error('Failed to load family data:', error);
    }
  };

  // 组件挂载时加载数据
  useEffect(() => {
    loadData();
  }, []);



  // 刷新数据函数
  const handleRefreshData = () => {
    // 清除localStorage中的数据，以便重新从JSON文件加载
    localStorage.removeItem('familyData');
    // 重新加载数据
    loadData();
  };

  // 导出localStorage中的JSON数据
  const exportData = () => {
    // 添加调试信息
    console.log('导出功能被调用');
    
    // 从localStorage获取数据
    const dataStr = localStorage.getItem('familyData');
    console.log('localStorage中的数据:', dataStr);
    
    if (!dataStr) {
      console.log('localStorage中没有数据');
      alert('当前没有可导出的数据！');
      return;
    }
    
    try {
      // 将JSON数据转换为Blob
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      console.log('创建的Blob对象:', dataBlob);
      
      // 创建下载链接
      const link = document.createElement('a');
      link.href = URL.createObjectURL(dataBlob);
      link.download = `family_data_${new Date().toISOString().slice(0, 10)}.json`;
      console.log('创建的下载链接:', link);
      
      // 确保链接可见并添加到DOM
      link.style.display = 'block';
      document.body.appendChild(link);
      
      // 模拟点击下载
      link.click();
      console.log('触发下载');
      
      // 清理
      setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);
        console.log('清理完成');
      }, 100);
    } catch (error) {
      console.error('导出过程中发生错误:', error);
      alert('导出失败，请查看控制台获取详细信息！');
    }
  };

  // 处理表单输入变化
  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setEditFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // 处理子女IDs输入变化
  const handleChildrenChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setEditFormData(prev => ({
      ...prev,
      _childrenString: value
    }));
  };

  // 开始编辑
  const startEditing = () => {
    if (!selectedPerson) return;
    
    // 将children数组转换为逗号分隔的字符串
    const childrenString = selectedPerson.children ? selectedPerson.children.join(', ') : '';
    
    setEditFormData({
      ...selectedPerson,
      _childrenString: childrenString
    });
    setIsEditing(true);
  };

  // 保存修改
  const saveChanges = () => {
    if (!familyData || !selectedPerson || !editFormData) return;
    
    // 将_childrenString转换为数组
    const childrenArray = editFormData._childrenString 
      ? editFormData._childrenString.split(',').map(id => id.trim()).filter(id => id) 
      : null;
    
    // 创建更新后的人物数据
    const updatedPerson: Person = {
      ...selectedPerson,
      ...editFormData,
      children: childrenArray
    };
    
    // 更新家族数据
    const updatedFamilyData: FamilyData = {
      ...familyData,
      persons: familyData.persons.map(person => 
        person.id === selectedPerson.id ? updatedPerson : person
      ),
      meta: {
        ...familyData.meta,
        updatedAt: new Date().toISOString()
      }
    };
    
    // 保存到localStorage并更新状态
    localStorage.setItem('familyData', JSON.stringify(updatedFamilyData));
    setFamilyData(updatedFamilyData);
    setSelectedPerson(updatedPerson);
    
    // 更新personMap
    const updatedPersonMap = new Map(personMap);
    updatedPersonMap.set(selectedPerson.id, updatedPerson);
    setPersonMap(updatedPersonMap);
    
    // 退出编辑模式
    setIsEditing(false);
    alert('修改已保存!');
  };

  // 取消编辑
  const cancelEditing = () => {
    setIsEditing(false);
    setEditFormData({});
  };

  // 处理添加节点表单变化
  const handleNewNodeFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setNewNodeForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // 处理添加节点
  const handleAddNode = () => {
    if (!familyData || !selectedPerson) return;
    
    // 生成新节点ID
    const maxId = familyData.persons.reduce((max, person) => {
      const idNum = parseInt(person.id.slice(1));
      return idNum > max ? idNum : max;
    }, 0);
    const newId = `p${String(maxId + 1).padStart(3, '0')}`;
    
    // 解析子女IDs
    const children = newNodeForm.children.trim() ? newNodeForm.children.split(',').map(id => id.trim()).filter(id => id) : null;
    
    // 检查是否需要将新节点设为父节点
    const isParent = newNodeForm.setAsParent === 'true';
    
    // 创建新节点
    const newPerson: Person = {
      id: newId,
      name: newNodeForm.name.trim(),
      gender: newNodeForm.gender,
      birth: newNodeForm.birth.trim() || null,
      death: newNodeForm.death.trim() || null,
      father: isParent ? null : selectedPerson.id, // 将新节点的father设为当前选中节点的id
      mother: isParent ? null : newNodeForm.mother,
      spouse: newNodeForm.spouse,
      children: isParent ? [selectedPerson.id] : children, // 如果是父节点，将当前选中节点设为子节点
      note: newNodeForm.note.trim() || null
    };
    
    // 创建初始更新的家族数据，包含新节点
    const tempFamilyData: FamilyData = {
      ...familyData,
      persons: [...familyData.persons, newPerson],
      meta: {
        ...familyData.meta,
        updatedAt: new Date().toISOString()
      }
    };
    
    // 更新家族数据
    const updatedFamilyData: FamilyData = {
      ...tempFamilyData,
      persons: tempFamilyData.persons.map(p => {
        // 如果是父节点关系，更新当前选中节点的父母信息
        if (isParent && p.id === selectedPerson.id) {
          // 根据新节点的性别设置父或母
          if (newPerson.gender === 'M') {
            return { ...p, father: newId };
          } else {
            return { ...p, mother: newId };
          }
        }
        // 如果是子节点关系，更新当前选中节点的子女列表
        if (!isParent && p.id === selectedPerson.id) {
          return {
            ...p,
            children: p.children ? [...p.children, newId] : [newId]
          };
        }
        return p;
      })
    };
    
    // 保存到localStorage并更新状态
    localStorage.setItem('familyData', JSON.stringify(updatedFamilyData));
    setFamilyData(updatedFamilyData);
    
    // 更新personMap
    const updatedPersonMap = new Map(personMap);
    updatedPersonMap.set(newId, newPerson);
    
    // 更新当前选中节点在personMap中的信息
    const updatedSelectedPerson = updatedFamilyData.persons.find(p => p.id === selectedPerson.id);
    if (updatedSelectedPerson) {
      updatedPersonMap.set(selectedPerson.id, updatedSelectedPerson);
    }
    
    setPersonMap(updatedPersonMap);
    
    // 重置表单并关闭添加模式
    setNewNodeForm({
      name: '',
      gender: 'M',
      birth: '',
      death: '',
      father: null,
      mother: null,
      spouse: null,
      children: '',
      note: '',
      setAsParent: 'false'
    });
    setIsAddingNode(false);
    
    // 展开新添加的节点和其父节点
    setExpandedPersons(prev => {
      const newExpanded = new Set(prev);
      newExpanded.add(newId);
      newExpanded.add(selectedPerson.id);
      return newExpanded;
    });
    
    // 更新选中节点为新添加的节点
    setSelectedPerson(newPerson);
  };

  // 取消添加节点
  const cancelAddingNode = () => {
    setNewNodeForm({
      name: '',
      gender: 'M',
      birth: '',
      death: '',
      father: null,
      mother: null,
      spouse: null,
      children: '',
      note: '',
      setAsParent: 'false'
    });
    setIsAddingNode(false);
  };

  // 获取子女列表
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
            mother: nodesToDelete.includes(person.mother || '') ? null : person.mother,
            // 从children数组中删除所有被删除的节点ID
            children: person.children ? person.children.filter(childId => !nodesToDelete.includes(childId)) : null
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

  // 递归渲染家谱树
  const renderFamilyTree = (personId: string, level: number = 0) => {
    const person = personMap.get(personId);
    if (!person) return null;

    const children = getChildren(personId);
    const isExpanded = expandedPersons.has(personId);

    return (
      <div key={personId} className="pl-4">
        <div
          className={`flex items-center p-2 mb-1 rounded cursor-pointer transition-colors ${selectedPerson?.id === personId ? 'bg-blue-100 dark:bg-blue-900' : 'hover:bg-gray-100 dark:hover:bg-gray-700'}`}
          style={{ marginLeft: `${level * 20}px` }}
          onClick={() => setSelectedPerson(person)}
        >
          {/* 展开/折叠按钮 */}
          {children.length > 0 && (
            <span
              className="mr-2 text-gray-500"
              onClick={(e) => {
                e.stopPropagation();
                setExpandedPersons(prev => {
                  const newSet = new Set(prev);
                  if (newSet.has(personId)) {
                    newSet.delete(personId);
                  } else {
                    newSet.add(personId);
                  }
                  return newSet;
                });
              }}
            >
              {isExpanded ? '▼' : '▶'}
            </span>
          )}
          {/* 人物信息 */}
          <div>
            <span className="font-medium">{person.name}</span>
            <span className="ml-2 text-sm text-gray-500">
              {person.gender === 'M' ? '男' : '女'}
            </span>
            {person.birth && (
              <span className="ml-2 text-sm text-gray-500">{person.birth}年生</span>
            )}
            {person.death && (
              <span className="ml-1 text-sm text-gray-500">-{person.death}年卒</span>
            )}
          </div>
        </div>

        {/* 渲染子女 */}
        {isExpanded && children.length > 0 && (
          <div>
            {children.map(child => renderFamilyTree(child.id, level + 1))}
          </div>
        )}
      </div>
    );
  };

  // 当选中节点变化时，自动设置新节点表单的父节点信息
  useEffect(() => {
    if (selectedPerson) {
      setNewNodeForm(prev => ({
        ...prev,
        father: prev.father || selectedPerson.id,
        mother: prev.mother || selectedPerson.id
      }));
    }
  }, [selectedPerson]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 text-gray-900 dark:text-gray-100">
      <div className="container mx-auto px-4 py-8">
        <header className="mb-8">
          <div className="flex justify-between items-center mb-2">
            <h1 className="text-4xl font-bold">家谱树</h1>
            <div className="flex gap-2">
              <button
                onClick={handleRefreshData}
                className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700"
              >
                刷新数据
              </button>
              <button
                onClick={exportData}
                className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700"
              >
                导出数据
              </button>
            </div>
          </div>
          {familyData && (
            <div className="text-center text-gray-600 dark:text-gray-400">
              <p>{familyData.meta.familyName}</p>
              <p>祖籍: {familyData.meta.origin}</p>
              <p>最后更新: {new Date(familyData.meta.updatedAt).toLocaleString()}</p>
            </div>
          )}
        </header>

        <div className="flex flex-col md:flex-row gap-8">
          {/* 左侧家谱树 */}
          <div className="md:w-1/2 bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-2xl font-bold">家族成员</h2>
              <div className="relative">
                <form onSubmit={handleSearchSubmit}>
                  <input
                    type="text"
                    placeholder="搜索姓名或ID"
                    className="px-3 py-1 border border-gray-300 rounded-md dark:bg-gray-700 dark:border-gray-600"
                    value={searchQuery}
                    onChange={handleSearchQueryChange}
                    onFocus={() => setShowSearchResults(searchQuery.trim() !== '')}
                    onBlur={() => setTimeout(() => setShowSearchResults(false), 200)}
                  />
                </form>
                {showSearchResults && searchResults.length > 0 && (
                  <div className="absolute right-0 mt-1 w-64 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg z-10">
                    {searchResults.map(person => (
                      <div
                        key={person.id}
                        className="px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-600 cursor-pointer"
                        onClick={() => handleSearchResultClick(person)}
                      >
                        <div className="font-medium">{person.name}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">{person.id} - {person.gender === 'M' ? '男' : '女'}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            {familyData && familyData.persons.length > 0 ? (
              <div className="max-h-[calc(100vh-250px)] overflow-y-auto">
                {/* 找到所有根节点（没有父亲和母亲的人） */}
                {familyData.persons
                  .filter(person => person.father === null && person.mother === null)
                  .map(rootPerson => renderFamilyTree(rootPerson.id))
                }
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                暂无家族成员数据
              </div>
            )}
          </div>

          {/* 右侧详细信息和编辑区域 */}
          <div className="md:w-1/2 bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
            {selectedPerson ? (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-2xl font-bold">详细信息</h2>
                  <div className="flex space-x-2">
                    <button
                      onClick={startEditing}
                      className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
                    >
                      编辑
                    </button>
                    <button
                      onClick={handleDeleteNode}
                      className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700"
                    >
                      删除节点
                    </button>
                    <button
                      onClick={() => setIsAddingNode(!isAddingNode)}
                      className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700"
                    >
                      {isAddingNode ? '取消添加' : '添加节点'}
                    </button>
                    <button
                      onClick={handleShowMermaidChart}
                      className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-purple-600 hover:bg-purple-700"
                    >
                      图形展示
                    </button>
                  </div>
                </div>

                {/* 添加节点表单 */}
                {isAddingNode && (
                  <div className="mt-4 p-4 border border-gray-300 rounded-md">
                    <h3 className="text-lg font-medium mb-4">添加新节点</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">姓名</label>
                        <input
                          type="text"
                          name="name"
                          value={newNodeForm.name}
                          onChange={handleNewNodeFormChange}
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">性别</label>
                        <select
                          name="gender"
                          value={newNodeForm.gender}
                          onChange={handleNewNodeFormChange}
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                        >
                          <option value="M">男</option>
                          <option value="F">女</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">出生年份</label>
                        <input
                          type="text"
                          name="birth"
                          value={newNodeForm.birth}
                          onChange={handleNewNodeFormChange}
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">去世年份</label>
                        <input
                          type="text"
                          name="death"
                          value={newNodeForm.death}
                          onChange={handleNewNodeFormChange}
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">子女IDs (逗号分隔)</label>
                        <input
                          type="text"
                          name="children"
                          value={newNodeForm.children}
                          onChange={handleNewNodeFormChange}
                          placeholder="如：p003, p004"
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                        />
                      </div>
                      {selectedPerson && !selectedPerson.father && !selectedPerson.mother && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">将新节点设为父节点</label>
                          <select
                            name="setAsParent"
                            value={newNodeForm.setAsParent || 'false'}
                            onChange={handleNewNodeFormChange}
                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                          >
                            <option value="false">否</option>
                            <option value="true">是</option>
                          </select>
                        </div>
                      )}
                    </div>
                    <div className="mt-4">
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">备注</label>
                      <textarea
                        name="note"
                        value={newNodeForm.note}
                        onChange={handleNewNodeFormChange}
                        rows={3}
                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                      ></textarea>
                    </div>
                    <div className="mt-4">
                      <button
                        onClick={handleAddNode}
                        className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
                      >
                        确定添加
                      </button>
                      <button
                        onClick={cancelAddingNode}
                        className="ml-2 px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700"
                      >
                        取消
                      </button>
                    </div>
                  </div>
                )}

                {/* 人物信息展示 */}
                {!isEditing && (
                  <div className="mt-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">ID</label>
                        <p className="mt-1">{selectedPerson.id}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">姓名</label>
                        <p className="mt-1">{selectedPerson.name}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">性别</label>
                        <p className="mt-1">{selectedPerson.gender === 'M' ? '男' : '女'}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">出生年份</label>
                        <p className="mt-1">{selectedPerson.birth || '未知'}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">去世年份</label>
                        <p className="mt-1">{selectedPerson.death || '未知'}</p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">配偶</label>
                        <p className="mt-1">
                          {selectedPerson.spouse ? (
                            <span
                              className="text-blue-600 cursor-pointer hover:underline"
                              onClick={() => locatePerson(selectedPerson.spouse!)}
                            >
                              {personMap.get(selectedPerson.spouse)?.name || selectedPerson.spouse}
                            </span>
                          ) : (
                            '未知'
                          )}
                        </p>
                      </div>
                    </div>

                    {/* 父母信息 */}
                    <div className="mt-4">
                      <h3 className="text-lg font-bold mb-2">父母信息</h3>
                      <div className="grid grid-cols-2 gap-4">
                        {(function () {
                          const fatherId = selectedPerson.father;
                          const father = fatherId ? personMap.get(fatherId) : null;
                          return (
                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">父亲</label>
                              <p className="mt-1">
                                {father ? (
                                  <span
                                    className="text-blue-600 cursor-pointer hover:underline"
                                    onClick={() => locatePerson(fatherId!)}
                                  >
                                    {father.name} (ID: {father.id})
                                  </span>
                                ) : (
                                  '未知'
                                )}
                              </p>
                            </div>
                          );
                        })()}

                        {(function () {
                          const motherId = selectedPerson.mother;
                          const mother = motherId ? personMap.get(motherId) : null;
                          return (
                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">母亲</label>
                              <p className="mt-1">
                                {mother ? (
                                  <span
                                    className="text-blue-600 cursor-pointer hover:underline"
                                    onClick={() => locatePerson(motherId!)}
                                  >
                                    {mother.name} (ID: {mother.id})
                                  </span>
                                ) : (
                                  '未知'
                                )}
                              </p>
                            </div>
                          );
                        })()}
                      </div>
                    </div>

                    {/* 备注信息 */}
                    {selectedPerson.note && (
                      <div className="mt-4">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">备注</label>
                        <p className="mt-1 p-2 bg-gray-100 dark:bg-gray-700 rounded">{selectedPerson.note}</p>
                      </div>
                    )}

                    {/* 子女信息 */}
                    <div className="mt-4">
                      <h3 className="text-lg font-bold mb-2">子女信息</h3>
                      <div className="grid grid-cols-2 gap-4">
                        {(() => {
                          const children = getChildren(selectedPerson.id);
                          if (children.length === 0) {
                            return (
                              <div className="col-span-2">
                                <p className="text-gray-500">暂无子女信息</p>
                              </div>
                            );
                          }
                          return children.map((child) => (
                            <div key={child.id}>
                              <p className="mt-1">
                                <span
                                  className="text-blue-600 cursor-pointer hover:underline"
                                  onClick={() => locatePerson(child.id)}
                                >
                                  {child.name} (ID: {child.id})
                                </span>
                                <span className="ml-2 text-sm text-gray-500">
                                  {child.gender === 'M' ? '男' : '女'}
                                </span>
                              </p>
                            </div>
                          ));
                        })()}
                      </div>
                    </div>

                    {/* Mermaid图弹窗展示 */}
                    {showMermaidChart && (
                      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
                        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
                          <div className="flex justify-between items-center p-4 border-b border-gray-300 dark:border-gray-700">
                            <h3 className="text-xl font-bold text-gray-800 dark:text-white">图形展示</h3>
                            <button
                              onClick={() => setShowMermaidChart(false)}
                              className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-md text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700"
                            >
                              关闭
                            </button>
                          </div>
                          <div className="p-6">
                            <div
                              id="mermaid-chart"
                              className="bg-white dark:bg-gray-800 p-4 rounded-md shadow"
                              dangerouslySetInnerHTML={{ __html: `<pre class="mermaid">${mermaidChartCode}</pre>` }}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 编辑表单 */}
                {isEditing && (
                  <div className="mt-4 p-4 border border-gray-300 rounded-md">
                    <h3 className="text-lg font-medium mb-4">编辑人物信息</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">ID</label>
                        <input
                          type="text"
                          name="id"
                          value={editFormData.id || ''}
                          onChange={handleFormChange}
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 dark:bg-gray-700 dark:border-gray-600"
                          disabled
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">姓名</label>
                        <input
                          type="text"
                          name="name"
                          value={editFormData.name || ''}
                          onChange={handleFormChange}
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 dark:bg-gray-700 dark:border-gray-600"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">性别</label>
                        <select
                          name="gender"
                          value={editFormData.gender || 'M'}
                          onChange={handleFormChange}
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 dark:bg-gray-700 dark:border-gray-600"
                        >
                          <option value="M">男</option>
                          <option value="F">女</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">出生年份</label>
                        <input
                          type="text"
                          name="birth"
                          value={editFormData.birth || ''}
                          onChange={handleFormChange}
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 dark:bg-gray-700 dark:border-gray-600"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">去世年份</label>
                        <input
                          type="text"
                          name="death"
                          value={editFormData.death || ''}
                          onChange={handleFormChange}
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 dark:bg-gray-700 dark:border-gray-600"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">配偶ID</label>
                        <input
                          type="text"
                          name="spouse"
                          value={editFormData.spouse || ''}
                          onChange={handleFormChange}
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 dark:bg-gray-700 dark:border-gray-600"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">父亲ID</label>
                        <input
                          type="text"
                          name="father"
                          value={editFormData.father || ''}
                          onChange={handleFormChange}
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 dark:bg-gray-700 dark:border-gray-600"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">母亲ID</label>
                        <input
                          type="text"
                          name="mother"
                          value={editFormData.mother || ''}
                          onChange={handleFormChange}
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 dark:bg-gray-700 dark:border-gray-600"
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">子女IDs (逗号分隔)</label>
                        <input
                          type="text"
                          name="children"
                          value={editFormData._childrenString || ''}
                          onChange={handleChildrenChange}
                          className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 dark:bg-gray-700 dark:border-gray-600"
                          placeholder="如：p003, p004"
                        />
                      </div>
                    </div>
                    <div className="mt-4">
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">备注</label>
                      <textarea
                        name="note"
                        value={editFormData.note || ''}
                        onChange={handleFormChange}
                        rows={3}
                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 dark:bg-gray-700 dark:border-gray-600"
                      ></textarea>
                    </div>
                    <div className="mt-4">
                      <button
                        onClick={saveChanges}
                        className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
                      >
                        保存修改
                      </button>
                      <button
                        onClick={cancelEditing}
                        className="ml-2 px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700"
                      >
                        取消
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                请点击左侧人物查看详情
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  // 获取子女列表
  ;

}