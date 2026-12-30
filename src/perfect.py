import math,json,sys
r5=lambda v:(lambda q:math.floor(v/q+.5)*q)(5 if v<=50 else 10 if v<=150 else 25)
# name: dps, range share, space, price
I={'rifle':(7.83,.30,1,70),'mg':(27,.40,2,150),'mortar':(22.5,.70,2,175),'sniper':(21.4,.90,2,275),'gren':(42.2,.50,2,250),'jav':(33.3,.70,2,300),'how':(42.9,1,3,300),'tank':(171.4,.80,4,600),'drone':(80,.90,2,750),'himars':(214.3,1,4,825),'heli':(320,.90,4,1175)}
opt=[]
for k,(d,rg,sp,c) in I.items():
    cc=c
    for l,m in enumerate((1,1.15,1.38,2.07)):
        if l: cc+=r5(c*(.12,.15,.25)[l-1])
        opt.append((d*rg*m,sp,math.ceil(cc/10)))
N=2400;best=[[0]*37 for _ in range(N+1)]
for c in range(1,N+1):
    b=best[c]
    for s in range(1,37):
        x=max(best[c-1][s],b[s-1])
        for v,sp,cost in opt:
            if sp<=s and cost<=c:
                y=best[c-cost][s-sp]+v
                if y>x:x=y
        b[s]=x
def P(cash):
    o=0
    for s,w in((12,0),(24,200),(36,550)):
        c=int((cash-w)//10)
        if c>0:o=max(o,best[min(N,c)][s])
    return o
inc=lambda w:round(60+2.2*w)
sup=[0,10,22,36,52,70];buy={4:110,8:175,14:275,22:425,32:600};walls={20:250,45:525}
cash=300;lv=0;out=[]
for w in range(1,201):
    if w in buy: cash-=buy[w];lv+=1
    if w in walls: cash-=walls[w]
    out.append((round(cash),round(P(cash)))); cash+=inc(w)+sup[lv]
json.dump(out,open('perfect.json','w'))
print([(w,)+out[w-1] for w in(1,2,3,5,8,10,15,20,30,40,50,60,70,80,100,150,200)])
