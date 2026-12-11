@echo off
setlocal
call npm run format || exit /b 1
call npm run format:check || exit /b 1
call npm run lint || exit /b 1
call npm test || exit /b 1
call npm run build || exit /b 1
echo Validation passed.
