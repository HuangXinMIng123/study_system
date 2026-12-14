/**
 * 学生端视图路由标识定义
 */
export type ScreenName =
  | 'Home'
  | 'CourseList'
  | 'HomeworkList'
  | 'HomeworkDetail'
  | 'HomeworkResult'
  | 'Profile'
  | 'Notifications';

export interface NavigationState {
  currentScreen: ScreenName;
  params?: {
    courseId?: string;
    homeworkId?: string;
  };
}
