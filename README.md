# 萧山区产科质控中心报表系统

基于 Node.js + Express + SQLite 的在线表单填报与管理后台系统。

## 功能

- **填报表单** - 填写产科质控 27 项监测指标，支持暂存草稿和提交
- **管理后台** - 查看所有提交记录，支持筛选、查看详情、编辑、删除

## 快速部署

在 [Railway.app](https://railway.app) 选择 `Deploy from GitHub repo`，选择此仓库即可自动部署。

## 本地运行

```bash
npm install
npm start
```

访问 `http://localhost:3000` 使用填报表单
访问 `http://localhost:3000/admin` 使用管理后台
