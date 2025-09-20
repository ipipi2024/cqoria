# cleearing cache
# Kill all node processes
taskkill /f /im node.exe
taskkill /f /im npm.exe
taskkill /f /im npx.exe

# Wait a moment, then try to delete
Start-Sleep -Seconds 2
Remove-Item -Recurse -Force .next

# useing school powershell
$env:PATH = "C:\Users\ipipi2022\Desktop\nodejs\node-v22.19.0-win-x64;$env:PATH"

git reset --hard HEAD~1
git push --force-with-lease origin main

taskkill /PID 18252 /F

i can we move on