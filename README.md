# 课堂考勤与互动软件 - 教育管理系统 (含教学级核心注释)

本项目是一个包含教师端与学生端的综合教育管理系统。旨在提供便捷的课程管理、作业分发、考勤签到及数据统计功能。

为了帮助新手以及代码小白快速掌握基于 `Spring Boot + React + Vite` 的前后端分离架构，我们在系统最重要的骨架模块上植入了**大量详细无死角的中文教学级源码注释**，供学习参考。

---

## 📂 最新规范目录结构

```text
study_system/
├── backend/                 # Spring Boot 后端项目代码 (端口 8081)
│   ├── src/                 # 后端 Java 源码 (主业务逻辑区)
│   └── scripts/             # 数据库相关脚本
├── frontend/                # 🚀 大前端工程架构区 (统一规则管控)
│   ├── teacher_app/         # 教师端前端 (React + TypeScript + Vite, 端口 5173)
│   │   ├── src/features     # 按功能划分的模块组件库
│   │   ├── src/shared       # 全局共通资源 (网络、状态、工具类)
│   │   └── ...
│   └── student_app/         # 学生端前端 (React + TypeScript + Vite, 端口 5174)
│       └── ...
├── docs/                    # 项目统一指引文档目录
├── docker-compose.yml       # Docker 核心容器编排文件 (基础设施一键搭建)
└── organize_project.ps1     # 目录及命名自动化标准化清理治理脚本
```

---

## 🎯 教学版快速学习通道 (推荐新手优先阅读)

为了理解该项目是如何设计架构的，小白同学请务必按顺序精读以下 5 个为您量身定制了超详尽注释的核心文件：

1. **后端门卫（开源框架与拦截机制）**  
   👉 `backend/src/main/java/com/study_system/config/SecurityConfig.java`  
   *这里演示了 Spring Security 是如何处理跨域 CORS，如何实施 Token 免 Session 校验，以及安全白名单的。*

2. **接客前台（前后端数据交互中枢）**  
   👉 `backend/src/main/java/com/study_system/controller/TeacherController.java`  
   *这里讲解了 HTTP 的 GET/POST 协议如何打入后端、参数是如何被提取转化，并且又是如何被打包回给前端的。*

3. **大脑车间（最核心的高阶业务代码池）**  
   👉 `backend/src/main/java/com/study_system/service/UserService.java`  
   *了解为什么需要密码 BCrypt 单向加密验证、看懂高阶的多表逻辑判断及 Entity 脱敏。*

4. **前端网络泵（开源库 Axios 二次重构封装）**  
   👉 `frontend/teacher_app/src/shared/api/client.ts`  
   *体会前端是如何设置统一的防超时策略、全局网络报错降级阻截、以及权限无感传递架构。*

5. **大一统视图渲染（React 高阶组件交互）**  
   👉 `frontend/teacher_app/src/features/courses/courselist.tsx`  
   *感受真正的 React 组件是怎样绑定后端 State，以及从发包到拿到渲染画面的数据流转生命周期的。*

---

## 🛠️ 技术栈

- **后端**: Spring Boot 3.2, Java 17, MySQL 8.4 (Docker), Redis 7, MinIO
- **前端 (双端)**: React 19, Vite 6, TypeScript, TailwindCSS
- **安全拦截**: JWT (JSON Web Token) + Spring Security

## 🚀 环境配置与启动

项目摒弃了容易导致端口脏调用的遗留批处理，全程接轨主流标准。

### 第一步：启动容器基础设施 (必做)
本系统的数据池一律由 Docker 全权派发托管。保证您位于本 README 同级目录下（根目录）：
```shell
docker-compose up -d
```
> *注：首次启动将拉起 MySQL 等数据库，请预留出 15-20 秒给数据库引擎执行初始化内构。*

### 第二步：拉起核心后端
新开一个终端窗口，执行标量命令：
```shell
cd backend
mvn clean spring-boot:run
```

### 第三步：起动前端全家桶
建议开两个不同的终端运行各自端口服务。

**运行教师端**
```shell
cd frontend/teacher_app
npm install 
npm run dev
```

**运行学生端**
```shell
cd frontend/student_app
npm install 
npm run dev
```

### 数据库连参
- Docker 绑定端口：主外暴露设为 `3307` 自动挂载内网。
- 连接账号：`root`
- 连贯密码：`123456`
- *系统会自动借助 Flyway 执行数据库结构的自动创建并灌入假定数据！*
