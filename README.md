>前排提醒：纯AI项目

# CS 竞技游戏前端系统

一个基于 Vue 3 + Vite 构建的 CS 竞技游戏前端系统，提供实时数据展示、用户管理和管理员控制功能。

## 📋 项目简介

该项目是一款 CS 竞技游戏的前端系统，主要用于展示游戏实时数据、处理用户登录和提供管理员控制界面。系统采用现代化的 Web 技术栈，实现了实时数据更新、响应式设计和良好的用户体验。

## ✨ 核心功能

### 🔹 实时数据展示
- **击杀消息推送**：通过 SSE (Server-Sent Events) 技术实现实时击杀消息推送
- **队伍状态更新**：每 30 秒自动更新队伍和玩家状态
- **动态数据展示**：按队伍分类展示玩家信息，支持展开/折叠

### 🔹 用户认证系统
- **双角色登录**：支持玩家和管理员两种角色登录
- **安全认证**：基于 API 的安全认证机制
- **本地存储**：用户信息本地持久化

### 🔹 角色专属功能
- **玩家仪表板**：个人游戏数据展示和操作
- **管理员控制面板**：完整的游戏管理功能

### 🔹 其他功能
- **响应式设计**：适配不同屏幕尺寸
- **现代化 UI**：深色主题设计，美观易用
- **PDF 导出**：支持游戏数据导出为 PDF
- **二维码生成**：支持生成游戏相关二维码

## 🛠️ 技术栈

| 技术 | 版本 | 用途 |
|------|------|------|
| Vue 3 | 3.5.24 | 前端框架 |
| Vite | 7.2.4 | 构建工具 |
| Vue Router | 4.6.3 | 路由管理 |
| Axios | 1.13.2 | HTTP 客户端 |
| SSE | - | 实时数据推送 |
| jspdf | 3.0.4 | PDF 生成 |
| jspdf-autotable | 5.0.2 | PDF 表格生成 |
| qrcode.vue | 3.6.0 | 二维码生成 |
| vue-qrcode-reader | 5.7.3 | 二维码读取 |
| html2canvas | 1.4.1 | 网页截图 |

## 📁 项目结构

```
├── src/
│   ├── assets/          # 静态资源（图片、图标等）
│   ├── components/      # Vue 组件
│   │   ├── Login.vue          # 登录组件
│   │   ├── Dashboard.vue      # 玩家仪表板
│   │   ├── AdminDashboard.vue # 管理员控制面板
│   │   └── HelloWorld.vue     # 示例组件
│   ├── composables/     # 组合式函数（共享逻辑）
│   │   └── team.js            # 队伍相关逻辑
│   ├── router/          # 路由配置
│   │   └── index.js           # 路由定义
│   ├── services/        # API 服务
│   │   └── api.js             # API 请求封装
│   ├── utils/           # 工具函数
│   ├── views/           # 视图组件
│   ├── App.vue          # 根组件
│   ├── main.js          # 入口文件
│   └── style.css        # 全局样式
├── public/              # 公共资源
├── package.json         # 项目配置
├── vite.config.js       # Vite 配置
└── README.md            # 项目说明
```

## 🚀 快速开始

### 🔧 环境要求

- Node.js 18.x 或更高版本
- npm 或 yarn 包管理器

### 📦 安装依赖

```bash
# 使用 npm
npm install

# 使用 yarn
yarn install
```

### 🔨 开发模式

```bash
# 使用 npm
npm run dev

# 使用 yarn
yarn dev
```

项目将在 `http://localhost:5173` 启动

### 📦 生产构建

```bash
# 使用 npm
npm run build

# 使用 yarn
yarn build
```

构建产物将生成在 `dist/` 目录

### 👀 预览生产构建

```bash
# 使用 npm
npm run preview

# 使用 yarn
yarn preview
```

## 🔗 路由配置

| 路径 | 组件 | 功能 | 角色 |
|------|------|------|------|
| `/` | Login.vue | 登录页面 | 所有用户 |
| `/dashboard` | Dashboard.vue | 玩家仪表板 | 玩家 |
| `/admin_dashboard` | AdminDashboard.vue | 管理员控制面板 | 管理员 |

## 📱 主要组件说明

### Login.vue
- **功能**：处理用户登录和角色切换
- **特性**：支持玩家/管理员双角色登录，表单验证，加载状态管理
- **位置**：`src/components/Login.vue`

### Dashboard.vue
- **功能**：玩家个人仪表板，展示个人游戏数据
- **特性**：实时数据更新，个人统计信息，操作界面
- **位置**：`src/components/Dashboard.vue`

### AdminDashboard.vue
- **功能**：管理员控制面板，管理游戏和用户
- **特性**：完整的游戏管理功能，用户管理，数据统计
- **位置**：`src/components/AdminDashboard.vue`

## 📡 技术架构

### 🔹 数据流设计
- **实时数据**：采用 SSE 技术实现服务器到客户端的单向实时数据推送
- **定时更新**：关键数据每 30 秒自动刷新
- **数据共享**：通过 Vue 3 的 `provide/inject` API 实现组件间数据共享

### 🔹 组件通信
- **父子组件**：通过 props 和 emit 通信
- **跨级组件**：通过 provide/inject 共享数据
- **全局状态**：使用共享的响应式数据管理全局状态

### 🔹 API 设计
- **模块化**：按功能模块组织 API 请求
- **错误处理**：统一的错误处理机制
- **请求拦截**：支持请求和响应拦截

## 🛡️ 安全特性

- **安全认证**：基于 API 的安全认证机制
- **本地存储加密**：用户信息安全存储
- **输入验证**：表单输入严格验证

## 📝 开发说明

### 🎨 样式设计

- 采用深色主题设计，符合游戏类应用风格
- 使用 CSS 变量统一管理颜色和样式
- 响应式设计，适配不同屏幕尺寸

### 🔄 实时数据更新

系统通过以下方式实现实时数据更新：

1. **SSE 连接**：建立长连接接收服务器推送的击杀消息
2. **定时请求**：每 30 秒主动请求获取队伍状态
3. **数据缓存**：本地缓存数据，减少不必要的请求

## 🤝 贡献指南

欢迎提交 Issue 和 Pull Request！

1. Fork 项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开 Pull Request

## 📄 许可证

[MIT](https://choosealicense.com/licenses/mit/) License

## 📊 项目状态

- [x] 基础框架搭建
- [x] 用户登录功能
- [x] 实时数据展示
- [x] 管理员控制面板
- [x] 响应式设计
- [x] 文档完善

---

**享受游戏，享受开发！** 🎮💻
