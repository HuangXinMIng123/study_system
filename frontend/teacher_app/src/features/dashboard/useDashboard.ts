import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
   getSemesterInfo,
   saveSemesterConfig,
   getTodayCoursesList,
   getTeacherTasks,
   createTeacherTask,
   completeTeacherTask,
   deleteTeacherTask,
   getTeacherStats,
   getCourses,
   createCourseWithSchedule,
} from '@/shared/api';
import type { Course } from '@/shared/api';
import type { SemesterInfo, TodayCourse, TeacherTaskItem } from '@/shared/api/modules/teacher';
import { DEFAULT_COURSE_FORM, type CourseFormValues, WEEKDAY_LABELS } from '../courses/CourseFormModal';

// ==================== 工具函数 ====================
export function getGreeting(): string {
   const hour = new Date().getHours();
   if (hour < 6) return '凌晨好';
   if (hour < 9) return '早上好';
   if (hour < 12) return '上午好';
   if (hour < 14) return '中午好';
   if (hour < 18) return '下午好';
   return '晚上好';
}

export function getTeacherSurname(): string {
   const realName = localStorage.getItem('teacher_realName') || '';
   if (realName.length > 0) {
      return realName.charAt(0) + '老师';
   }
   return '老师';
}

export { WEEKDAY_LABELS };
export const courseColors = ['from-blue-500 to-indigo-600', 'from-purple-500 to-pink-600', 'from-teal-500 to-green-600', 'from-orange-500 to-red-600'];
export const courseIcons = ['code', 'functions', 'science', 'school'];

export function useDashboard() {
   const navigate = useNavigate();

   // 数据状态
   const [loading, setLoading] = useState(true);
   const [semesterInfo, setSemesterInfo] = useState<SemesterInfo | null>(null);
   const [todayCourses, setTodayCourses] = useState<TodayCourse[]>([]);
   const [availableCourses, setAvailableCourses] = useState<Course[]>([]);
   const [tasks, setTasks] = useState<TeacherTaskItem[]>([]);
   const [stats, setStats] = useState([
      { label: '课程总数', value: 0 as number | string, icon: 'book', color: 'bg-blue-50 text-blue-600', extra: '' },
      { label: '学生总数', value: 0 as number | string, icon: 'group', color: 'bg-purple-50 text-purple-600', extra: '' },
      { label: '待批改作业', value: 0 as number | string, icon: 'edit_note', color: 'bg-orange-50 text-orange-600', extra: '' },
      { label: '作业提交率', value: '0%', icon: 'bar_chart', color: 'bg-green-50 text-green-600', extra: '' },
   ]);

   // 时钟状态用于实时检测课程是否已结课
   const [currentClock, setCurrentClock] = useState(() => {
      const now = new Date();
      return `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
   });

   // 弹窗控制
   const [showCreateCourse, setShowCreateCourse] = useState(false);
   const [showAddTask, setShowAddTask] = useState(false);
   const [showSemesterConfig, setShowSemesterConfig] = useState(false);
   const [showAssignment, setShowAssignment] = useState(false);

   // 表单数据
   const [courseForm, setCourseForm] = useState<CourseFormValues>(DEFAULT_COURSE_FORM);
   const [taskForm, setTaskForm] = useState<{ title: string; description: string; deadline: string; priority: 'high' | 'medium' | 'low' }>({ title: '', description: '', deadline: '', priority: 'medium' });
   const [semesterForm, setSemesterForm] = useState({ semesterName: '', startDate: '', totalWeeks: 18 });
   const [assignmentForm, setAssignmentForm] = useState({ courseId: '', title: '', deadline: '', description: '', totalScore: 100 });

   // ==================== 数据加载 ====================
   const loadDashboard = useCallback(async () => {
      setLoading(true);
      try {
         const [semData, coursesData, tasksData, statsData, allCoursesData] = await Promise.allSettled([
            getSemesterInfo(),
            getTodayCoursesList(),
            getTeacherTasks(),
            getTeacherStats(),
            getCourses(),
         ]);

         if (semData.status === 'fulfilled') setSemesterInfo(semData.value);
         if (coursesData.status === 'fulfilled') {
            const sorted = [...coursesData.value].sort((a, b) => {
               if (!a.startTime || !b.startTime) return 0;
               return a.startTime.localeCompare(b.startTime);
            });
            setTodayCourses(sorted);
         }
         if (allCoursesData.status === 'fulfilled') {
            setAvailableCourses(allCoursesData.value || []);
         }
         if (tasksData.status === 'fulfilled') setTasks(tasksData.value);
         if (statsData.status === 'fulfilled') {
            const s = statsData.value;
            setStats([
               { label: '课程总数', value: s.totalCourses, icon: 'book', color: 'bg-blue-50 text-blue-600', extra: '' },
               { label: '学生总数', value: s.totalStudents, icon: 'group', color: 'bg-purple-50 text-purple-600', extra: '' },
               { label: '待批改作业', value: s.pendingHomework, icon: 'edit_note', color: 'bg-orange-50 text-orange-600', extra: '' },
               { label: '作业提交率', value: `${s.homeworkSubmissionRate}%`, icon: 'bar_chart', color: 'bg-green-50 text-green-600', extra: '' },
            ]);
         }
      } catch (err) {
         console.error('Dashboard load error:', err);
      } finally {
         setLoading(false);
      }
   }, []);

   useEffect(() => { void loadDashboard(); }, [loadDashboard]);

   // 每分钟刷新一次时钟
   useEffect(() => {
      const timer = setInterval(() => {
         const now = new Date();
         setCurrentClock(`${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`);
      }, 60000);
      return () => clearInterval(timer);
   }, []);

   // ==================== 事件处理 ====================
   const handleCreateCourse = async () => {
      if (!courseForm.name || !courseForm.semester) return alert('请填写课程名称和学期');
      try {
         const teacherId = Number(localStorage.getItem('teacher_userId'));
         if (!teacherId || isNaN(teacherId)) return alert('无法获取教师身份，请尝试重新登录');

         await createCourseWithSchedule({
            teacherId,
            name: courseForm.name,
            semester: courseForm.semester,
            totalHours: courseForm.totalHours,
            courseType: courseForm.courseType,
            courseCode: courseForm.courseCode || undefined,
            weekDay: courseForm.weekDay,
            startTime: courseForm.startTime,
            endTime: courseForm.endTime,
            classroom: courseForm.classroom || undefined,
         });
         setShowCreateCourse(false);
         setCourseForm(DEFAULT_COURSE_FORM);
         await loadDashboard();
      } catch (e: any) { alert('创建失败: ' + (e.message || '未知错误')); }
   };

   const handleAddTask = async () => {
      if (!taskForm.title) return alert('请填写任务标题');
      try {
         await createTeacherTask({
            title: taskForm.title,
            description: taskForm.description || undefined,
            deadline: taskForm.deadline || undefined,
            priority: taskForm.priority,
         });
         setShowAddTask(false);
         setTaskForm({ title: '', description: '', deadline: '', priority: 'medium' });
         const updated = await getTeacherTasks();
         setTasks(updated);
      } catch (e: any) { alert('添加失败: ' + (e.message || '未知错误')); }
   };

   const handleCompleteTask = async (id: number) => {
      try {
         await completeTeacherTask(id);
         const updated = await getTeacherTasks();
         setTasks(updated);
      } catch (e: any) { console.error(e); }
   };

   const handleDeleteTask = async (id: number) => {
      try {
         await deleteTeacherTask(id);
         const updated = await getTeacherTasks();
         setTasks(updated);
      } catch (e: any) { console.error(e); }
   };

   const handleSaveSemester = async () => {
      if (!semesterForm.semesterName || !semesterForm.startDate) return alert('请填写学期名称和起始日期');
      try {
         await saveSemesterConfig(semesterForm);
         setShowSemesterConfig(false);
         const updated = await getSemesterInfo();
         setSemesterInfo(updated);
      } catch (e: any) { alert('保存失败: ' + (e.message || '未知错误')); }
   };

   const handlePublishAssignment = async (data?: {
      courseId: number;
      title: string;
      description: string;
      deadline: string;
      totalScore: number;
   }) => {
      // 如果是通过组件回调调用的，使用 data
      const targetData = data || {
         courseId: Number(assignmentForm.courseId),
         title: assignmentForm.title,
         description: assignmentForm.description,
         deadline: assignmentForm.deadline,
         totalScore: assignmentForm.totalScore
      };

      if (!targetData.courseId || !targetData.title) return alert('请选择课程并填写作业标题');
      
      try {
         const { createHomework } = await import('@/shared/api');
         await createHomework({
            courseId: targetIdToNumber(targetData.courseId),
            title: targetData.title,
            description: targetData.description || undefined,
            deadline: targetData.deadline || undefined,
            totalScore: targetData.totalScore,
            status: 'PUBLISHED',
         });
         setShowAssignment(false);
         setAssignmentForm({ courseId: '', title: '', deadline: '', description: '', totalScore: 100 });
         await loadDashboard();
      } catch (e: any) { 
         alert('发布失败: ' + (e.message || '未知错误'));
         throw e;
      }
   };
 
   // 辅助函数处理ID转换
   const targetIdToNumber = (id: any) => {
      const n = Number(id);
      return isNaN(n) ? 0 : n;
   };

   const pendingTasks = tasks.filter(t => t.status === 'pending');

   return {
      navigate,
      loading,
      semesterInfo, setSemesterInfo,
      todayCourses,
      availableCourses,
      tasks,
      stats,
      currentClock,
      showCreateCourse, setShowCreateCourse,
      showAddTask, setShowAddTask,
      showSemesterConfig, setShowSemesterConfig,
      showAssignment, setShowAssignment,
      courseForm, setCourseForm,
      taskForm, setTaskForm,
      semesterForm, setSemesterForm,
      assignmentForm, setAssignmentForm,
      handleCreateCourse,
      handleAddTask,
      handleCompleteTask,
      handleDeleteTask,
      handleSaveSemester,
      handlePublishAssignment,
      pendingTasks
   };
}
