/**
 * @file features/students/studentmanagement.tsx
 * @description 教师端学生名册管理页面：支持全库维护与按课程导入/移出学生
 */
import React from 'react';
import { ErrorMessage, MaterialIcon } from '@/shared/components';
import { useStudentRoster } from './useStudentRoster';
import StudentFormModal from './StudentFormModal';
import CourseEnrollModal from './CourseEnrollModal';

const StudentManagement: React.FC = () => {
  const {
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
  } = useStudentRoster();

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-4">
          {courseId && (
            <button onClick={() => navigate(-1)} className="text-[#3B5BDB] hover:bg-blue-50 p-2 rounded-lg transition-colors flex items-center justify-center">
              <MaterialIcon name="arrow_back" className="text-[20px]" />
            </button>
          )}
          <div className="relative w-80">
            <MaterialIcon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-[20px]" />
            <input
              type="text"
              placeholder="搜索学生姓名、学号..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-50 border-none rounded-xl text-sm font-bold focus:ring-2 focus:ring-[#3B5BDB]/10 outline-none transition-shadow placeholder-gray-400"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          {courseId && (
            <button
              onClick={handleOpenEnrollDialog}
              className="bg-orange-50 hover:bg-orange-100 text-orange-600 border border-orange-100 px-5 py-2 rounded-lg text-xs font-bold shadow-sm transition-all flex items-center gap-2"
            >
              <MaterialIcon name="group_add" className="text-[18px]" />
              从全库导入
            </button>
          )}
          <button
            onClick={openCreateDialog}
            className="bg-[#3B5BDB] hover:bg-[#2c44a8] text-white px-5 py-2 rounded-lg text-xs font-bold shadow-lg shadow-blue-500/10 transition-all flex items-center gap-2 active:scale-95"
          >
            <MaterialIcon name={courseId ? 'person_add' : 'add'} className="text-[18px]" />
            {courseId ? '新建并导入' : '添加学生'}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-white rounded-2xl shadow-sm border border-[#DEE2E6] overflow-hidden p-6">
          <ErrorMessage message={error} onClose={() => setError(null)} type="error" />
          <button
            onClick={loadStudents}
            className="mt-2 px-5 py-2 bg-[#3B5BDB] text-white font-bold rounded-lg hover:bg-[#2c44a8] transition-all"
          >
            重试
          </button>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-[#F8F9FA] border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">学号</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">姓名</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">自然班级</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">专业</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">年级</th>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-400">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#3B5BDB]"></div>
                    <p className="mt-2 text-sm font-medium">正在加载学生名册...</p>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-[#868E96]">
                    <MaterialIcon name="error" className="text-5xl mb-2" />
                    <p>名单数据加载失败</p>
                  </td>
                </tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-400 border border-dashed border-gray-200 m-4 rounded-xl">
                    <MaterialIcon name="person_off" className="text-5xl mb-2 text-gray-300" />
                    <p className="text-sm font-medium">暂无学生名单数据</p>
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => (
                  <tr key={student.id || student.studentId} className="hover:bg-blue-50/50 transition-colors group">
                    <td className="px-6 py-4 text-sm font-semibold text-gray-900">{student.studentId}</td>
                    <td className="px-6 py-4 text-sm text-gray-700 font-medium">{student.name}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{student.className || '-'}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{student.major || '-'}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {student.grade ? <span className="px-2 py-1 bg-gray-100 rounded text-xs text-gray-600">{student.grade}</span> : '-'}
                    </td>
                    <td className="px-6 py-4 text-right text-sm">
                      <button onClick={() => handleEdit(student)} className="text-[#3B5BDB] hover:text-[#2c44a8] font-bold mr-4 px-2 py-1 rounded hover:bg-blue-50 transition-colors">
                        信息编辑
                      </button>
                      <button onClick={() => handleDelete(student.id)} className={`${courseId ? 'text-orange-500 hover:text-orange-700 hover:bg-orange-50' : 'text-red-500 hover:text-red-700 hover:bg-red-50'} font-bold px-2 py-1 rounded transition-colors`}>
                        {courseId ? '移出本课' : '删除学生'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <CourseEnrollModal
        isOpen={showEnrollDialog}
        enrolling={enrolling}
        searchKeyword={enrollSearchTerm}
        students={filteredGlobalStudents}
        onSearchChange={setEnrollSearchTerm}
        onEnroll={handleEnrollStudent}
        onClose={() => setShowEnrollDialog(false)}
      />

      <StudentFormModal
        isOpen={showAddDialog}
        editingStudent={editingStudent}
        courseId={courseId}
        formData={formData}
        onChange={setFormData}
        onClose={closeAddDialog}
        onSubmit={handleSubmit}
      />
    </div>
  );
};

export default StudentManagement;
