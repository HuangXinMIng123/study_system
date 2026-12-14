/**
 * 教师端主布局组件：提供角色菜单、顶部搜索与通知入口
 */
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { RootState, toggleSidebar } from '../store/store';
import { getCourses } from '../api/modules/courses';
import { getAllStudents } from '../api/modules/students';
import { getUnreadCount } from '../api/modules/messages';
import type { UnreadCount } from '../api/modules/messages';
import NotificationPanel from './NotificationPanel';
import MaterialIcon from './MaterialIcon';

interface SearchResult {
  id: number;
  type: 'course' | 'student';
  label: string;
  detail: string;
}

const MainLayout: React.FC = () => {
  const { sidebarCollapsed } = useSelector((state: RootState) => state.ui);
  const dispatch = useDispatch();
  const location = useLocation();
  const navigate = useNavigate();
  const [expandedMenus, setExpandedMenus] = React.useState<string[]>([]);

  // ====== 通知面板状态 ======
  const [showNotification, setShowNotification] = useState(false);
  const [unreadCount, setUnreadCount] = useState<UnreadCount>({ total: 0, system: 0, student: 0, qa: 0 });
  const bellRef = useRef<HTMLButtonElement>(null);

  // 初始加载未读数
  useEffect(() => {
    getUnreadCount()
      .then(setUnreadCount)
      .catch(() => {/* silent */});
  }, []);

  // ====== 搜索状态 ======
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // 点击外部关闭搜索下拉
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const doSearch = useCallback(async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      setShowSearchDropdown(false);
      return;
    }
    setSearchLoading(true);
    try {
      const [courses, students] = await Promise.allSettled([getCourses(), getAllStudents()]);
      const results: SearchResult[] = [];
      const q = query.toLowerCase();

      if (courses.status === 'fulfilled') {
        courses.value
          .filter(c => c.name.toLowerCase().includes(q) || (c.courseCode && c.courseCode.toLowerCase().includes(q)))
          .slice(0, 5)
          .forEach(c => results.push({ id: c.id, type: 'course', label: c.name, detail: c.courseCode || c.semester }));
      }
      if (students.status === 'fulfilled') {
        students.value
          .filter(s => s.name.toLowerCase().includes(q) || s.studentId.toLowerCase().includes(q))
          .slice(0, 5)
          .forEach(s => results.push({ id: s.id, type: 'student', label: s.name, detail: s.studentId }));
      }
      setSearchResults(results);
      setShowSearchDropdown(true);
    } catch {
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  }, []);

  // FID优化：使用requestIdleCallback延迟搜索
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    // 立即更新UI - 优化FID
    setSearchQuery(val);
    
    if (debounceRef.current) clearTimeout(debounceRef.current);
    
    // 使用requestIdleCallback延迟非关键任务
    debounceRef.current = setTimeout(() => {
      if ('requestIdleCallback' in window) {
        requestIdleCallback(() => doSearch(val));
      } else {
        doSearch(val);
      }
    }, 300);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      doSearch(searchQuery);
    }
  };

  const handleResultClick = (result: SearchResult) => {
    setShowSearchDropdown(false);
    setSearchQuery('');
    if (result.type === 'course') {
      navigate('/courses');
    } else {
      navigate('/students');
    }
  };

  const toggleMenu = (key: string) => {
    setExpandedMenus(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  const isMenuActive = (item: any) => {
    if (item.subItems) {
      return item.subItems.some((sub: any) => location.pathname.startsWith(sub.path));
    }
    return location.pathname.startsWith(item.path);
  };

  interface NavItem {
    key: string;
    label: string;
    icon: string;
    path: string;
    subItems?: NavItem[];
  }

  // 本期已取消独立 ADMIN 管理端界面，仅维护 TEACHER 角色可见菜单
  const roleMenuMap: Record<'TEACHER', NavItem[]> = {
    TEACHER: [
      { key: 'dashboard', label: '工作台', icon: 'dashboard', path: '/dashboard' },
      {
        key: 'comprehensive',
        label: '课程与学生',
        icon: 'library_books',
        path: '/comprehensive',
        subItems: [
          { key: 'courses', label: '课程管理', icon: 'book', path: '/courses' },
          { key: 'students', label: '学生管理', icon: 'group', path: '/students' },
        ],
      },
      {
        key: 'homework-ai',
        label: '作业管理',
        icon: 'assignment',
        path: '/homework-ai',
        subItems: [
          { key: 'homework', label: '作业批改', icon: 'assignment_turned_in', path: '/homework' },
        ],
      },
      { key: 'messages', label: '公告通知', icon: 'chat_bubble', path: '/messages' },
    ],
  };

  const currentRole = (localStorage.getItem('teacher_role') || 'TEACHER').toUpperCase();
  const menuItems = currentRole === 'TEACHER' ? roleMenuMap.TEACHER : [];

  // 自动展开当前激活的菜单
  React.useEffect(() => {
    menuItems.forEach(item => {
      if (item.subItems && isMenuActive(item) && !expandedMenus.includes(item.key)) {
        setExpandedMenus(prev => [...prev, item.key]);
      }
    });
  }, [location.pathname]);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F8F9FA]">
      {/* Sidebar - CLS优化：固定宽度防止布局偏移 */}
      <aside 
        className={`flex flex-col bg-white border-r border-[#DEE2E6] transition-all duration-300 ${sidebarCollapsed ? 'w-20' : 'w-64'}`}
        style={{ 
          contain: 'layout style',
          willChange: 'width',
        }}
      >
        <div className="h-16 flex items-center px-6 border-b border-[#F1F3F5] gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#3B5BDB] flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-blue-200">教</div>
          {!sidebarCollapsed && <span className="text-xl font-bold text-[#3B5BDB]">教师工作台</span>}
        </div>

        <nav className="flex-1 py-6 px-3 flex flex-col gap-1 overflow-y-auto custom-scrollbar">
          {menuItems.map((item) => (
            <div key={item.key}>
              {item.subItems ? (
                <div>
                  <button
                    onClick={() => toggleMenu(item.key)}
                    className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-lg transition-all ${isMenuActive(item)
                      ? 'bg-[#3B5BDB]/10 text-[#3B5BDB]'
                      : 'text-[#868E96] hover:bg-[#F8F9FA] hover:text-[#3B5BDB]'
                      }`}
                  >
                    <div className="flex items-center gap-3">
                      <MaterialIcon name={item.icon} className={isMenuActive(item) ? 'fill-current' : ''} />
                      {!sidebarCollapsed && <span className="font-semibold text-sm">{item.label}</span>}
                    </div>
                    {!sidebarCollapsed && (
                      <MaterialIcon name="expand_more" className={`text-sm transition-transform ${expandedMenus.includes(item.key) ? 'rotate-180' : ''}`} />
                    )}
                  </button>
                  {!sidebarCollapsed && expandedMenus.includes(item.key) && (
                    <div className="ml-4 mt-1 space-y-1">
                      {item.subItems.map((subItem: any) => (
                        <Link
                          key={subItem.key}
                          to={subItem.path}
                          className={`flex items-center gap-3 px-4 py-2 rounded-lg transition-all text-sm ${location.pathname.startsWith(subItem.path)
                            ? 'bg-[#3B5BDB]/10 text-[#3B5BDB]'
                            : 'text-[#868E96] hover:bg-[#F8F9FA] hover:text-[#3B5BDB]'
                            }`}
                        >
                          <MaterialIcon name={subItem.icon} className={`text-[18px] ${location.pathname.startsWith(subItem.path) ? 'fill-current' : ''}`} />
                          <span className="font-medium">{subItem.label}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  to={item.path}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${location.pathname.startsWith(item.path)
                    ? 'bg-[#3B5BDB]/10 text-[#3B5BDB]'
                    : 'text-[#868E96] hover:bg-[#F8F9FA] hover:text-[#3B5BDB]'
                    }`}
                >
                  <MaterialIcon name={item.icon} className={location.pathname.startsWith(item.path) ? 'fill-current' : ''} />
                  {!sidebarCollapsed && <span className="font-semibold text-sm">{item.label}</span>}
                </Link>
              )}
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-[#F1F3F5]">
          <div className="flex items-center gap-3 p-2 rounded-lg bg-[#F8F9FA]">
            <div className="w-10 h-10 rounded-full bg-[#3B5BDB]/10 text-[#3B5BDB] flex items-center justify-center font-bold border-2 border-white shrink-0">
              {(localStorage.getItem('teacher_realName') || '教').charAt(0)}
            </div>
            {!sidebarCollapsed && (
              <div className="flex flex-1 items-center justify-between overflow-hidden">
                <div className="flex flex-col overflow-hidden">
                  <span className="text-sm font-bold truncate text-[#212529]">{(localStorage.getItem('teacher_realName') || '').charAt(0) || ''}老师</span>
                  <span className="text-xs text-[#868E96] truncate">课程主讲教师</span>
                </div>
                <button
                  type="button"
                  title="退出登录"
                  onClick={() => {
                    localStorage.removeItem('teacher_token');
                    localStorage.removeItem('token');
                    localStorage.removeItem('teacher_role');
                    localStorage.removeItem('teacher_userId');
                    localStorage.removeItem('teacher_realName');
                    navigate('/login', { replace: true });
                  }}
                  className="text-[#868E96] hover:text-red-500 p-1 rounded transition-colors"
                >
                  <MaterialIcon name="logout" className="text-[18px]" />
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Container */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header - CLS优化：固定高度 */}
        <header 
          className="h-16 flex items-center justify-between px-8 bg-white border-b border-[#DEE2E6] shrink-0 sticky top-0 z-10"
          style={{ 
            contain: 'layout style',
            minHeight: '64px',
          }}
        >
          <div className="flex items-center gap-4">
            <button onClick={() => dispatch(toggleSidebar())} className="p-1 hover:bg-[#F8F9FA] rounded transition-colors text-[#868E96]">
              <MaterialIcon name="menu" />
            </button>
            <h2 className="text-lg font-bold text-[#212529]">一种大学生创新课程数字化教学管理系统 · 教师端</h2>
          </div>

          <div className="flex items-center gap-6">
            {/* 搜索框 */}
            <div className="relative group hidden md:block" ref={searchRef}>
              <MaterialIcon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-[#ADB5BD]" />
              <input
                type="text"
                value={searchQuery}
                onChange={handleSearchChange}
                onKeyDown={handleSearchKeyDown}
                onFocus={() => { if (searchResults.length > 0) setShowSearchDropdown(true); }}
                placeholder="搜索课程、学生..."
                className="pl-10 pr-4 py-2 bg-[#F1F3F5] rounded-full text-sm border-none focus:ring-2 focus:ring-[#3B5BDB]/20 w-64 transition-all"
                autoComplete="off"
                aria-label="搜索课程和学生"
              />
              {/* 搜索结果下拉面板 */}
              {showSearchDropdown && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-[#DEE2E6] max-h-80 overflow-y-auto z-50">
                  {searchLoading ? (
                    <div className="p-4 text-center text-sm text-[#868E96]">搜索中...</div>
                  ) : searchResults.length === 0 ? (
                    <div className="p-4 text-center text-sm text-[#868E96]">未找到匹配结果</div>
                  ) : (
                    searchResults.map((result, idx) => (
                      <button
                        key={`${result.type}-${result.id}-${idx}`}
                        onClick={() => handleResultClick(result)}
                        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[#F8F9FA] transition-colors text-left border-b border-[#F1F3F5] last:border-b-0"
                      >
                        <MaterialIcon name={result.type === 'course' ? 'book' : 'person'} className={`text-lg ${result.type === 'course' ? 'text-[#3B5BDB]' : 'text-purple-500'}`} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-[#212529] truncate">{result.label}</p>
                          <p className="text-xs text-[#868E96] truncate">{result.type === 'course' ? '课程' : '学生'} · {result.detail}</p>
                        </div>
                        <MaterialIcon name="arrow_forward" className="text-sm text-[#ADB5BD]" />
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
            <div className="relative">
              <button
                ref={bellRef}
                onClick={() => setShowNotification((v) => !v)}
                className="relative text-[#868E96] hover:text-[#3B5BDB] transition-colors"
              >
                <MaterialIcon name="notifications" />
                {unreadCount.total > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] flex items-center justify-center bg-red-500 rounded-full text-[10px] font-bold text-white border-2 border-white px-1">
                    {unreadCount.total > 99 ? '99+' : unreadCount.total}
                  </span>
                )}
              </button>
              <NotificationPanel
                open={showNotification}
                onClose={() => setShowNotification(false)}
                anchorRef={bellRef}
                onUnreadChange={setUnreadCount}
              />
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
};

export default MainLayout;
