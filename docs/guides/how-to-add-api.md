# 🔗 如何新增一个数据接口 (how-to-add-api.md)

> 适用对象：零基础学生。我们用“在厨房加一道菜，并告诉服务员怎么给客人端上去”来比喻如何新增一个 API 接口。

---

## 🍽️ 核心原理：前后端怎么通信？
新增一个接口需要分三步：
1. **厨房做菜 (后端)**：在 Java 后端写一个 Controller 接口，负责去数据库拿数据并准备好。
2. **铺电话线 (前端 API 定义)**：在前端的 `shared/api/modules/` 里定义一个拉取数据的函数。
3. **客人享用 (页面调用)**：在 React 页面里调用这个函数，把数据展示在网页上。

---

## 🥇 第一步：在后端写接口 (Java Spring Boot)

1. 进入 `backend/src/main/java/` 下的控制器文件夹 `controller`。
2. 找到对应的 Controller 文件（或者新建一个，如 `FeedbackController.java`）。
3. 编写一个公开的数据窗口，比如获取意见反馈列表：
   ```java
   @RestController
   @RequestMapping("/api/feedback")
   public class FeedbackController {

       @Autowired
       private FeedbackService feedbackService;

       // 告诉系统，当网页访问 GET /api/feedback 时，执行这个方法
       @GetMapping
       public ResponseEntity<?> getFeedbacks() {
           // 去数据库拿数据，并套上统一的盒子 { code: 200, data: [...], message: "成功" }
           return ResponseEntity.ok(new ApiResponse(200, feedbackService.getAll(), "操作成功"));
       }
   }
   ```

---

## 🥈 第二步：在前端注册接口 (teacher_app)

在我们的前端架构中，所有的 API 请求都统一归类在 `shared/api/modules/` 文件夹下。

1. 进入 `frontend/teacher_app/src/shared/api/modules/`。
2. 如果是针对反馈的新接口，可以新建 `feedback.ts`：
   ```typescript
   import { getEnhancedClient } from '../enhancedClientInstance';

   const client = getEnhancedClient();

   export const feedbackAPI = {
       // 获取所有反馈
       getAllFeedbacks: () => {
           // 通过 client 发送 GET 请求到 /api/feedback
           return client.get('/api/feedback');
       }
   };
   ```

---

## 🥉 第三步：在页面中展示数据 (React + React Query)

我们使用 `React Query` 来自动管理和缓存数据，这能免去繁琐的状态管理。

1. 打开你之前创建的网页文件 `src/features/feedback/feedback.tsx`。
2. 导入我们的 API 函数与 `useQuery`：
   ```tsx
   import React from 'react';
   import { useQuery } from '@tanstack/react-query';
   import { Table, Card } from 'antd';
   import { feedbackAPI } from '../../shared/api/modules/feedback';

   export default function FeedbackPage() {
       // useQuery 会自动发送请求，并给你加载状态 (isLoading) 和数据 (data)
       const { data, isLoading } = useQuery({
           queryKey: ['feedbacks'],
           queryFn: () => feedbackAPI.getAllFeedbacks()
       });

       const columns = [
           { title: '学号', dataIndex: 'studentId', key: 'studentId' },
           { title: '意见内容', dataIndex: 'content', key: 'content' },
       ];

       return (
           <Card title="学生意见反馈">
               <Table 
                   loading={isLoading} 
                   dataSource={data} // 把拿到的数据塞给表格展示
                   columns={columns} 
                   rowKey="id" 
               />
           </Card>
       );
   }
   ```
