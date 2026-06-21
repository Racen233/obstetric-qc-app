# 萧山区产科质控中心报表系统

基于 Flask + SQLite 的在线表单填报与管理后台系统。

## 功能

- **填报表单** (/)
- **管理后台** (/admin)

## 本地运行

```bash
pip install flask
python app.py
```

## 部署到 PythonAnywhere

1. 将代码推送到 GitHub
2. 在 PythonAnywhere 打开 Bash 终端：
   ```
   git clone https://github.com/Racen233/obstetric-qc-app.git
   cd obstetric-qc-app
   pip install --user flask
   ```
3. 在 Web 配置页设置 WSGI 文件指向 `app.py`
4. 重载网站即可
