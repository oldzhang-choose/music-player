﻿﻿# Music Player 打包脚本
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Music Player 打包程序" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 设置输出目录
$outputDir = "release-final-v3"

# 1. 构建项目
Write-Host "[1/2] 构建项目..." -ForegroundColor Yellow
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "构建失败" -ForegroundColor Red
    Read-Host "按任意键退出"
    exit 1
}
Write-Host "构建完成" -ForegroundColor Green

Write-Host ""

# 2. 打包
Write-Host "[2/2] 开始打包..." -ForegroundColor Yellow
npm run dist
if ($LASTEXITCODE -ne 0) {
    Write-Host "打包失败" -ForegroundColor Red
    Read-Host "按任意键退出"
    exit 1
}
Write-Host "打包完成!" -ForegroundColor Green

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   成功!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan

# 显示文件
Write-Host ""
Write-Host "输出目录: $(Resolve-Path $outputDir)" -ForegroundColor Cyan
Write-Host ""

if (Test-Path $outputDir) {
    $exeFiles = Get-ChildItem $outputDir -Filter "*.exe" -ErrorAction SilentlyContinue
    if ($exeFiles) {
        Write-Host "生成的文件:" -ForegroundColor Yellow
        foreach ($file in $exeFiles) {
            $sizeMB = [math]::Round($file.Length / 1MB, 2)
            Write-Host "   - $($file.Name) ($sizeMB MB)" -ForegroundColor Green
        }
    }
}

Write-Host ""
Read-Host "按任意键退出"
