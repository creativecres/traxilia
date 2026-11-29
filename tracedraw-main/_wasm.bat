call "C:\Program Files\Microsoft Visual Studio\2022\Professional\VC\Auxiliary\Build\vcvars64.bat" >nul
set TRACEDRAW_WEB_FONTS=D:\WEB CREATIVECR\respaldo\traxilia\public\td\fonts
cargo build --target wasm32-unknown-unknown --profile web -p tracedraw 2>&1
