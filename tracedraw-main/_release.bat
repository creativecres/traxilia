call "C:\Program Files\Microsoft Visual Studio\2022\Professional\VC\Auxiliary\Build\vcvars64.bat" >nul
cargo build --release -p tracedraw -p tracedraw-cli 2>&1
