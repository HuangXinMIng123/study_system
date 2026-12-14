import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getCourses, deleteCourse, updateCourse, createCourseWithSchedule, Course } from '@/shared/api';
import { CourseFormValues, DEFAULT_COURSE_FORM, WEEKDAY_LABELS } from './CourseFormModal';

export type CourseFormState = CourseFormValues;
export { WEEKDAY_LABELS };
export const GRADIENTS = [
   'from-blue-500 to-indigo-600',
   'from-emerald-400 to-teal-600',
   'from-orange-400 to-pink-500',
   'from-purple-500 to-violet-600'
];
export const ICONS = ['functions', 'science', 'history_edu', 'menu_book', 'build', 'language'];

export function useCourseList() {
   const [courses, setCourses] = useState<Course[]>([]);
   const [loading, setLoading] = useState(true);
   const [searchTerm, setSearchTerm] = useState('');
   const [activeTab, setActiveTab] = useState<'all' | 'active' | 'completed' | 'timetable'>('all');
   const [semesterFilter, setSemesterFilter] = useState('all');
   const [selectedWeek, setSelectedWeek] = useState(1); // 新增：选中周次
   const [showCourseModal, setShowCourseModal] = useState(false);
   const [editingCourseId, setEditingCourseId] = useState<number | null>(null);
   const [courseForm, setCourseForm] = useState<CourseFormState>(DEFAULT_COURSE_FORM);
   const [submittingCourse, setSubmittingCourse] = useState(false);
   const navigate = useNavigate();
   const [searchParams] = useSearchParams();

   useEffect(() => {
      loadCourses();
      
      const tabParam = searchParams.get('tab') || searchParams.get('view');
      if (tabParam === 'timetable') {
         setActiveTab('timetable');
      }
      
      const weekParam = searchParams.get('week');
      if (weekParam) {
         setSelectedWeek(parseInt(weekParam, 10));
      }
   }, [searchParams]);

   // 周次导航切换逻辑
   const nextWeek = () => setSelectedWeek(prev => Math.min(20, prev + 1));
   const prevWeek = () => setSelectedWeek(prev => Math.max(1, prev - 1));

   const loadCourses = async () => {
      setLoading(true);
      try {
         const data = await getCourses();
         setCourses(data);
      } catch (error) {
         console.error('Failed to load courses:', error);
      } finally {
         setLoading(false);
      }
   };

   /**
    * 时间核算函数 (Time Calculation Function)
    * 修复“新建课程由于状态未设置而默认显示为已结课”的Bug。
    */
   const getCourseStatus = (course: Course) => {
      if (course.status === 'archived') return 'completed';
      if (course.status === 'active' || course.status === 'PUBLISHED') return 'active';
      if (course.status === 'draft') return 'draft';

      const currentYear = new Date().getFullYear().toString();
      if (course.semester && course.semester.includes(currentYear)) {
         return 'active';
      }
      
      return 'completed';
   };

   const handleDelete = async (e: React.MouseEvent, id: number, name: string) => {
      e.stopPropagation();
      if (window.confirm(`确定要删除课程"${name}"吗？此操作不可恢复。`)) {
         try {
            await deleteCourse(id);
            setCourses(courses.filter(c => c.id !== id));
         } catch (error: any) {
            alert(`删除失败: ${error.message}`);
         }
      }
   };

   const handleArchive = async (e: React.MouseEvent, id: number, name: string) => {
      e.stopPropagation();
      if (window.confirm(`确定要将课程"${name}"标记为结课归档吗？`)) {
         try {
            await updateCourse(id, { status: 'archived' });
            setCourses(courses.map(c => c.id === id ? { ...c, status: 'archived' } : c));
         } catch (error: any) {
            alert(`结课失败: ${error.message}`);
         }
      }
   };

   const openCreateModal = () => {
      setEditingCourseId(null);
      setCourseForm(DEFAULT_COURSE_FORM);
      setShowCourseModal(true);
   };

   const openEditModal = (course: Course) => {
      setEditingCourseId(course.id);
      setCourseForm({
         name: course.name || '',
         semester: course.semester || '',
         courseCode: course.courseCode || '',
         courseType: course.courseType || '理论课',
         totalHours: course.totalHours || 48,
         weekDay: course.weekDay || 1,
         startTime: course.startTime || '08:00',
         endTime: course.endTime || '09:40',
         classroom: course.classroom || '',
      });
      setShowCourseModal(true);
   };

   const handleSubmitCourse = async () => {
      if (!courseForm.name.trim() || !courseForm.semester.trim()) {
         alert('请填写课程名称和学期');
         return;
      }
      setSubmittingCourse(true);
      try {
         if (editingCourseId !== null) {
            await updateCourse(editingCourseId, {
               name: courseForm.name.trim(),
               semester: courseForm.semester.trim(),
               courseCode: courseForm.courseCode.trim() || undefined,
               courseType: courseForm.courseType,
               totalHours: Number(courseForm.totalHours) || 48,
            });
         } else {
            const teacherId = Number(localStorage.getItem('teacher_userId'));
            if (!teacherId || isNaN(teacherId)) {
               alert('无法获取教师身份，请重新登录');
               return;
            }
            await createCourseWithSchedule({
               teacherId,
               name: courseForm.name.trim(),
               semester: courseForm.semester.trim(),
               totalHours: Number(courseForm.totalHours) || 48,
               courseType: courseForm.courseType,
               courseCode: courseForm.courseCode.trim() || undefined,
               weekDay: Number(courseForm.weekDay) || 1,
               startTime: courseForm.startTime || undefined,
               endTime: courseForm.endTime || undefined,
               classroom: courseForm.classroom.trim() || undefined,
            });
         }
         setShowCourseModal(false);
         setEditingCourseId(null);
         await loadCourses();
      } catch (error: any) {
         alert(`保存失败: ${error.message || '未知错误'}`);
      } finally {
         setSubmittingCourse(false);
      }
   };

   const availableSemesters = Array.from(new Set(courses.map(c => c.semester).filter(Boolean)));

   const filteredCourses = courses.filter(course => {
      const status = getCourseStatus(course);
      
      const matchSearch = course.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           (course.courseCode && course.courseCode.toLowerCase().includes(searchTerm.toLowerCase()));
      
      let matchTab = true;
      if (activeTab === 'active') matchTab = status === 'active';
      if (activeTab === 'completed') matchTab = status === 'completed';
      // 课表模式下显示所有该学期相关的（包含进行中和草稿）
      if (activeTab === 'timetable') matchTab = status === 'active' || status === 'draft' || status === 'completed';

      let matchSemester = semesterFilter === 'all' || course.semester === semesterFilter;

      return matchSearch && matchTab && matchSemester;
   });

   return {
      courses,
      loading,
      searchTerm, setSearchTerm,
      activeTab, setActiveTab,
      semesterFilter, setSemesterFilter,
      selectedWeek, setSelectedWeek, // 新增导出
      nextWeek, prevWeek,
      navigate,
      getCourseStatus,
      handleDelete,
      handleArchive,
      showCourseModal, setShowCourseModal,
      editingCourseId,
      courseForm, setCourseForm,
      submittingCourse,
      openCreateModal,
      openEditModal,
      handleSubmitCourse,
      availableSemesters,
      filteredCourses
   };
}
