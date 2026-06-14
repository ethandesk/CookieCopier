@echo off
chcp 65001 >nul
echo 打包时将提示输入版本号，版本会显示在浏览器扩展管理页。
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\pack.ps1"
if errorlevel 1 (
    echo.
    echo 打包失败，请检查上方错误信息。
    pause
    exit /b 1
)

echo.
echo =========================================
echo  请将 dist\一键提取Cookie.zip 拖入浏览器安装
echo  1. 打开 chrome://extensions 或 edge://extensions
echo  2. 开启【开发者模式】
echo  3. 将 zip 文件拖入页面即可安装或更新
echo  更新时若出现重复扩展，请删除旧版后重新拖入
echo =========================================
echo.

explorer /select,"%~dp0dist\一键提取Cookie.zip"
pause
