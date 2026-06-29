@echo off
chcp 65001 >nul
echo.
echo ============================================================
echo   KHOI TAO / SUA TOAN BO DATABASE - N^&N Studio
echo ============================================================
echo.

set SQL_FILE=database\sql_scripts\FULL_SETUP.sql

if exist "%SQL_FILE%" (
  powershell -NoProfile -Command "[Console]::OutputEncoding = [Text.UTF8Encoding]::new(); Get-Content -Path '%SQL_FILE%' -Raw -Encoding UTF8 | Set-Clipboard"
  echo [OK] Da copy toan bo noi dung FULL_SETUP.sql vao Clipboard!
) else (
  echo [!] Khong tim thay file %SQL_FILE%
  pause
  exit /b
)

echo.
echo Cac buoc tiep theo de tao bang va sua loi:
echo   1. Trinh duyet se tu dong mo trang Supabase SQL Editor.
echo   2. Nhan Ctrl+V de dan toan bo doan ma SQL (co chua tat ca cac bang products, orders, storage...).
echo   3. Bam nut "Run" (mau xanh o duoi cung ben phai) de thuc thi.
echo   4. Quay lai website va thu dang nhap/them san pham lai.
echo.
pause

start https://supabase.com/dashboard/project/uxlbrtcsqdkwnohapaxj/sql/new
