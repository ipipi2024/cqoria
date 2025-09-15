# cleearing cache
# Kill all node processes
taskkill /f /im node.exe
taskkill /f /im npm.exe
taskkill /f /im npx.exe

# Wait a moment, then try to delete
Start-Sleep -Seconds 2
Remove-Item -Recurse -Force .next

