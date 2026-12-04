"""Diorama original da expedição. Executar com blender -b -P modelar.py ou com bpy.

O modelo usa uma única malha estática com cor por face. O peregrino articulado
é desenhado e animado pelo Three.js para poder trocar roupa e acessórios.
"""
import json
import math
import random
from pathlib import Path

import bpy
from mathutils import Vector

OUT = Path(__file__).resolve().parent.parent
rng = random.Random(5419)
vertices, faces, colors = [], [], []
bosque, faces_bosque = [], []
terreno, piso_caminhavel = [], []
TAU = math.tau


def tint(color, factor):
    rgb = tuple(int(color[i:i+2], 16) for i in (0, 2, 4))
    return ''.join(f'{min(255, round(v*factor)):02x}' for v in rgb)


def face(points, color, direction=(0, 1, 0)):
    """Coordinates use the final world axes: x east, y up, z toward the camera."""
    a, b, c = map(Vector, points[:3])
    if (b-a).cross(c-a).dot(Vector(direction)) < 0:
        points = list(reversed(points))
    first = len(vertices)
    vertices.extend((x, -z, y) for x, y, z in points)
    faces.append(tuple(range(first, first+len(points))))
    colors.append(color)


def solid(points, polygons, color):
    center = sum(map(Vector, points), Vector()) / len(points)
    for polygon in polygons:
        pts = [points[i] for i in polygon]
        direction = sum(map(Vector, pts), Vector()) / len(pts) - center
        face(pts, color, direction)


def box(x, z, y, w, d, h, color, yaw=0):
    points=[]
    for level in [0,h]:
        for a,b in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]:
            points.append((x+a*math.cos(yaw)-b*math.sin(yaw),y+level,z+a*math.sin(yaw)+b*math.cos(yaw)))
    solid(points,[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],color)


def taper(x,z,y,r1,r2,h,color,n=7,stretch=1,angle=0):
    points=[(x+r*math.cos(TAU*i/n+angle),yy,z+stretch*r*math.sin(TAU*i/n+angle))
            for r,yy in [(r1,y),(max(.001,r2),y+h)] for i in range(n)]
    polys=[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    polys.extend([tuple(range(n)),tuple(range(n,n*2))])
    solid(points,polys,color)


def roof(x,z,y,w,d,h,color):
    points=[(x-w/2,y,z-d/2),(x+w/2,y,z-d/2),(x+w/2,y,z+d/2),
            (x-w/2,y,z+d/2),(x,y+h,z-d/2),(x,y+h,z+d/2)]
    solid(points,[(0,1,2,3),(0,1,4),(3,2,5),(1,2,5,4),(0,3,5,4)],color)


def arch(x,z,y,w,h,color,side=False):
    r=w/2
    shape=[(-r,0),(r,0),(r,h-r)]+[(r*math.cos(math.pi*i/8),h-r+r*math.sin(math.pi*i/8)) for i in range(1,9)]
    pts=[(x,y+dy,z+dx) if side else (x+dx,y+dy,z) for dx,dy in shape]
    face(pts,color,(1 if side>0 else -1,0,0) if side else (0,0,1))


def river(z):
    return -1.6+.14*z+.62*math.sin(.67*z)


def elevation(x,z):
    base=.49 + .09*math.cos(.97*x+.35*z)+.055*math.sin(1.5*z+.33*x)
    for cx,cz,rx,rz,height in [(-8,-4.9,3.7,2.2,1.12),(7,-4.7,4.2,2.8,1.47),(1,-6,2,2,1.15),(-9,4,2.8,2,.35),(7.7,3.6,3,2,.6)]:
        base += height*math.exp(-((x-cx)/rx)**2-((z-cz)/rz)**2)
    distance=abs(x-river(z))
    t=max(0,min(1,(distance-.52)/.6))
    return .06+(base-.06)*t


def sides(z):
    half=11.8*math.sqrt(max(.06,1-(z/7.8)**2))
    return -half+.32*math.sin(z*1.4),half+.38*math.cos(z*1.14)


def make_land():
    rows=terreno
    for j in range(29):
        z=-7.5+j*15/28
        left,right=sides(z)
        c=river(z)
        xs=[left+(c-1.14-left)*i/15 for i in range(16)]
        xs += [c-.77,c-.53,c+.53,c+.77,c+1.14]
        xs += [c+1.14+(right-c-1.14)*i/15 for i in range(1,16)]
        rows.append([(x,elevation(x,z),z) for x in xs])
    inicio=len(faces)
    for j in range(len(rows)-1):
        for i in range(len(rows[j])-1):
            a,b,c,d=rows[j][i],rows[j][i+1],rows[j+1][i+1],rows[j+1][i]
            if i==17: palette='528299'
            elif i in (16,18): palette='698b9f'
            elif i in (15,19): palette='82969a'
            else:
                val=math.sin((a[0]+a[2]*.35)*.7)+math.cos(a[2]*.84)
                palette= '6c8784' if val>.68 else ('74898c' if val>-.9 else '819493')
            for tri in [(a,b,c),(a,c,d)]:
                face(tri,tint(palette,rng.uniform(.984,1.014)))
    piso_caminhavel.extend(range(inicio,len(faces)))
    rim=rows[0]+[r[-1] for r in rows[1:]]+rows[-1][-2::-1]+[r[0] for r in rows[-2:0:-1]]
    for i,a in enumerate(rim):
        b=rim[(i+1)%len(rim)]
        levels=[(1,None),(.995,-.025),(.97,-.38),(.9,-.88),(.84,-1.05)]
        def level(p,l):
            k,y=l
            return (p[0]*k,p[1] if y is None else y,p[2]*k)
        for n,col in enumerate(['626e77','8f8394','736b84','5c576d']):
            face([level(a,levels[n]),level(b,levels[n]),level(b,levels[n+1]),level(a,levels[n+1])],tint(col,rng.uniform(.94,1.03)),(a[0],0,a[2]))
    # Preserve the settlement's seeded layout. The water surface is animated at runtime.
    for _ in range(57*4):
        rng.random()


STAGES=[(-8.55,3.25),(-7.05,-1.75),(-3.95,.72),(.88,3.47),(3.54,-.2),(7.5,-2.17)]
MAP_POINTS=[STAGES[0],(-9.1,1.2),STAGES[1],(-5.4,-2.0),STAGES[2],(-3,1.75),(-1.5,1.93),(.1,1.95),STAGES[3],(2.6,3.45),(3.07,1.53),STAGES[4],(4.55,-1.04),(6.18,-.78),STAGES[5]]


def path_samples():
    result=[];stops=[]
    for i in range(len(MAP_POINTS)-1):
        a=Vector(MAP_POINTS[max(0,i-1)]);b=Vector(MAP_POINTS[i])
        c=Vector(MAP_POINTS[i+1]);d=Vector(MAP_POINTS[min(len(MAP_POINTS)-1,i+2)])
        if MAP_POINTS[i] in STAGES:stops.append(len(result))
        for j in range(12):
            t=j/12
            point=.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3)
            result.append(tuple(point))
    stops.append(len(result))
    result.append(STAGES[-1])
    return result,stops


def chao(x,z):
    # Interpolate the two real triangles of the exported land panel.
    faixa=max(0,min(27,math.floor((z+7.5)*28/15)))
    t=max(0,min(1,(z-terreno[faixa][0][2])*28/15))
    def mix(p,q):return p+(q-p)*t
    for i in range(len(terreno[faixa])-1):
        a,b=terreno[faixa][i:i+2]
        d,c=terreno[faixa+1][i:i+2]
        xe,xd=mix(a[0],d[0]),mix(b[0],c[0])
        if xe-.000001<=x<=xd+.000001:
            xm,ym=mix(a[0],c[0]),mix(a[1],c[1])
            if x<=xm: u,v,hu,hv=xe,xm,mix(a[1],d[1]),ym
            else: u,v,hu,hv=xm,xd,ym,mix(b[1],c[1])
            return hu if v-u<.000001 else hu+(hv-hu)*(x-u)/(v-u)
    return elevation(x,z)


def road_height(x,z):
    dx=abs(x-river(1.92))
    if abs(z-1.92)<.43 and dx<1.32: return .66+.14*(1-(dx/1.28)**2)-.012
    if abs(z-1.92)<.43 and dx<1.75:
        t=(dx-1.32)/.43
        return (.66+.14*(1-(1.32/1.28)**2))*(1-t)+(chao(x,z)+.006)*t
    return chao(x,z)+.006


def trail():
    route,stops=path_samples()
    points=[];strip=[]
    for i,(x,z) in enumerate(route):
        before=Vector(route[max(0,i-1)]);after=Vector(route[min(len(route)-1,i+1)])
        diff=(after-before).normalized(); w=.26
        side=Vector((-diff.y,diff.x))*w
        pair=[(x+q*side.x,road_height(x+q*side.x,z+q*side.y),z+q*side.y) for q in [-1,-.67,-.33,0,.33,.67,1]]
        points.append([round(v,4) for v in (x,road_height(x,z)+.022,z)])
        if strip:
            col='c7b89c' if abs(x-river(z))>=1.26 else '9e8476'
            for k in range(len(pair)-1):
                for tri in [(strip[k],strip[k+1],pair[k+1]),(strip[k],pair[k+1],pair[k])]:
                    piso_caminhavel.append(len(faces));face(tri,col)
        strip=pair
    # A pilgrim starts on an irregular, paved wayside court instead of at a cut ribbon.
    x,z=STAGES[0]
    def ponto_adro(i,r):
        theta=i*TAU/48
        f=1+.045*math.sin(7*theta)+.035*math.sin(11*theta)
        xx,zz=x+r*.69*math.cos(theta)*f,z+r*.49*math.sin(theta)*f
        return xx,chao(xx,zz)+.009,zz
    for n in range(7):
        for i in range(48):
            a,b=ponto_adro(i,n/7),ponto_adro(i+1,n/7)
            c,d=ponto_adro(i+1,(n+1)/7),ponto_adro(i,(n+1)/7)
            for tri in ([(a,c,d)] if n==0 else [(a,b,c),(a,c,d)]):
                piso_caminhavel.append(len(faces));face(tri,'c7b89c')
    ponte_de_pedra()
    (OUT/'trilha.json').write_text(json.dumps({'pontos':points,'paradas':stops},separators=(',',':')),encoding='utf-8')
    return route


def ponte_de_pedra():
    z=1.92
    cx=river(z)
    def tabuleiro(dx):
        return .66+.14*(1-(dx/1.28)**2)
    def tramo(d,e,baixo_d,baixo_e,alto_d,alto_e,largura,cor):
        pontos=[(cx+xx,yy,z+lado*largura/2) for lado in (-1,1)
                for xx,yy in [(d,baixo_d),(e,baixo_e),(e,alto_e),(d,alto_d)]]
        solid(pontos,[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],cor)
    for i in range(15):
        a,b=math.pi*i/15,math.pi*(i+1)/15
        anel=[(.9*math.cos(t),.12+.40*math.sin(t)) for t in (a,b)]
        extradorso=[(1.035*math.cos(t),.12+.54*math.sin(t)) for t in (b,a)]
        perfil=anel+extradorso
        pts=[(cx+dx,y,z+lado*.403) for lado in (-1,1) for dx,y in perfil]
        cor=['b1a5a7','a3949a','c7b79b','baae9e'][i%4]
        solid(pts,[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],cor)
        (d,yd),(e,ye)=extradorso
        tramo(d,e,yd,ye,tabuleiro(d)-.036,tabuleiro(e)-.036,.75,'a3949a')
    for lado in (-1,1):
        tramo(lado*1.035,lado*1.31,-.10,-.05,tabuleiro(1.035)-.036,tabuleiro(1.31)-.036,.78,'82798a')
    for i in range(18):
        d,e=-1.31+i*2.62/18,-1.31+(i+1)*2.62/18
        tramo(d,e,tabuleiro(d)-.043,tabuleiro(e)-.043,tabuleiro(d),tabuleiro(e),.805,'c7b89c')
        piso_caminhavel.append(len(faces)-2)
        for lado in (-1,1):
            x=cx+(d+e)/2
            y=tabuleiro((d+e)/2)-.018
            box(x,z+lado*.369,y,.147,.092,.151,'a3949a' if i%3 else '82798a')
            box(x,z+lado*.369,y+.145,.144,.113,.045,'d0c1b2')


def staircase(x,z,y,w,steps):
    for i in range(steps):
        piso_caminhavel.append(len(faces)+1)
        box(x,z-i*.12,y,w-i*.015,.15,.06*(i+1),'c4b191')


def arquivolta(x,z,y,raio,largura):
    for i in range(15):
        a,b=math.pi*i/15+.008,math.pi*(i+1)/15-.008
        perfil=[(x+r*math.cos(t),y+r*math.sin(t)) for r,t in
                [(raio,a),(raio,b),(raio+largura,b),(raio+largura,a)]]
        pts=[(xx,yy,zz) for zz in [z-.035,z] for xx,yy in perfil]
        solid(pts,[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],
              ['d0c1b2','c7b79b','b1a5a7'][i%3])


def cathedral(x,z):
    y=elevation(x,z)-.09
    ash='b1a5a7';light='d0c1b2';mid='a3949a';shade='504758';slate='605c72'
    # Raised plateau and nave, flanked by side aisles and transepts.
    box(x,z,y-1.05,3.94,3.15,1.25,'82798a')
    box(x,z,y+.17,4.07,3.24,.13,light)
    floor=y+.28
    box(x,z-.32,floor,1.66,3.7,1.42,ash)
    roof(x,z-.32,floor+1.42,1.87,3.85,.53,'776576')
    for s in (-1,1):
        box(x+s*.93,z-.44,floor,.57,2.93,.83,mid)
        roof(x+s*.93,z-.44,floor+.83,.72,3.05,.25,'827081')
        for j in range(4):
            box(x+s*1.19,z-1.60+j*.73,floor,.13,.15,.82,light)
        for j in range(4):
            zz=z-1.49+j*.70
            arch(x+s*1.222,zz,floor+.26,.22,.41,shade,s)
            arch(x+s*1.226,zz,floor+.30,.148,.328,'bc6c79',s)
            box(x+s*1.229,zz,floor+.30,.012,.014,.28,mid)
            arch(x+s*.835,zz,floor+1.09,.20,.28,shade,s)
            arch(x+s*.839,zz,floor+1.115,.125,.214,'db975f',s)
        for j in range(5):
            zz=z-1.81+j*.70
            box(x+s*1.235,zz,floor,.16,.15,.63,mid)
            box(x+s*1.209,zz,floor+.63,.137,.126,.21,light)
            taper(x+s*1.208,zz,floor+.84,.093,.018,.15,light,4,angle=math.pi/4)
        box(x+s*.84,z-.32,floor+1.386,.095,3.72,.07,light)
    box(x,z-.97,floor,2.75,.86,1.10,ash)
    taper(x,z-.97,floor+1.53,.60,.53,.55,light,8)
    taper(x,z-.97,floor+2.08,.59,.19,.47,slate,8)
    taper(x,z-.97,floor+2.55,.12,.025,.26,mid,8)
    for side in (-1,1):
        tx=x+side*1.27; tz=z+1.28
        box(tx,tz,floor,.86,.87,1.71,ash)
        for dy,w,h in [(0,.94,.12),(.69,.91,.1),(1.59,1.0,.14),(2.40,.87,.13),(2.97,.63,.09)]:
            box(tx,tz,floor+dy,w,w,h,light)
        box(tx,tz,floor+1.70,.70,.70,.72,ash)
        for dx in (-.13,.13):
            arch(tx+dx,tz+.355,floor+1.78,.20,.48,shade)
            arch(tx+dx,tz+.359,floor+1.83,.116,.37,'f4bf77')
            arch(tx+.355,tz+dx,floor+1.78,.20,.48,shade,True)
            arch(tx+.359,tz+dx,floor+1.83,.116,.37,'f4bf77',True)
            arch(tx-.355,tz+dx,floor+1.78,.20,.48,shade,-1)
            arch(tx-.359,tz+dx,floor+1.81,.133,.38,'675f50',-1)
        box(tx,tz,floor+2.52,.51,.51,.47,mid)
        arch(tx,tz+.26,floor+2.57,.20,.31,shade)
        arch(tx+.26,tz,floor+2.57,.20,.31,shade,True)
        taper(tx,tz,floor+3.05,.36,.12,.38,slate,8,angle=math.pi/8)
        taper(tx,tz,floor+3.43,.14,.06,.22,ash,8)
        taper(tx,tz,floor+3.65,.064,0,.28,mid,6)
        for off in (-.32,.32):box(tx+off,tz+.44,floor+.09,.11,.085,1.50,light)
        for fx in (-.36,.36):
            for fz in (-.36,.36):
                taper(tx+fx,tz+fz,floor+1.70,.09,.015,.28,light,5)
                taper(tx+fx*.86,tz+fz*.86,floor+2.54,.051,.045,.14,light,6)
                taper(tx+fx*.86,tz+fz*.86,floor+2.68,.062,.008,.19,mid,6)
        for dx in (-.30,.30):
            taper(tx+dx,tz+.355,floor+1.73,.048,.041,.58,light,8)
            taper(tx+dx,tz+.36,floor+2.30,.057,.065,.085,light,8)
            taper(tx-.357,tz+dx,floor+1.73,.048,.041,.58,light,8)
        box(tx,tz,floor+3.89,.021,.021,.208,'64565d')
        box(tx,tz,floor+4.01,.14,.022,.023,'64565d')
        arch(tx,tz+.44,floor+.80,.25,.57,shade)
        arch(tx,tz+.445,floor+.85,.15,.45,'bc6c79')
    # Obradoiro central front, portico, splayed pediment and sculptural pinnacles.
    fz=z+1.55
    box(x,fz,floor,1.76,.29,1.91,ash)
    for a,w in [(.14,1.91),(.82,1.81),(1.48,1.79),(1.89,1.81)]:box(x,fz+.045,floor+a,w,.37,.08,light)
    roof(x,fz,floor+1.93,1.65,.30,.62,mid)
    for dx in (-.65,-.30,.30,.65):
        taper(x+dx,fz+.21,floor+.16,.067,.053,1.64,light,7)
    arch(x,fz+.17,floor+.13,.49,.68,shade)
    arch(x,fz+.175,floor+.14,.36,.57,'b7784e')
    for n,(raio,largura) in enumerate([(.182,.035),(.224,.040),(.27,.035)]):
        prof=fz+.208+n*.013
        arquivolta(x,prof,floor+.53,raio,largura)
        for lado in (-1,1):
            xx=x+lado*(raio+largura*.5)
            taper(xx,prof-.01,floor+.14,.021,.018,.34,light,8)
            box(xx,prof-.01,floor+.48,.054,.064,.05,light)
    box(x,fz+.183,floor+.14,.025,.014,.53,shade)
    arch(x,fz+.18,floor+.99,.37,.54,shade)
    arch(x,fz+.185,floor+1.015,.29,.49,'db975f')
    box(x,fz+.193,floor+1.015,.031,.012,.46,mid)
    box(x,fz+.193,floor+1.23,.27,.012,.031,mid)
    for dx in (-.52,.52):arch(x+dx,fz+.17,floor+1.09,.14,.37,'bc6c79')
    arch(x,fz+.19,floor+1.62,.20,.24,shade)
    for dx in (-.74,-.46,.46,.74):taper(x+dx,fz,floor+1.99,.085,0,.35,light,6)
    taper(x,fz,floor+2.5,.09,0,.39,light,6)
    for dx in (-.64,-.39,.39,.64):
        taper(x+dx,fz+.22,floor+2.0,.07,.055,.16,light,5)
        taper(x+dx,fz+.22,floor+2.16,.07,0,.12,light,5)
    staircase(x,z+2.15,y-.05,1.58,6)


def house(x,z,yaw=0,scale=1):
    y=elevation(x,z)-.05; s=scale
    # Keep roofs axis aligned with the building; villages group around the route.
    box(x,z,y,.73*s,.77*s,.57*s,rng.choice(['b6a6a5','baae9e','a49aaa']))
    roof(x,z,y+.57*s,.86*s,.88*s,.35*s,rng.choice(['876575','836373','906875','776a7c']))
    box(x+.18*s,z-.13*s,y+.67*s,.13*s,.13*s,.36*s,'b19c80')
    box(x-.11*s,z+.392*s,y,.17*s,.025*s,.34*s,'72664e')
    for dx in (-.24,.19):
        box(x+dx*s,z+.395*s,y+.32*s,.105*s,.025*s,.13*s,'f4bf77')
    box(x+.37*s,z+.04*s,y+.26*s,.017*s,.15*s,.195*s,'db975f')
    # Recessed shutters, sills and eaves give the stone houses depth at eye level.
    for dx in (-.24,.19):
        for lado in (-1,1):
            box(x+(dx+lado*.076)*s,z+.405*s,y+.308*s,.036*s,.017*s,.151*s,'695543')
        box(x+dx*s,z+.411*s,y+.302*s,.153*s,.041*s,.018*s,'d0c1b2')
        box(x+dx*s,z+.410*s,y+.315*s,.013*s,.011*s,.133*s,'584a3f')
        box(x+dx*s,z+.410*s,y+.375*s,.107*s,.011*s,.012*s,'584a3f')
    for lado in (-1,1):
        box(x-.11*s+lado*.096*s,z+.405*s,y,.026*s,.055*s,.345*s,'d0c1b2')
    box(x-.11*s,z+.409*s,y+.331*s,.226*s,.063*s,.039*s,'d0c1b2')
    box(x-.11*s,z+.427*s,y,.232*s,.095*s,.021*s,'a3949a')
    box(x+.18*s,z-.13*s,y+.99*s,.171*s,.171*s,.055*s,'a3949a')
    box(x,z+.439*s,y+.555*s,.79*s,.024*s,.031*s,'645447')


def tree(x,z,h,pine=True):
    inicio=len(faces)
    y=elevation(x,z)-.025
    taper(x,z,y,.087*h,.048*h,.48*h,'786647',6)
    if pine:
        co=rng.choice(['3f645d','365d5b','496d63','486966','476c68'])
        for dh,rad,ht in [(.24,.32,.5),(.48,.25,.40),(.68,.17,.35)]:
            taper(x,z,y+h*dh,h*rad,.006,h*ht,tint(co,1+(dh-.24)*.13),6,angle=.24)
    else:
        co=rng.choice(['6a8177','817b84','657f79','886f7f','78827a'])
        taper(x,z,y+h*.37,.16*h,.34*h,.21*h,co,7);taper(x,z,y+h*.58,.34*h,.25*h,.25*h,tint(co,1.04),7)
        taper(x,z,y+h*.83,.25*h,.055*h,.15*h,tint(co,1.07),7)
    bosque.append([round(x,4),round(z,4),round(y,4),round(h,4)])
    faces_bosque.extend(range(inicio,len(faces)))


def dress(route):
    houses=[(-8.35,-1.72,.90),(-9.0,-1.1,.78),(-7.9,-2.8,.95),(-6.76,-3.12,.90),
            (-5.65,-3.43,.76),(1.1,1.51,.83),(2.12,1.36,.68),(8.1,1.1,.83),(8.85,.19,.70)]
    for x,z,s in houses:house(x,z,scale=s)
    for px,pz in STAGES:
        x,z=(px+.63,pz+.41) if (px,pz)==STAGES[0] else (px-.48,pz+.38)
        y=chao(x,z)-.012
        taper(x,z,y,.088,.072,.071,'8f8792',8)
        taper(x,z,y+.071,.026,.018,.428,'5a5361',8)
        taper(x,z,y+.499,.050,.072,.026,'6e6268',4,angle=math.pi/4)
        taper(x,z,y+.525,.061,.072,.112,'f4bf77',4,angle=math.pi/4)
        for a in [math.pi/4+j*math.pi/2 for j in range(4)]:
            taper(x+.049*math.cos(a),z+.049*math.sin(a),y+.521,.005,.005,.122,'584a3f',5)
        taper(x,z,y+.637,.09,.018,.065,'64565d',4,angle=math.pi/4)
        taper(x,z,y+.700,.013,0,.04,'64565d',6)
    # Pilgrimage chapel with campanile beside the first bend.
    x,z=-8.09,1.15;y=elevation(x,z)
    box(x,z,y,.70,.92,.56,'d9c6a4');roof(x,z,y+.56,.83,1.04,.4,'b97755')
    box(x-.27,z+.39,y+.5,.30,.30,.6,'d8c3a3');arch(x-.27,z+.55,y+.8,.14,.23,'675f50')
    taper(x-.27,z+.39,y+1.08,.24,.025,.27,'8b8674',4,angle=math.pi/4)
    arch(x-.352,z+.015,y+.02,.215,.385,'504758',-1)
    arch(x-.356,z+.015,y+.033,.165,.325,'72664e',-1)
    arch(x-.425,z+.375,y+.80,.145,.231,'504758',-1)
    for lado in (-1,1):
        box(x-.361,z+.015+lado*.118,y+.015,.041,.035,.27,'d0c1b2')
    # Stone cruceiro and a half-ruined arch (the sculpture stage).
    x,z=4.57,.3;y=elevation(x,z)
    for i in range(3):box(x,z,y+i*.10,.71-i*.14,.71-i*.14,.105,'aa9f82')
    taper(x,z,y+.27,.11,.085,.86,'c7b79b',8);box(x,z,y+1.1,.13,.15,.61,'b9ac8e');box(x,z,y+1.37,.48,.145,.13,'c9b99e')
    for x,z in [(-4.3,-.46),(.25,4.32),(3.0,-1.68)]:
        y=elevation(x,z);box(x,z,y,.09,.09,.62,'745b3f');box(x+.06,z,y+.49,.34,.075,.115,'ba9362')
    # A wayside market, walled garden and stone gates give each bend a landmark.
    for x,z,col in [(1.75,2.62,'985c69'),(-5.27,-2.93,'8c7e90')]:
        y=elevation(x,z)
        box(x,z,y+.1,.65,.40,.26,'796859')
        for dx in (-.30,.30):
            for dz in (-.18,.18):box(x+dx,z+dz,y+.22,.04,.04,.49,'64565d')
        for stripe in range(5):
            box(x-.30+stripe*.15,z,y+.69,.153,.53,.045,col if stripe%2==0 else 'c8b9ac')
    for x,z in [(-4.4,4.18),(4.55,-3.17)]:
        for i in range(6):
            ax=x+i*.20;ay=elevation(ax,z)
            box(ax,z,ay-.02,.19,.11,.29 if i in (0,5) else .17,'8b8385')
    for x,z in [(-7.1,-5.20),(-3.17,-4.62),(8.35,4.51),(5.90,3.85),(3.20,-4.70)]:
        for _ in range(4):
            ax=x+rng.uniform(-.35,.35);az=z+rng.uniform(-.30,.30);ay=elevation(ax,az)
            taper(ax,az,ay-.07,.27,.16,rng.uniform(.24,.53),'88828e',5,stretch=.76,angle=rng.uniform(0,3))
    for cx,cz,radius,n in [(-7.4,-4.4,2.3,33),(-3.6,-4.85,1.3,18),(.8,-4.55,1.85,31),(7.35,3.65,2.15,29),(-5.6,4.55,1.6,21),(-9.4,.2,1.15,11)]:
        grown=[]
        for _ in range(n*3):
            x=cx+rng.uniform(-radius,radius);z=cz+rng.uniform(-radius,radius)
            if (x-cx)**2+(z-cz)**2>radius**2 or not (-7<z<7):continue
            lo,hi=sides(z)
            if not (lo+.42<x<hi-.42) or abs(x-river(z))<1.15:continue
            if any((x-a)**2+(z-b)**2<.67**2 for a,b in route):continue
            if any((x-a)**2+(z-b)**2<.70**2 for a,b,s in houses):continue
            if any((x-a)**2+(z-b)**2<.45**2 for a,b in grown):continue
            grown.append((x,z));tree(x,z,rng.uniform(.86,1.77),rng.random()>.25)
            if len(grown)>=n:break
    for i in range(65):
        z=rng.uniform(-6.8,6.8);lo,hi=sides(z);x=rng.uniform(lo+.45,hi-.45)
        if abs(x-river(z))>.78 and any((x-a)**2+(z-b)**2<.43**2 for a,b in route):continue
        y=elevation(x,z);s=rng.uniform(.09,.29)
        taper(x,z,y-.04,s,s*.70,s*.65,rng.choice(['a7aa8e','afa88c','b4ac91']),5,stretch=.68,angle=rng.random())


def export():
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    make_land();route=trail();cathedral(7.65,-4.2);dress(route)
    dados=json.loads((OUT/'trilha.json').read_text(encoding='utf-8'))
    dados['bosque']=bosque
    dados['postes']=[[round((px+.63) if i==0 else (px-.48),4),round((pz+.41) if i==0 else (pz+.38),4)] for i,(px,pz) in enumerate(STAGES)]
    (OUT/'trilha.json').write_text(json.dumps(dados,separators=(',',':')),encoding='utf-8')
    mesh=bpy.data.meshes.new('Terreno, povoado e catedral');mesh.from_pydata(vertices,[],faces);mesh.update()
    attr=mesh.color_attributes.new(name='Cores',type='BYTE_COLOR',domain='CORNER')
    for poly,col in zip(mesh.polygons,colors):
        rgb=tuple(int(col[i:i+2],16)/255 for i in (0,2,4))+(1,)
        for li in poly.loop_indices:attr.data[li].color_srgb=rgb
    mat=bpy.data.materials.new('Pigmentos do diorama');mat.use_nodes=True
    vc=mat.node_tree.nodes.new('ShaderNodeVertexColor');vc.layer_name='Cores'
    bsdf=mat.node_tree.nodes.get('Principled BSDF');bsdf.inputs['Roughness'].default_value=1.
    mat.node_tree.links.new(vc.outputs['Color'],bsdf.inputs['Base Color'])
    obj=bpy.data.objects.new('Expedição Compostela',mesh);bpy.context.collection.objects.link(obj);mesh.materials.append(mat)
    # Self-lit stained glass and lanterns keep their amber/ruby color at moonrise.
    glass_indices={}
    for pigment,kind in [('f4bf77','Lanterna de âmbar'),('bc6c79','Vitral rubi'),('db975f','Vitral dourado')]:
        glass=bpy.data.materials.new(kind);glass.use_nodes=True
        glass_bsdf=glass.node_tree.nodes.get('Principled BSDF')
        rgb=tuple((int(pigment[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
        glass_bsdf.inputs['Base Color'].default_value=(0,0,0,1)
        glass_bsdf.inputs['Emission Color'].default_value=rgb
        glass_bsdf.inputs['Emission Strength'].default_value=1.
        glass_indices[pigment]=len(mesh.materials);mesh.materials.append(glass)
    for poly,col in zip(mesh.polygons,colors):
        if col in glass_indices:poly.material_index=glass_indices[col]
    # Standalone GLB viewers retain the grove. Three.js renders its detailed foliage
    # at the same positions, using the heights exported along with the route.
    copas=mat.copy();copas.name="Bosque simplificado";mesh.materials.append(copas)
    for i in faces_bosque:mesh.polygons[i].material_index=len(mesh.materials)-1
    solo=mat.copy();solo.name="Piso percorrivel";mesh.materials.append(solo)
    for i in piso_caminhavel:mesh.polygons[i].material_index=len(mesh.materials)-1
    bpy.ops.export_scene.gltf(filepath=str(OUT/'compostela.glb'),export_format='GLB',export_yup=True,export_cameras=False,export_lights=False,export_animations=False)
    print(f'Diorama: {len(faces)} faces. Blender {bpy.app.version_string}')


if __name__=='__main__':
    export()
