import React, { useEffect, useState } from 'react';
import { Layout } from '../components/Layout';
import { BottomNav } from '../components/BottomNav';
import { Home } from '../screens/Home';
import { CourseList } from '../screens/CourseList';
import { HomeworkList } from '../screens/HomeworkList';
import { Profile } from '../screens/Profile';
import { Notifications } from '../screens/Notifications';
import type { NavigationState, ScreenName } from '@/shared/types';
import Login from '../pages/Login';

function hasValidStudentSession(): boolean {
  const token = localStorage.getItem('student_token');
  return Boolean(token && !token.startsWith('token_'));
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [navState, setNavState] = useState<NavigationState>({
    currentScreen: 'Home',
  });

  // 启动时校验本地学生会话令牌，剔除历史遗留伪造令牌
  useEffect(() => {
    const valid = hasValidStudentSession();
    if (!valid) {
      localStorage.removeItem('student_token');
    }
    setIsAuthenticated(valid);
  }, []);

  const navigate = (screen: ScreenName, params?: NavigationState['params']) => {
    setNavState({ currentScreen: screen, params });
  };

  const goBack = () => {
    navigate('Home');
  };

  if (!isAuthenticated) {
    return <Login onLoginSuccess={() => setIsAuthenticated(true)} />;
  }

  const renderScreen = () => {
    switch (navState.currentScreen) {
      case 'Home':
        return <Home onNavigate={navigate} />;
      case 'CourseList':
        return <CourseList onNavigate={navigate} />;
      case 'HomeworkList':
        return <HomeworkList onNavigate={navigate} initialTab="pending" />;
      case 'Notifications':
        return <Notifications />;
      case 'HomeworkDetail':
        return (
          <HomeworkList
            onNavigate={navigate}
            initialTab="pending"
            selectedHomeworkId={navState.params?.homeworkId}
          />
        );
      case 'HomeworkResult':
        return (
          <HomeworkList
            onNavigate={navigate}
            initialTab="graded"
            selectedHomeworkId={navState.params?.homeworkId}
          />
        );
      case 'Profile':
        return <Profile onNavigate={navigate} />;
      default:
        return <Home onNavigate={navigate} />;
    }
  };

  const showBottomNav = ['Home', 'CourseList', 'HomeworkList', 'Notifications', 'Profile'].includes(
    navState.currentScreen
  );

  return (
    <Layout>
      <div className="flex-1 flex flex-col h-full overflow-hidden">{renderScreen()}</div>
      {showBottomNav && (
        <BottomNav currentScreen={navState.currentScreen} onNavigate={navigate} />
      )}
    </Layout>
  );
}

export default App;
