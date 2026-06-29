@echo off
chcp 65001 >nul
echo.
echo ============================================================
echo   SUA LOI UPLOAD ANH (STORAGE) - N^&N Studio
echo ============================================================
echo.

set SQL_FILE=database\sql_scripts\FIX_STORAGE.sql

if exist "%SQL_FILE%" (
  powershell -NoProfile -Command "[Console]::OutputEncoding = [Text.UTF8Encoding]::new(); Get-Content -Path '%SQL_FILE%' -Raw -Encoding UTF8 | Set-Clipboard"
  echo [OK] Da copy noi dung file FIX_STORAGE.sql vao Clipboard!
) else (
  echo [!] Khong tim thay file %SQL_FILE%
  pause
  exit /b
)

echo.
echo Cac buoc tiep theo:
echo   1. Trinh duyet se tu dong mo trang Supabase SQL Editor.
echo   2. Nhan Ctrl+V de dan doan ma SQL.
echo   3. Bam nut "Run" (mau xanh) de thuc thi.
echo   4. Quay lai trang Admin va thu upload anh lai.
echo.
pause

start https://supabase.com/dashboard/project/uxlbrtcsqdkwnohapaxj/sql/new
