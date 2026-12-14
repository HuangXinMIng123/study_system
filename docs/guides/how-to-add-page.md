# 🎨 如何新增一个网页页面 (how-to-add-page.md)

> 适用对象：零基础学生。我们用“在家里盖一间新房间”来比喻如何新增一个页面。

---

## 🏠 核心概念：什么是页面？
在我们的项目里，新增一个页面需要做两件事：
1. **盖房间**：写一个新文件，里面放网页的内容（比如文字、按钮）。
2. **修走廊**：在路由配置文件（`app.tsx` 或路由表）中登记这个房间，告诉浏览器“输入什么地址可以走到这个房间”。

---

## 🥇 第一步：在教师端中新增页面 (teacher_app)

教师端采用 **模块化结构 (Feature-Driven)**，每个页面都在 `src/features/` 下有自己的小文件夹。

### 1. 盖房间 (创建组件)
1. 进入 `frontend/teacher_app/src/features/`。
2. 新建一个文件夹，命名为你的功能名（例如 `feedback` 反馈模块）。
3. 在该文件夹下新建一个文件 `feedback.tsx`，写入基础代码：
   ```tsx
   import React from 'react';
   import { Card, Button } from 'antd'; // 导入 Ant Design 的卡片和按钮

   export default function FeedbackPage() {
       return (
           <Card title="学生意见反馈">
               <p>这里将展示学生写给老师的匿名意见。</p>
               <Button type="primary">刷新列表</Button>
           </Card>
       );
   }
   ```

### 2. 修走廊 (配置路由)
1. 打开 `frontend/teacher_app/src/app.tsx`。
2. 导入你刚才新建的页面组件：
   ```tsx
   const FeedbackPage = React.lazy(() => import('./features/feedback/feedback'));
   ```
3. 在路由列表 `<Routes>` 标签中，添加你新房间的地址登记：
   ```tsx
   <Route path="/feedback" element={<FeedbackPage />} />
   ```
4. 现在，在浏览器里访问 `http://localhost:5173/feedback` 即可看到新页面！

---

## 🥈 第二步：在学生端中新增页面 (student_app)

学生端更简洁，核心屏幕页面都在 `screens/` 文件夹中。

### 1. 盖房间 (创建屏幕)
1. 进入 `frontend/student_app/screens/`。
2. 新建一个文件 `feedback.tsx`：
   ```tsx
   import React from 'react';

   export default function StudentFeedback() {
       return (
           <div style={{ padding: '20px' }}>
               <h2>意见反馈</h2>
               <textarea placeholder="在这里输入你想对老师说的话..." rows={5} style={{ width: '100%' }} />
               <button style={{ marginTop: '10px', padding: '10px 20px', backgroundColor: '#2563EB', color: '#fff', border: 'none', borderRadius: '8px' }}>
                   提交意见
               </button>
           </div>
       );
   }
   ```

### 2. 修走廊 (配置路由)
1. 根据学生端的路由设计，打开 `frontend/student_app/src/` 下的主路由文件（通常为 `app.tsx` 或组件切换逻辑）。
2. 将新页面导入并添加至导航或路由表中：
   ```tsx
   import StudentFeedback from '../screens/feedback';
   ```
3. 配置路径 `<Route path="/feedback" element={<StudentFeedback />} />`。
