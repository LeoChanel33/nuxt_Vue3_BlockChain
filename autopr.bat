@echo off
echo ====================================
echo   🚀 Starting automated Git workflow (with conflict prevention)...
echo ====================================

:: 1. Get the current branch name and store it in a variable
for /f "delims=" %%a in ('git rev-parse --abbrev-ref HEAD') do set CURRENT_BRANCH=%%a

echo [1/5] Staging all changes (git add .)...
git add .

echo [2/5] Creating a quick commit...
git commit -m "Auto push for PR: %CURRENT_BRANCH%"

echo [3/5] 🔄 Fetching the latest main branch and rebasing...
:: First, fetch the latest state of main from origin
git fetch origin main
:: Rebase the current branch onto the latest main
git rebase origin/main

:: Failsafe: Check if a rebase conflict occurred
if %errorlevel% neq 0 (
    echo.
    echo ❌ WARNING: Code conflict detected!
    echo The automation script has paused because your modified files conflict with the latest main.
    echo.
    echo 🛠️ Please follow these steps to resolve it manually:
    echo   1. Open the conflicting files in VS Code and resolve them.
    echo   2. In the terminal, type: git add .
    echo   3. In the terminal, type: git rebase --continue
    echo   4. Manually push and create the PR:
    echo      git push origin %CURRENT_BRANCH% -f
    echo      gh pr create --fill --head %CURRENT_BRANCH% --base main
    echo ====================================
    exit /b %errorlevel%
)

echo [4/5] Pushing to remote branch (%CURRENT_BRANCH%)...
:: Since rebase changed the history, we must use -f (force) to push
git push origin %CURRENT_BRANCH% -f

echo [5/5] Creating Pull Request via GitHub CLI...
gh pr create --fill --head %CURRENT_BRANCH% --base main

:: Check if PR creation was successful
if %errorlevel% neq 0 (
    echo.
    echo ❌ ERROR: Failed to create Pull Request!
    echo Please check the error message above. Make sure you run "gh auth login" if not authenticated.
    exit /b %errorlevel%
)

echo ====================================
echo   ✅ Task completed! PR has been created.
echo   Waiting for Qodo bot to take over the Review...
echo ====================================