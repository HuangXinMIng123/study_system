import React from 'react';
import { Modal, AssignHomeworkModal, LoadingSpinner, MaterialIcon } from '@/shared/components';
import { useHomeworkManagement } from './useHomeworkManagement';

const HomeworkManagement: React.FC = () => {
  const {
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
  } = useHomeworkManagement();

  return (
    <div className="flex flex-col gap-6">
      {/* 顶部操作栏 */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex items-center justify-between">
        <div className="text-sm font-bold text-gray-700">作业发布与批改管理</div>
        <button
          onClick={() => setShowAssignModal(true)}
          className="flex items-center gap-2 bg-[#3B5BDB] hover:bg-[#2c44a8] text-white px-5 py-2 rounded-lg text-xs font-bold transition-all shadow-lg shadow-blue-500/10 active:scale-95"
        >
          <MaterialIcon name="add" className="text-[18px]" />
          布置新作业
        </button>
      </div>

      {/* 课程切换标签 */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {courses.map((course) => (
          <button
            key={course.id}
            onClick={() => handleCourseChange(course.id)}
            className={`px-5 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all ${
              activeCourseId === course.id
                ? 'bg-[#3B5BDB] text-white shadow-md'
                : 'bg-white text-[#495057] border border-[#DEE2E6] hover:border-[#3B5BDB] hover:text-[#3B5BDB]'
            }`}
          >
            {course.name}
          </button>
        ))}
      </div>

      {/* 作业列表展示（保持高对比白底） */}
      <div className="bg-white rounded-2xl shadow-sm border border-[#DEE2E6] min-h-[400px]">
        {loading ? (
          <div className="flex items-center justify-center h-[400px]">
            <LoadingSpinner />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center h-[400px] text-red-500">
            <MaterialIcon name="error" className="text-5xl mb-2" />
            <p>{error}</p>
          </div>
        ) : homeworks.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[400px] text-[#868E96]">
            <MaterialIcon name="assignment_late" className="text-6xl mb-4" />
            <h3 className="text-xl font-bold text-[#495057]">暂无作业记录</h3>
            <p className="mt-2">该课程目前还没有布置任何作业</p>
            <button
              onClick={() => setShowAssignModal(true)}
              className="mt-6 px-6 py-2 bg-gray-100 text-[#3B5BDB] rounded-lg font-bold hover:bg-gray-200 transition-colors"
            >
              立即布置第一个作业
            </button>
          </div>
        ) : (
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {homeworks.map((hw) => (
              <div
                key={hw.id}
                className="p-5 border border-[#F1F3F5] rounded-xl hover:shadow-md hover:border-[#3B5BDB]/30 transition-all group"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="w-10 h-10 bg-blue-50 text-[#3B5BDB] rounded-lg flex items-center justify-center">
                    <MaterialIcon name="assignment" />
                  </div>
                  <span
                    className={`px-2 py-1 rounded text-[10px] font-bold ${
                      hw.status === 'PUBLISHED' ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {hw.status === 'PUBLISHED' ? '已发布' : '草稿'}
                  </span>
                </div>
                <h4 className="font-bold text-[#212529] mb-2 truncate">{hw.title}</h4>
                <p className="text-xs text-[#868E96] line-clamp-2 mb-4 h-8">{hw.description || '无详细描述'}</p>

                <div className="flex items-center justify-between text-[11px] text-[#495057] pt-4 border-t border-[#F1F3F5]">
                  <div className="flex flex-col">
                    <span className="text-[#868E96]">提交与批改</span>
                    <span className="font-bold">
                      {hw.totalSubmissions || 0} 人提交 / {hw.gradedSubmissions || 0} 已批
                    </span>
                  </div>
                  <button
                    onClick={() => viewSubmissions(hw)}
                    className="px-3 py-1.5 bg-[#3B5BDB]/10 text-[#3B5BDB] rounded-md font-bold hover:bg-[#3B5BDB] hover:text-white transition-all"
                  >
                    批改与详情
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 发布作业弹窗 */}
      <AssignHomeworkModal
        isOpen={showAssignModal}
        onClose={() => setShowAssignModal(false)}
        onConfirm={handleAssignHomework}
        courses={courses}
        initialCourseId={activeCourseId}
      />

      {/* 查看提交与评分弹窗 */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={selectedHomework?.title || '作业提交与批改'}
        width="800px"
      >
        <div className="flex flex-col gap-6">
          <div className="bg-gray-50 p-4 rounded-lg flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">截止日期：{selectedHomework?.deadline || '未设截止时间'}</p>
              <p className="text-sm text-gray-500 mt-1">满分分值：{selectedHomework?.totalScore || 100} 分</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-[#3B5BDB]">{submissions.length}</p>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">累计提交份数</p>
            </div>
          </div>

          {gradingSubmission && (
            <div className="bg-[#F8F9FA] p-4 rounded-xl border border-[#3B5BDB]/20 space-y-3">
              <div className="flex justify-between items-center">
                <h4 className="font-bold text-sm text-[#212529]">
                  正在批改：{gradingSubmission.studentName}（{gradingSubmission.studentNumber}）
                </h4>
                <button
                  onClick={() => setGradingSubmission(null)}
                  className="text-xs text-gray-500 hover:text-gray-800"
                >
                  收起
                </button>
              </div>
              <div className="bg-white p-3 rounded-lg border border-gray-200 text-xs text-gray-700 whitespace-pre-wrap">
                {gradingSubmission.content || '该生未填写文本作答'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-600 mb-1">
                    得分（0-{selectedHomework?.totalScore || 100}）
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={selectedHomework?.totalScore || 100}
                    value={gradeScore}
                    onChange={(e) => setGradeScore(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-gray-600 mb-1">批改评语</label>
                  <input
                    type="text"
                    value={gradeFeedback}
                    onChange={(e) => setGradeFeedback(e.target.value)}
                    placeholder="请输入针对本次作答的评语反馈"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  onClick={() => void submitGrade()}
                  disabled={gradingLoading}
                  className="px-4 py-2 bg-[#3B5BDB] hover:bg-[#2c44a8] text-white rounded-lg text-xs font-bold disabled:opacity-60"
                >
                  {gradingLoading ? '保存中...' : '确认评分'}
                </button>
              </div>
            </div>
          )}

          <div className="overflow-hidden border border-gray-100 rounded-xl">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-600 font-bold">
                <tr>
                  <th className="px-4 py-3">姓名</th>
                  <th className="px-4 py-3">学号</th>
                  <th className="px-4 py-3">提交时间</th>
                  <th className="px-4 py-3">成绩</th>
                  <th className="px-4 py-3 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {submissions.map((sub) => (
                  <tr key={sub.id} className="hover:bg-gray-50/50">
                    <td className="px-4 py-3 font-medium">{sub.studentName}</td>
                    <td className="px-4 py-3 text-gray-500">{sub.studentNumber}</td>
                    <td className="px-4 py-3 text-gray-400">{sub.submitTime}</td>
                    <td className="px-4 py-3">
                      <span className={sub.score !== undefined && sub.score !== null ? 'font-bold text-green-600' : 'text-gray-400'}>
                        {sub.score !== undefined && sub.score !== null ? sub.score : '待批改'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => openGradeForm(sub)}
                        className="text-[#3B5BDB] font-bold hover:underline"
                      >
                        {sub.status === 'GRADED' ? '修改评分' : '批改'}
                      </button>
                    </td>
                  </tr>
                ))}
                {submissions.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-center py-10 text-gray-400">
                      暂无学生提交数据
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default HomeworkManagement;
