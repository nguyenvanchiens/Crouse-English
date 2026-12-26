"""python mutate.py <file> <test files, comma> <<< JSON [[old,new],...]: breaks the file one way at a time; every way must make a test fail."""
import json,subprocess,sys,shutil,os
f,tests=sys.argv[1],sys.argv[2].split(","); src=open(f,encoding="utf-8",newline="").read()
shutil.copy(f,f+".bak")
try:
    for old,new in json.load(sys.stdin):
        n=src.count(old)
        if n!=1: print("??",n,"x",old); continue
        open(f,"w",encoding="utf-8",newline="").write(src.replace(old,new))
        r=subprocess.run("npx vitest run "+" ".join(tests),shell=True,capture_output=True,text=True,encoding="utf-8")
        print("caught" if r.returncode else "NOT CAUGHT", "|", old[:60],"->",new[:40])
finally:
    open(f,"w",encoding="utf-8",newline="").write(src); assert open(f,"rb").read()==open(f+".bak","rb").read(); os.remove(f+".bak")
