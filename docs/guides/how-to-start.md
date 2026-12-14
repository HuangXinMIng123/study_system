# 🚀 如何启动项目 (how-to-start.md)

> 适用对象：零基础学生与助教。本指南详细介绍了如何在本机运行“课堂考勤与互动系统”。

---

## 🍽️ 第一步：启动数据库与基础服务

本项目使用 Docker 运行 MySQL 和 MinIO，避免在本机安装复杂的数据库软件。

1. 打开命令行工具（Terminal 或 PowerShell）。
2. 确保位于项目根目录下（即包含 `docker-compose.yml` 的目录）。
3. 运行以下命令启动服务：
   ```bash
   docker-compose up -d
   ```
4. **服务地址速查**：
   - **MySQL 数据库**：`localhost:3307` （账号：`root` / 密码：`123456`）
   - **MinIO 对象存储控制台**：`http://localhost:9001` （账号：`minioadmin` / 密码：`minioadmin123`）

---

## 🍳 第二步：启动后端服务 (Spring Boot)

后端是系统的“大脑”，负责处理数据和提供 API 接口。

1. 新开一个命令行窗口，进入 `backend` 目录：
   ```bash
   cd backend
   ```
2. 运行 Spring Boot 服务：
   ```bash
   mvn spring-boot:run
   ```
3. **服务状态验证**：
   - 后端启动成功后，默认监听 `8081` 端口。
   - 访问 `http://localhost:8081/api/health` 可查看系统健康状态。
   - 访问 API 在线文档：`http://localhost:8081/swagger-ui.html`

---

## 🎨 第三步：启动教师端前端 (teacher_app)

教师端是供老师管理课程、发起考勤签到、批改作业的网页。

1. 新开一个命令行窗口，进入教师端目录：
   ```bash
   cd frontend/teacher_app
   ```
2. 安装所需依赖包（首次运行或修改依赖后执行）：
   ```bash
   npm install
   ```
3. 启动开发服务器：
   ```bash
   npm run dev
   ```
4. 启动成功后，在浏览器访问：`http://localhost:5173`
   - **默认开发账号**：`teacher1` / 密码：`123456`

---

## 📱 第四步：启动学生端前端 (student_app)

学生端是供学生在手机或浏览器上签到、查看知识点和完成作业的网页。

1. 新开一个命令行窗口，进入学生端目录：
   ```bash
   cd frontend/student_app
   ```
2. 安装所需依赖包：
   ```bash
   npm install
   ```
3. 启动开发服务器：
   ```bash
   npm run dev
   ```
4. 启动成功后，在浏览器访问控制台输出的地址（通常是 `http://localhost:5174` 或其他可用端口）。
