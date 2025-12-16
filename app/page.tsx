'use client';
import { useState, useEffect } from 'react';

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
  const [generations, setGenerations] = useState<Map<number, Person[]>>(new Map());
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Person[]>([]);

  // 搜索处理函数
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    
    if (!query.trim() || !familyData) {
      setSearchResults([]);
      return;
    }
    
    // 搜索匹配的人物
    const results = familyData.persons.filter(person => 
      person.name.toLowerCase().includes(query.toLowerCase())
    );
    setSearchResults(results);
  };

  // 定位到搜索结果节点
  const locatePerson = (person: Person) => {
    if (!personMap) return;
    
    // 展开人物的所有祖先节点
    const ancestors = new Set<string>();
    let current: Person | null = person;
    
    while (current) {
      ancestors.add(current.id);
      if (current.father) {
        current = personMap.get(current.father) || null;
      } else {
        break;
      }
    }
    
    // 更新展开状态和选中状态
    setExpandedPersons(new Set([...expandedPersons, ...ancestors]));
    setSelectedPerson(person);
    
    // 滚动到选中的人物元素
    setTimeout(() => {
      const element = document.getElementById(`person-${person.id}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
  };

  // 加载JSON数据
  useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch('/data/family.json');
        const data = await res.json();
        setFamilyData(data);
        
        // 创建人物索引
        const map = new Map<string, Person>();
        data.persons.forEach((person: Person) => map.set(person.id, person));
        setPersonMap(map);
        
        // 计算世代并分组
        const genMap = calculateGenerations(data.persons);
        setGenerations(genMap);
        
        // 默认选择根节点
        const root = data.persons.find((p: Person) => p.father === null && p.mother === null);
        if (root) setSelectedPerson(root);
      } catch (error) {
        console.error('数据加载过程中发生错误:', error);
      }
    }
    loadData();
  }, []);

  // 计算世代
  const calculateGenerations = (persons: Person[]): Map<number, Person[]> => {
    const genMap = new Map<number, Person[]>();
    const map = new Map<string, Person>();
    
    // 首先创建映射
    persons.forEach(p => map.set(p.id, p));
    
    // 计算每个人的世代
    const getGeneration = (person: Person): number => {
      if (person.father === null && person.mother === null) return 1;
      
      let fatherGen = 0;
      let motherGen = 0;
      
      // 安全检查：确保父人物存在
      if (person.father) {
        const father = map.get(person.father);
        if (father) {
          fatherGen = getGeneration(father);
        }
      }
      
      // 安全检查：确保母人物存在
      if (person.mother) {
        const mother = map.get(person.mother);
        if (mother) {
          motherGen = getGeneration(mother);
        }
      }
      
      return Math.max(fatherGen, motherGen) + 1;
    };
    
    // 按世代分组
    persons.forEach(person => {
      try {
        const gen = getGeneration(person);
        if (!genMap.has(gen)) {
          genMap.set(gen, []);
        }
        genMap.get(gen)!.push(person);
      } catch (error) {
        console.error(`计算人物 ${person.id} (${person.name}) 的世代时出错:`, error);
        // 如果计算出错，默认放在第1代
        if (!genMap.has(1)) {
          genMap.set(1, []);
        }
        genMap.get(1)!.push(person);
      }
    });
    
    return genMap;
  };

  // 处理人物点击
  const handlePersonClick = (person: Person) => {
    setSelectedPerson(person);
    toggleExpand(person.id);
  };

  // 切换展开/折叠
  const toggleExpand = (personId: string) => {
    const newExpanded = new Set(expandedPersons);
    if (newExpanded.has(personId)) {
      newExpanded.delete(personId);
    } else {
      newExpanded.add(personId);
    }
    setExpandedPersons(newExpanded);
  };

  // 获取人物的子节点
  const getChildren = (person: Person): Person[] => {
    if (!person.children) return [];
    return person.children
      .map(childId => personMap.get(childId))
      .filter((child): child is Person => child !== undefined);
  };

  // 渲染家谱树
  const renderTree = (person: Person, level: number = 1) => {
    const children = getChildren(person);
    const isExpanded = expandedPersons.has(person.id);
    const hasChildren = children.length > 0;

    return (
      <div key={person.id} className="mb-2">
        <div 
          id={`person-${person.id}`}
          className={`flex items-center cursor-pointer p-2 rounded-md transition-colors ${selectedPerson?.id === person.id ? 'bg-blue-50 dark:bg-blue-900/20' : 'hover:bg-gray-50 dark:hover:bg-gray-800'}`}
          onClick={() => handlePersonClick(person)}
        >
          <div className="w-4 h-4 mr-2 flex items-center justify-center">
            {hasChildren && (
              <span className="text-sm">{isExpanded ? '▼' : '▶'}</span>
            )}
            {!hasChildren && <span className="w-4"></span>}
          </div>
          <div className="ml-4" style={{ marginLeft: `${(level - 1) * 24}px` }}>
            <div className="flex flex-col">
              <span className="font-medium">{person.name}</span>
              <span className="text-xs text-gray-500">
                {person.birth} {person.death ? `–${person.death}` : ''}
              </span>
            </div>
          </div>
        </div>
        
        {isExpanded && hasChildren && (
          <div className="ml-4">
            {children.map(child => renderTree(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  // 获取配偶信息
  // 不再需要getSpouses函数，因为spouse直接是字符串

  if (!familyData) {
    return <div className="flex items-center justify-center min-h-screen">加载中...</div>;
  }

  // 找到根节点
  const rootPersons = familyData.persons.filter(p => p.father === null && p.mother === null);

  return (
    <div className="flex min-h-screen bg-zinc-50 dark:bg-black font-sans">
      <main className="flex w-full max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* 左侧：家谱树 */}
        <div className="w-1/2 pr-8 border-r border-gray-200 dark:border-gray-800">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{familyData.meta.familyName}</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              祖籍：{familyData.meta.origin} | 更新日期：{familyData.meta.updatedAt}
            </p>
          </div>
          
          {/* 搜索框 */}
          <div className="mb-4">
            <div className="relative">
              <input
                type="text"
                placeholder="搜索家族成员..."
                value={searchQuery}
                onChange={handleSearch}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-white"
              />
              {searchResults.length > 0 && (
                <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-md shadow-lg max-h-60 overflow-y-auto">
                  {searchResults.map(result => (
                    <div
                      key={result.id}
                      className="px-4 py-2 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 flex justify-between items-center"
                      onClick={() => {
                        locatePerson(result);
                        setSearchQuery('');
                        setSearchResults([]);
                      }}
                    >
                      <div>
                        <span className="font-medium">{result.name}</span>
                        <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">
                          {result.birth} {result.death ? `–${result.death}` : ''}
                        </span>
                      </div>
                      <span className="text-xs text-gray-400 dark:text-gray-500">点击定位</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-900 rounded-lg shadow-sm p-4">
            <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">世代家谱树</h2>
            <div className="overflow-y-auto max-h-[600px]">
              {rootPersons.map(root => renderTree(root))}
            </div>
          </div>
        </div>

        {/* 右侧：人物详情 */}
        <div className="w-1/2 pl-8">
          <div className="bg-white dark:bg-gray-900 rounded-lg shadow-sm p-6">
            <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">人物详情</h2>
            
            {selectedPerson ? (
              <div className="space-y-4">
                <div>
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{selectedPerson.name}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {selectedPerson.gender === 'M' ? '男性' : '女性'}
                  </p>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400">出生日期</h4>
                    <p className="text-gray-900 dark:text-white">{selectedPerson.birth || '未知'}</p>
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400">逝世日期</h4>
                    <p className="text-gray-900 dark:text-white">{selectedPerson.death || '在世'}</p>
                  </div>
                </div>
                
                {selectedPerson.note && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400">备注</h4>
                    <p className="text-gray-900 dark:text-white">{selectedPerson.note}</p>
                  </div>
                )}
                
                {/* 父母信息 */}
                <div>
                  <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">父母</h4>
                  <div className="flex gap-4">
                    {selectedPerson.father && personMap.get(selectedPerson.father) && (
                      <div 
                        className="cursor-pointer text-blue-600 dark:text-blue-400 hover:underline"
                        onClick={() => handlePersonClick(personMap.get(selectedPerson.father)!)}
                      >
                        {personMap.get(selectedPerson.father)?.name}
                      </div>
                    )}
                    {selectedPerson.mother && personMap.get(selectedPerson.mother) && (
                      <div 
                        className="cursor-pointer text-blue-600 dark:text-blue-400 hover:underline"
                        onClick={() => handlePersonClick(personMap.get(selectedPerson.mother)!)}
                      >
                        {personMap.get(selectedPerson.mother)?.name}
                      </div>
                    )}
                  </div>
                </div>
                
                {/* 配偶信息 */}
                {selectedPerson.spouse && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">配偶</h4>
                    <div className="flex gap-4">
                      <div className="text-gray-900 dark:text-white">
                        {selectedPerson.spouse}
                      </div>
                    </div>
                  </div>
                )}
                
                {/* 子女信息 */}
                {(() => {
                  const children = getChildren(selectedPerson);
                  if (children.length > 0) {
                    return (
                      <div>
                        <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">子女</h4>
                        <div className="flex flex-wrap gap-4">
                          {children.map(child => (
                            <div 
                              key={child.id}
                              className="cursor-pointer text-blue-600 dark:text-blue-400 hover:underline"
                              onClick={() => handlePersonClick(child)}
                            >
                              {child.name}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  }
                })()}
              </div>
            ) : (
              <div className="text-gray-500 dark:text-gray-400">
                请点击左侧人物查看详情
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}