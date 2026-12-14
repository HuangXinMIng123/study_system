/**
 * @file features/courses/courselist.tsx
 * @description 教师端课程列表与课表视图，支持课程创建、编辑与结课归档
 */
import React from 'react';
import { MaterialIcon } from '@/shared/components';
import { useCourseList } from './useCourseList';
import CourseFormModal from './CourseFormModal';
import CourseCard from './CourseCard';
import TimetableGrid from './TimetableGrid';

const TabButton: React.FC<{ active: boolean; label: string; onClick: () => void }> = ({ active, label, onClick }) => (
  <button
    onClick={onClick}
    className={`py-3 px-1 text-sm font-black border-b-[3px] transition-all whitespace-nowrap ${active ? 'border-[#3B5BDB] text-[#111118]' : 'border-transparent text-[#616289] hover:text-[#111118]'}`}
  >
    {label}
  </button>
);

const CourseList: React.FC = () => {
  const {
    loading,
    searchTerm, setSearchTerm,
    activeTab, setActiveTab,
    semesterFilter, setSemesterFilter,
    selectedWeek, setSelectedWeek,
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
    filteredCourses,
  } = useCourseList();

  return (
    <div className="flex flex-col h-full overflow-y-auto overflow-x-hidden relative bg-[#F8F9FA]">
      <div className="container mx-auto max-w-7xl space-y-4">
        <div className="bg-white rounded-2xl p-4 md:p-5 shadow-sm border border-gray-100 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gray-100 pb-1">
            <nav className="flex gap-6 overflow-x-auto no-scrollbar">
              <TabButton active={activeTab === 'all'} label="全部课程" onClick={() => setActiveTab('all')} />
              <TabButton active={activeTab === 'active'} label="进行中" onClick={() => setActiveTab('active')} />
              <TabButton active={activeTab === 'completed'} label="已结课" onClick={() => setActiveTab('completed')} />
              <TabButton active={activeTab === 'timetable'} label="课程表" onClick={() => setActiveTab('timetable')} />
            </nav>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-40 hidden xl:block">
                <MaterialIcon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-[18px]" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-gray-50 border-none rounded-lg text-xs font-bold focus:ring-2 focus:ring-[#3B5BDB]/10 outline-none"
                  placeholder="搜索课程..."
                />
              </div>
              <select
                value={semesterFilter}
                onChange={(e) => setSemesterFilter(e.target.value)}
                className="bg-gray-50 border-none rounded-lg py-1.5 px-3 text-xs font-bold text-[#111118] outline-none cursor-pointer hover:bg-gray-100 transition-colors"
              >
                <option value="all">所有学期</option>
                {availableSemesters.map((sem) => <option key={sem} value={sem}>{sem}</option>)}
              </select>

              <button
                onClick={openCreateModal}
                className="flex items-center gap-1.5 bg-[#3B5BDB] hover:bg-[#2c44a8] text-white px-4 py-1.5 rounded-lg font-bold shadow-lg shadow-blue-500/10 transition-all active:scale-95 text-xs"
              >
                <MaterialIcon name="add" className="text-[18px]" />
                创建课程
              </button>
            </div>
          </div>

          {activeTab === 'timetable' && (
            <div className="flex items-center justify-between gap-4 pt-2">
              <div className="flex items-center gap-4">
                <button onClick={prevWeek} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400 hover:text-[#3B5BDB]">
                  <MaterialIcon name="arrow_back_ios_new" />
                </button>
                <h2 className="text-xl font-black text-[#111118] min-w-[120px] text-center">第 {selectedWeek} 周</h2>
                <button onClick={nextWeek} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400 hover:text-[#3B5BDB]">
                  <MaterialIcon name="arrow_forward_ios" />
                </button>
              </div>
              <div className="flex gap-2 overflow-x-auto no-scrollbar p-1">
                {Array.from({ length: 20 }, (_, i) => i + 1).map((w) => (
                  <button
                    key={w}
                    onClick={() => setSelectedWeek(w)}
                    className={`size-9 shrink-0 flex items-center justify-center rounded-lg text-xs font-black transition-all ${selectedWeek === w ? 'bg-[#3B5BDB] text-white shadow-lg shadow-blue-500/30' : 'bg-gray-50 text-[#616289] hover:bg-gray-200'}`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div>
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#3B5BDB]"></div>
            </div>
          ) : activeTab === 'timetable' ? (
            <TimetableGrid courses={filteredCourses} semester={semesterFilter === 'all' ? '本学期 (2025-2026春季)' : semesterFilter} />
          ) : filteredCourses.length === 0 ? (
            <div className="text-center py-24 bg-white rounded-2xl border border-dashed border-gray-200">
              <MaterialIcon name="inventory_2" className="text-6xl text-gray-200 mb-4 block" />
              <p className="text-gray-400 font-bold">没有找到相关课程</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCourses.map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  status={getCourseStatus(course)}
                  onOpenHomework={(courseId) => navigate(`/homework?courseId=${courseId}`)}
                  onEdit={openEditModal}
                  onArchive={handleArchive}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <CourseFormModal
        isOpen={showCourseModal}
        onClose={() => setShowCourseModal(false)}
        title={editingCourseId !== null ? '编辑课程' : '创建课程'}
        submitLabel={editingCourseId !== null ? '保存修改' : '创建课程'}
        submitting={submittingCourse}
        showScheduleFields={editingCourseId === null}
        formValues={courseForm}
        onChange={setCourseForm}
        onSubmit={handleSubmitCourse}
      />
    </div>
  );
};

export default CourseList;
