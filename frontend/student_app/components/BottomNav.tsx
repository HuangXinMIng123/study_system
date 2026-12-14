import React from 'react';
import { Home, BookOpen, MessageSquare, User } from 'lucide-react';
import { ScreenName } from '../types';

interface BottomNavProps {
  currentScreen: ScreenName;
  onNavigate: (screen: ScreenName) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ currentScreen, onNavigate }) => {
  const navItems = [
    { id: 'Home', icon: Home, label: '首页' },
    { id: 'CourseList', icon: BookOpen, label: '课程' },
    { id: 'Notifications', icon: MessageSquare, label: '消息' },
    { id: 'Profile', icon: User, label: '我的' },
  ];

  return (
    <div className="fixed sm:absolute bottom-0 left-0 right-0 bg-white border-t border-slate-100 px-6 py-3 flex justify-between items-center z-50 pb-safe">
      {navItems.map((item) => {
        const isActive = currentScreen === item.id;
        const Icon = item.icon;
        
        return (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id as ScreenName)}
            className={`flex flex-col items-center gap-1 transition-colors ${
              isActive ? 'text-blue-500' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <Icon size={24} strokeWidth={isActive ? 2.5 : 2} />
            <span className="text-[10px] font-medium">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
};