#!/bin/zsh
cd "${0:A:h}"
mkdir -p -m 700 ./logs || exit 1
/Applications/ChatGPT.app/Contents/Resources/node -e 'let app=process.argv[1]; const f=require("fs").openSync("./logs/"+app+".log","a");const child=require("child_process").spawn(process.execPath,["live.mjs",app],{detached:true,stdio:["ignore",f,f]});console.log(child.pid);child.unref()' "$1"
