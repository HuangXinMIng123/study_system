import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  getCourseHomeworks,
  getHomeworkSubmissions,
  gradeHomework,
  Homework,
  HomeworkSubmission,
  getCourses,
  Course,
  createHomework,
} from '@/shared/api';

export function useHomeworkManagement() {
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCourseId = useMemo(() => {
    const raw = searchParams.get('courseId');
    const n = raw ? Number(raw) : NaN;
    return Number.isFinite(n) ? n : null;
  }, [searchParams]);

  const [courses, setCourses] = useState<Course[]>([]);
  const [activeCourseId, setActiveCourseId] = useState<number | null>(initialCourseId);

  const [homeworks, setHomeworks] = useState<Homework[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedHomework, setSelectedHomework] = useState<Homework | null>(null);
  const [submissions, setSubmissions] = useState<HomeworkSubmission[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [gradingSubmission, setGradingSubmission] = useState<HomeworkSubmission | null>(null);
  const [gradeScore, setGradeScore] = useState<string>('90');
  const [gradeFeedback, setGradeFeedback] = useState<string>('');
  const [gradingLoading, setGradingLoading] = useState(false);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        const rawTeacherId = Number(localStorage.getItem('teacher_userId'));
        const teacherId = Number.isFinite(rawTeacherId) && rawTeacherId > 0 ? rawTeacherId : undefined;
        const coursesData = await getCourses(teacherId);
        setCourses(coursesData);

        let targetId = activeCourseId;
        const firstCourse = coursesData?.[0];
        if (!targetId && firstCourse) {
          targetId = firstCourse.id;
          setActiveCourseId(targetId);
          setSearchParams({ courseId: targetId.toString() }, { replace: true });
        }

        if (targetId) {
          const hwData = await getCourseHomeworks(targetId);
          setHomeworks(hwData);
        }
      } catch (err) {
        console.error(err);
        setError('数据加载失败');
      } finally {
        setLoading(false);
      }
    };
    void init();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCourseChange = async (newId: number) => {
    setActiveCourseId(newId);
    setSearchParams({ courseId: newId.toString() }, { replace: true });
    setLoading(true);
    try {
      const hwData = await getCourseHomeworks(newId);
      setHomeworks(hwData);
      setError(null);
    } catch {
      setError('作业加载失败');
    } finally {
      setLoading(false);
    }
  };

  const viewSubmissions = async (hw: Homework) => {
    setSelectedHomework(hw);
    setGradingSubmission(null);
    try {
      const data = await getHomeworkSubmissions(hw.id);
      setSubmissions(data);
      setShowModal(true);
    } catch {
      alert('加载提交列表失败');
    }
  };

  const openGradeForm = (sub: HomeworkSubmission) => {
    setGradingSubmission(sub);
    setGradeScore(sub.score !== undefined && sub.score !== null ? String(sub.score) : '90');
    setGradeFeedback(sub.feedback || '');
  };

  const submitGrade = async () => {
    if (!gradingSubmission || !selectedHomework) return;
    const numericScore = Number(gradeScore);
    if (!Number.isFinite(numericScore)) {
      alert('请输入有效分值');
      return;
    }
    setGradingLoading(true);
    try {
      await gradeHomework(gradingSubmission.id, Math.round(numericScore), gradeFeedback.trim());
      const [updatedSubs, updatedHomeworks] = await Promise.all([
        getHomeworkSubmissions(selectedHomework.id),
        activeCourseId ? getCourseHomeworks(activeCourseId) : Promise.resolve(homeworks),
      ]);
      setSubmissions(updatedSubs);
      setHomeworks(updatedHomeworks);
      setGradingSubmission(null);
    } catch (err: any) {
      alert(err?.message || '评分提交失败');
    } finally {
      setGradingLoading(false);
    }
  };

  const handleAssignHomework = async (data: {
    courseId: number;
    title: string;
    description: string;
    deadline: string;
    totalScore: number;
  }) => {
    await createHomework({
      courseId: data.courseId,
      title: data.title,
      description: data.description,
      deadline: data.deadline,
      totalScore: data.totalScore,
      status: 'PUBLISHED',
    });
    if (activeCourseId) {
      const hwData = await getCourseHomeworks(activeCourseId);
      setHomeworks(hwData);
    }
  };

  return {
    courses,
    activeCourseId,
    homeworks,
    loading,
    error,
    selectedHomework,
    submissions,
    showModal,
    setShowModal,
    showAssignModal,
    setShowAssignModal,
    gradingSubmission,
    setGradingSubmission,
    gradeScore,
    setGradeScore,
    gradeFeedback,
    setGradeFeedback,
    gradingLoading,
    handleCourseChange,
    viewSubmissions,
    openGradeForm,
    submitGrade,
    handleAssignHomework,
  };
}
