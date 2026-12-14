import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { Student } from '@/shared/api';
import {
  addStudentToCourse,
  createStudent,
  deleteStudent,
  getAllStudents,
  getCourseStudents,
  removeStudentFromCourse,
  updateStudent,
} from '@/shared/api';

export interface StudentFormValues {
  studentId: string;
  name: string;
  className: string;
  major: string;
  grade: string;
}

const EMPTY_STUDENT_FORM: StudentFormValues = {
  studentId: '',
  name: '',
  className: '',
  major: '',
  grade: '',
};

/**
 * 学生名册与选课花名册状态 Hook：兼容全局学生档案维护与单门课程名册导入/移出。
 */
export function useStudentRoster() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const courseIdStr = searchParams.get('courseId');
  const parsedCourseId = courseIdStr ? parseInt(courseIdStr, 10) : null;
  const courseId = parsedCourseId && !Number.isNaN(parsedCourseId) ? parsedCourseId : null;

  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [formData, setFormData] = useState<StudentFormValues>(EMPTY_STUDENT_FORM);

  const [showEnrollDialog, setShowEnrollDialog] = useState(false);
  const [globalStudents, setGlobalStudents] = useState<Student[]>([]);
  const [enrollSearchTerm, setEnrollSearchTerm] = useState('');
  const [enrolling, setEnrolling] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');

  const resetForm = () => setFormData(EMPTY_STUDENT_FORM);

  const loadStudents = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const roster = courseId ? await getCourseStudents(courseId) : await getAllStudents();
      setStudents(roster || []);
    } catch (e) {
      console.warn('Failed to load students from API:', e);
      setStudents([]);
      setError(courseId ? '加载本课学生名单失败' : '加载全局学生列表失败，请确认后端服务已启动');
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    void loadStudents();
  }, [loadStudents]);

  const handleOpenEnrollDialog = async () => {
    setShowEnrollDialog(true);
    setEnrolling(true);
    try {
      const allStudents = await getAllStudents();
      setGlobalStudents(allStudents || []);
    } catch {
      alert('无法拉取全局数据库学生名单');
    } finally {
      setEnrolling(false);
    }
  };

  const handleEnrollStudent = async (studentToEnroll: Student) => {
    if (!courseId) return;
    try {
      await addStudentToCourse(courseId, studentToEnroll.id);
      alert(`成功将 ${studentToEnroll.name} 加入本课程`);
      await loadStudents();
    } catch (e: any) {
      alert(`加入失败：${e.message || '未知错误'}`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const savedStudent = editingStudent
        ? await updateStudent(editingStudent.id, formData)
        : await createStudent(formData);

      setShowAddDialog(false);
      setEditingStudent(null);
      resetForm();

      // 在单课花名册下新建全校学生档案时，自动将其选入当前课程名册
      if (courseId && !editingStudent) {
        try {
          await addStudentToCourse(courseId, savedStudent.id);
        } catch (autoEnrollErr) {
          console.warn('Auto enroll failed', autoEnrollErr);
        }
      }

      await loadStudents();
    } catch (err: any) {
      console.error('Failed to save student:', err);
      alert(err?.response?.data?.message || err?.message || '保存失败');
    }
  };

  const handleEdit = (student: Student) => {
    setEditingStudent(student);
    setFormData({
      studentId: student.studentId,
      name: student.name,
      className: student.className || '',
      major: student.major || '',
      grade: student.grade || '',
    });
    setShowAddDialog(true);
  };

  const openCreateDialog = () => {
    resetForm();
    setEditingStudent(null);
    setShowAddDialog(true);
  };

  const closeAddDialog = () => {
    setShowAddDialog(false);
    setEditingStudent(null);
    resetForm();
  };

  const handleDelete = async (id: number) => {
    if (courseId) {
      if (!window.confirm('确定要把该学生移出本课程吗？(不会删除全校档案)')) return;
      try {
        await removeStudentFromCourse(courseId, id);
        await loadStudents();
      } catch {
        alert('移出失败');
      }
      return;
    }

    if (!window.confirm('确定要删除该学生档案吗？此操作将同步移除课程名册关联。')) return;
    try {
      await deleteStudent(id);
      await loadStudents();
    } catch (e) {
      console.error('Failed to delete student:', e);
      alert('删除失败');
    }
  };

  const normalizedKeyword = searchTerm.trim().toLowerCase();
  const filteredStudents = students.filter((s) =>
    s.name.toLowerCase().includes(normalizedKeyword) ||
    s.studentId.toLowerCase().includes(normalizedKeyword) ||
    (s.className && s.className.toLowerCase().includes(normalizedKeyword))
  );

  const normalizedEnrollKeyword = enrollSearchTerm.trim().toLowerCase();
  const filteredGlobalStudents = globalStudents.filter((s) =>
    !students.some((enrolled) => enrolled.id === s.id) &&
    (s.name.toLowerCase().includes(normalizedEnrollKeyword) ||
      s.studentId.toLowerCase().includes(normalizedEnrollKeyword))
  );

  return {
    courseId,
    navigate,
    loading,
    error,
    setError,
    searchTerm,
    setSearchTerm,
    filteredStudents,
    loadStudents,
    showAddDialog,
    editingStudent,
    formData,
    setFormData,
    openCreateDialog,
    closeAddDialog,
    handleEdit,
    handleSubmit,
    handleDelete,
    showEnrollDialog,
    setShowEnrollDialog,
    enrollSearchTerm,
    setEnrollSearchTerm,
    enrolling,
    filteredGlobalStudents,
    handleOpenEnrollDialog,
    handleEnrollStudent,
  };
}
