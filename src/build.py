import subprocess
g=open('game.js').read(); old=open('/home/claude/b/game.js').read()
i=old.index("let AC=null;const last"); j=old.index("/* ---------- drawing"); snd=old[i:j].replace("mg(){","rocket(){noise(.35,900,.2);tone(220,60,.25,.1,'sawtooth')},fire(){noise(.2,700,.06)},mg(){").replace("mg:.07,","mg:.07,fire:.16,")
if '//SOUND' in g: g=g.replace("//SOUND",snd); open('game.js','w').write(g)
subprocess.check_call('npx esbuild game.js --bundle --minify-whitespace --minify-syntax --format=iife --outfile=out.js --log-level=error',shell=True)
open('out.html','w').write(open('page.html').read().replace('BUILDID',str(int(__import__('time').time()))).replace('/*JS*/',open('out.js').read().replace('</script','<\\/script')))
