/**
 * @file features/dashboard/dashboard.tsx
 * @description 教师工作台页面：今日课程概览、待办任务管理与快捷业务入口
 */
import React from 'react';
import { MaterialIcon } from '@/shared/components';
import { useDashboard, getGreeting, getTeacherSurname, courseColors, courseIcons } from './useDashboard';
import DashboardModals from './DashboardModals';

const Dashboard: React.FC = () => {
   const {
      navigate,
      loading,
      semesterInfo,
      todayCourses,
      availableCourses,
      stats,
      currentClock,
      showCreateCourse, setShowCreateCourse,
      showAddTask, setShowAddTask,
      showSemesterConfig, setShowSemesterConfig,
      showAssignment, setShowAssignment,
      courseForm, setCourseForm,
      taskForm, setTaskForm,
      semesterForm, setSemesterForm,
      handleCreateCourse,
      handleAddTask,
      handleCompleteTask,
      handleDeleteTask,
      handleSaveSemester,
      handlePublishAssignment,
      pendingTasks
   } = useDashboard();

   // ================= 框架代码：UI 渲染 =================
   return (
      <div className="flex flex-col gap-8 pb-10">
         {loading && (
            <div className="flex items-center justify-center py-20">
               <div className="text-center">
                  <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#3B5BDB]"></div>
                  <p className="mt-4 text-[#868E96]">加载中...</p>
               </div>
            </div>
         )}

         {!loading && (
            <>
               {/* ========== 欢迎横幅（有限度玻璃拟态与装饰气泡） ========== */}
               <section className="hero-glass-banner relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#3B5BDB] to-[#40A9FF] p-8 text-white shadow-xl">
                  <div className="glass-bubble glass-bubble-a" aria-hidden="true" />
                  <div className="glass-bubble glass-bubble-b" aria-hidden="true" />
                  <div className="absolute top-0 right-0 p-8 opacity-10">
                     <MaterialIcon name="school" className="!text-[120px]" />
                  </div>
                  <div className="relative z-10">
                     <h2 className="text-3xl font-bold mb-2">{getTeacherSurname()}，{getGreeting()}</h2>
                     <div className="flex flex-wrap items-center gap-4 opacity-90">
                        <span className="flex items-center gap-1 text-lg">
                           <MaterialIcon name="calendar_today" className="text-[20px]" />
                           {new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}
                        </span>
                        {semesterInfo?.configured ? (
                           <span className="glass-pill px-3 py-1 bg-white/20 rounded-full text-xs font-medium cursor-pointer hover:bg-white/30 transition-colors"
                              onClick={() => setShowSemesterConfig(true)}>
                              {semesterInfo.message}
                           </span>
                        ) : (
                           <button onClick={() => setShowSemesterConfig(true)}
                              className="glass-pill px-3 py-1 bg-white/30 rounded-full text-xs font-medium hover:bg-white/40 transition-colors animate-pulse">
                              配置学期信息
                           </button>
                        )}
                     </div>
                  </div>
               </section>

               {/* ========== 今日课程 + 待办事项 ========== */}
               <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* 今日课程 */}
                  <div className="bg-white rounded-xl shadow-sm border border-[#DEE2E6] overflow-hidden flex flex-col h-[400px]">
                     <div className="p-5 border-b border-[#F1F3F5] flex justify-between items-center shrink-0">
                        <h3 className="text-lg font-bold flex items-center gap-2">
                           <MaterialIcon name="school" className="text-[#3B5BDB]" />
                           今日课程
                        </h3>
                        <button onClick={() => navigate('/courses?tab=timetable')} className="text-sm font-semibold text-[#3B5BDB] hover:underline">
                           查看课表
                        </button>
                     </div>
                     <div className="p-5 flex flex-col gap-4 overflow-y-auto flex-1">
                        {todayCourses.length === 0 ? (
                           <div className="text-center py-8 text-[#868E96]">
                              <MaterialIcon name="event_busy" className="text-5xl mb-2" />
                              <p>今天没有课程安排</p>
                              <button onClick={() => setShowCreateCourse(true)}
                                 className="mt-3 px-4 py-2 text-sm bg-[#3B5BDB] text-white rounded-lg hover:bg-[#2c44a8] transition-colors">
                                 快速创建课程
                              </button>
                           </div>
                        ) : (
                           todayCourses.map((course, idx) => {
                              const isEnded = course.endTime ? currentClock >= course.endTime : false;
                              
                              return (
                                 <div key={course.id}
                                    className={`group p-4 bg-[#F8F9FA] rounded-xl border transition-all flex items-center gap-4 ${isEnded ? 'opacity-50 grayscale hover:opacity-75 border-transparent' : 'border-transparent hover:border-[#3B5BDB]/30'}`}>
                                    <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${isEnded ? 'from-gray-400 to-gray-500' : courseColors[idx % courseColors.length]} flex items-center justify-center text-white shrink-0`}>
                                       <MaterialIcon name={courseIcons[idx % courseIcons.length] || 'school'} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                       <div className="flex items-center gap-2">
                                          <h4 className="font-bold text-[#212529] truncate">{course.name}</h4>
                                          {isEnded && <span className="px-1.5 py-0.5 bg-gray-200 text-gray-600 text-[10px] font-bold rounded">已结束</span>}
                                       </div>
                                       <div className="flex items-center gap-3 text-xs text-[#868E96] mt-1">
                                          <span className={`flex items-center gap-1 ${isEnded ? 'line-through' : ''}`}>
                                             <MaterialIcon name="schedule" className="text-sm" />
                                             {course.startTime && course.endTime ? `${course.startTime} - ${course.endTime}` : '时间未设置'}
                                          </span>
                                          <span className="flex items-center gap-1">
                                             <MaterialIcon name="location_on" className="text-sm" />
                                             {course.classroom || '教室未设置'}
                                          </span>
                                       </div>
                                    </div>
                                    <button onClick={() => navigate(`/homework?courseId=${course.id}`)}
                                       className={`px-5 py-2 text-white text-sm font-bold rounded-lg shadow-md transition-all active:scale-95 ${isEnded ? 'bg-slate-500 hover:bg-slate-600' : 'bg-[#3B5BDB] hover:bg-[#2c44a8]'}`}>
                                       {isEnded ? '查看作业' : '作业管理'}
                                    </button>
                                 </div>
                              );
                           })
                        )}
                     </div>
                  </div>

                  {/* 待办事项 */}
                  <div className="bg-white rounded-xl shadow-sm border border-[#DEE2E6] overflow-hidden flex flex-col h-[400px]">
                     <div className="p-5 border-b border-[#F1F3F5] flex justify-between items-center shrink-0">
                        <h3 className="text-lg font-bold flex items-center gap-2">
                           <MaterialIcon name="checklist" className="text-orange-500" />
                           待办事项
                        </h3>
                        <span className="px-2 py-1 bg-red-50 text-red-600 text-xs font-bold rounded">{pendingTasks.length}项待办</span>
                     </div>
                     <div className="p-2 overflow-y-auto flex-1 overflow-x-hidden">
                        {pendingTasks.length === 0 ? (
                           <div className="text-center py-6 text-[#868E96]">
                              <MaterialIcon name="task_alt" className="text-4xl mb-2" />
                              <p className="text-sm">暂无待办事项</p>
                           </div>
                        ) : (
                           pendingTasks.map(task => (
                              <div key={task.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-[#F8F9FA] transition-all group">
                                 <input type="checkbox"
                                    className="w-5 h-5 rounded border-gray-300 text-[#3B5BDB] focus:ring-[#3B5BDB] cursor-pointer"
                                    onChange={() => handleCompleteTask(task.id)} />
                                 <div className="flex-1">
                                    <p className="text-sm font-semibold text-[#212529]">{task.title}</p>
                                    <p className="text-xs text-[#868E96]">{task.description || (task.deadline ? `截止: ${new Date(task.deadline).toLocaleString('zh-CN')}` : '')}</p>
                                 </div>
                                 {task.priority === 'high' && (
                                    <span className="px-2 py-0.5 bg-red-100 text-red-600 text-[10px] font-bold rounded uppercase">高</span>
                                 )}
                                 <button onClick={() => handleDeleteTask(task.id)}
                                    className="opacity-0 group-hover:opacity-100 text-[#868E96] hover:text-red-500 transition-all">
                                    <MaterialIcon name="delete" className="text-[18px]" />
                                 </button>
                              </div>
                           ))
                        )}
                        <button onClick={() => setShowAddTask(true)}
                           className="w-full mt-4 py-3 flex items-center justify-center gap-2 text-sm text-[#868E96] hover:text-[#3B5BDB] hover:bg-[#F8F9FA] border border-dashed border-[#DEE2E6] rounded-xl transition-all">
                           <MaterialIcon name="add" className="text-sm" />
                           添加新任务
                        </button>
                     </div>
                  </div>
               </div>

               {/* ========== 统计卡片 ========== */}
               <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {stats.map((stat, idx) => (
                     <div key={idx}
                        className="bg-white p-5 rounded-xl shadow-sm border border-[#DEE2E6] flex flex-col justify-between h-28 hover:-translate-y-1 transition-transform group">
                        <div className="flex justify-between items-start">
                           <span className="text-[#868E96] text-sm font-medium">{stat.label}</span>
                           <span className={`p-2 rounded-lg flex items-center justify-center ${stat.color}`}>
                              <MaterialIcon name={stat.icon} />
                           </span>
                        </div>
                        <div className="flex items-baseline gap-2">
                           <p className="text-3xl font-bold text-[#212529]">{stat.value}</p>
                           {stat.extra && <span className="text-xs font-bold text-red-500 bg-red-50 px-1.5 rounded">{stat.extra}</span>}
                        </div>
                     </div>
                  ))}
               </div>

               {/* ========== 快捷操作 ========== */}
               <div className="bg-white rounded-xl shadow-sm border border-[#DEE2E6] p-6">
                  <h3 className="text-base font-bold mb-4">快捷操作</h3>
                  <div className="flex flex-wrap gap-4">
                     <button onClick={() => setShowCreateCourse(true)}
                        className="flex items-center gap-2 bg-[#3B5BDB] hover:bg-[#2c44a8] text-white px-5 py-2.5 rounded-lg font-bold transition-all shadow-lg shadow-blue-100">
                        <MaterialIcon name="add_circle" className="text-[20px]" />
                        创建课程
                     </button>
                     <button onClick={() => setShowAssignment(true)}
                        className="flex items-center gap-2 bg-white border border-[#DEE2E6] text-[#212529] hover:border-[#3B5BDB] hover:text-[#3B5BDB] px-5 py-2.5 rounded-lg font-bold transition-all shadow-sm">
                        <MaterialIcon name="assignment_add" className="text-[20px]" />
                        发布作业
                     </button>
                     <button onClick={() => navigate('/students')}
                        className="flex items-center gap-2 bg-white border border-[#DEE2E6] text-[#212529] hover:border-[#3B5BDB] hover:text-[#3B5BDB] px-5 py-2.5 rounded-lg font-bold transition-all shadow-sm">
                        <MaterialIcon name="group" className="text-[20px]" />
                        学生管理
                     </button>
                     <button onClick={() => navigate('/courses')}
                        className="flex items-center gap-2 bg-white border border-[#DEE2E6] text-[#212529] hover:border-[#3B5BDB] hover:text-[#3B5BDB] px-5 py-2.5 rounded-lg font-bold transition-all shadow-sm">
                        <MaterialIcon name="library_books" className="text-[20px]" />
                        课程管理
                     </button>
                  </div>
               </div>
            </>
         )}

         <DashboardModals
            showCreateCourse={showCreateCourse}
            onCloseCreateCourse={() => setShowCreateCourse(false)}
            courseForm={courseForm}
            onChangeCourseForm={setCourseForm}
            onCreateCourse={handleCreateCourse}
            showAddTask={showAddTask}
            onCloseAddTask={() => setShowAddTask(false)}
            taskForm={taskForm}
            onChangeTaskForm={setTaskForm}
            onAddTask={handleAddTask}
            showSemesterConfig={showSemesterConfig}
            onCloseSemesterConfig={() => setShowSemesterConfig(false)}
            semesterForm={semesterForm}
            onChangeSemesterForm={setSemesterForm}
            onSaveSemester={handleSaveSemester}
            showAssignment={showAssignment}
            onCloseAssignment={() => setShowAssignment(false)}
            onPublishAssignment={handlePublishAssignment}
            assignmentCourses={availableCourses.length > 0 ? availableCourses : todayCourses}
         />
      </div>
   );
};

export default Dashboard;
