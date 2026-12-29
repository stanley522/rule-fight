# Builds index.html from src/: the template has /*SIM*/ and /*RENDER*/ placeholders.
s=open('src/template.html',encoding='utf8').read()
s=s.replace('/*RENDER*/',open('src/render.js',encoding='utf8').read()).replace('/*SIM*/',open('src/sim1.js',encoding='utf8').read()+'\n'+open('src/skel.js',encoding='utf8').read())
open('index.html','w',encoding='utf8').write(s)
