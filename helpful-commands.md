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

# evans computer powershell
$env:PATH = "C:\Users\ipipi2022\Desktop\node-v22.19.0-win-x64\node-v22.19.0-win-x64;$env:PATH"

# in bash
export PATH="C:\Users\ipipi2022\Desktop\node-v22.19.0-win-x64\node-v22.19.0-win-x64:$PATH"

# Git's global configuration commands
git config --global user.name "Ipule Pipi"
git config --global user.email "ipulepipi60@gmail.com"

git reset --hard HEAD~1
git push --force-with-lease origin main

taskkill /PID 18252 /F

i can we move on

#test


# ACCESS KEY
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


I want a “focus mode” like ChatGPT: when you submit, your new prompt pins to the very top of the viewport, the previous history scrolls out of sight (but remains in order and scrollable), and the assistant’s streaming reply fills the visible space underneath.

