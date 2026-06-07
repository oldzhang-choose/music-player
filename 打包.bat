@echo off
chcp 65001 >nul
title Music Player 打包程序
echo ========================================
echo    Music Player 打包程序
echo ========================================
echo.

REM 检查管理员权限
net session >nul 2>&1
if %errorLevel% == 0 (
    echo [管理员权限]
) else (
    echo [请求管理员权限...
    powershell -Command "Start-Process '%~f0' -Verb RunAs"
    exit /b
)

REM 切换到脚本所在目录
cd /d "%~dp0"

REM 执行PowerShell打包脚本
echo 开始打包...
echo.

powershell -ExecutionPolicy Bypass -File scripts\package.ps1

if %errorLevel% neq 0 (
    echo.
    echo 打包过程出错！
    pause
)
