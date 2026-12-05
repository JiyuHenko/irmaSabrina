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
    natural=.06+(base-.06)*t
    # O adro desce para a praça; a cabeceira assenta no prolongamento do outeiro.
    afastamento=max(5.22-x,x-10.08,-7.20-z,z-.39,0)
    peso=max(0,1-afastamento/.87)
    peso=peso*peso*(3-2*peso)
    terrapleno=PRACA+.42*max(0,min(1,(-2.71-z)/.83))
    return natural+(terrapleno-natural)*peso


def sides(z):
    half=11.8*math.sqrt(max(.06,1-(z/7.8)**2))
    direita=half+.38*math.cos(z*1.14)
    # Espaço de circulação contínuo atrás da cabeceira e do transepto.
    if z<-3.8:
        direita=max(direita,10.78-.23*abs(z+5.2)-1.16*max(0,-6.95-z))
    return -half+.32*math.sin(z*1.4),direita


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
    # O outeiro prolonga-se para além da área jogável. Ao contornar a
    # cabeceira, a câmera pode recuar sobre a encosta ainda coberta de terra.
    def encosta(p,t):
        x,y,z=p
        peso=max(0,min(1,(x-2.1)/1.65))*max(0,min(1,(2.6-z)/2))
        d=math.hypot(x,z)
        x+=x/d*t*peso*4.6
        z+=z/d*t*peso*4.6
        nivel=y+(-.22-y)*t*t*(3-2*t)
        return (x,nivel+.06*math.sin(x*.9+z)*math.sin(math.pi*t)*peso,z)
    for i,a in enumerate(rim):
        b=rim[(i+1)%len(rim)]
        if max(a[0],b[0])>2.1 and min(a[2],b[2])<2.6:
            for j in range(5):
                v=[encosta(p,t) for p,t in [(a,j/5),(b,j/5),(b,(j+1)/5),(a,(j+1)/5)]]
                for tri in ((0,1,2),(0,2,3)):
                    piso_caminhavel.append(len(faces));face([v[k] for k in tri],'74898c')
        levels=[(1,None),(.995,-.025),(.97,-.38),(.9,-.88),(.84,-1.05)]
        def level(p,l):
            k,y=l
            return (p[0]*k,p[1] if y is None else y,p[2]*k)
        for n,col in enumerate(['626e77','8f8394','736b84','5c576d']):
            face([level(a,levels[n]),level(b,levels[n]),level(b,levels[n+1]),level(a,levels[n+1])],tint(col,rng.uniform(.94,1.03)),(a[0],0,a[2]))
    # Preserve the settlement's seeded layout. The water surface is animated at runtime.
    for _ in range(57*4):
        rng.random()


STAGES=[(-8.55,3.25),(-7.05,-1.75),(-3.95,.72),(.88,3.47),(3.54,-.2),(7.65,-.82)]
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


# Materiais das peças talhadas: pequenas diferenças de pigmento substituem a
# textura de alvenaria nas superfícies que foram lavradas de uma única pedra.
CLARA, MEL, PATINA = 'd7c8ad', 'c6b49a', 'a59680'
LAJES = ('bdb7a9','c5beae','b6b2a5','c0b9aa')
PEDRA, MURO, BASE = 'd0c1b2', 'b1a5a7', 'a3949a'
VIDRO, FERRO, BRONZE = '526477', '474345', '827050'
PRACA, SOLEIRA = .94, 1.38
paredes_catedral, guardas_escadas, rota_escada = [], [], []


def extrudir_frente(x,z,y,contorno,prof,cor):
    """Perfil de cantaria ou tímpano no plano vertical da fachada."""
    pts=[(x+xx,y+yy,zz) for zz in (z-prof,z) for xx,yy in contorno]
    n=len(contorno)
    solid(pts,[tuple(range(n)),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],cor)


def torneado(x,z,y,perfil,cor,n=10):
    # Um só perfil torneado evita tampas coplanares entre os anéis.
    pts=[(x+r*math.cos(TAU*i/n),y+h,z+r*math.sin(TAU*i/n)) for h,r in perfil for i in range(n)]
    nveis=len(perfil)
    lados=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i)
           for j in range(nveis-1) for i in range(n)]
    solid(pts,lados+[tuple(range(n)),tuple(range((nveis-1)*n,nveis*n))],cor)


def haste(a,b,r,cor,raio_final=None,n=7):
    a,b=Vector(a),Vector(b)
    eixo=(b-a).normalized()
    u=eixo.cross(Vector((0,0,1)) if abs(eixo.z)<.92 else Vector((1,0,0))).normalized()
    v=eixo.cross(u)
    pts=[tuple(p+(u*math.cos(TAU*i/n)+v*math.sin(TAU*i/n))*raio)
         for p,raio in [(a,r),(b,r if raio_final is None else raio_final)] for i in range(n)]
    solid(pts,[tuple(range(n)),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],cor)


def pinaculo(x,z,y,h):
    perfil=[(0,.155),(.08,.17),(.15,.12),(.25,.11),(.32,.16),(.41,.14),
            (.55,.074),(.61,.10),(.69,.086),(.83,.04),(1,.009)]
    torneado(x,z,y,[(a*h,b*h) for a,b in perfil],MEL,8)


def coluna(x,z,y,r,h):
    box(x,z,y,r*2.55,r*2.58,h*.085,MEL)
    perfil=[(0,1.22),(.045,1.29),(.075,1.07),(.105,1),(.76,.84),
            (.78,.97),(.83,.88),(.86,1.23),(.91,1.3)]
    torneado(x,z,y+h*.085,[(a*h,b*r) for a,b in perfil],CLARA,10)
    box(x,z,y+h*.97,r*2.74,r*2.49,h*.03,CLARA)


def arco_talhado(x,z,y,r,aro,prof,cor=CLARA,rot=0,partes=11):
    """Arco vazado. Os leitos radiais e a espessura são geometria verdadeira."""
    co,si=math.cos(rot),math.sin(rot)
    for i in range(partes):
        a,b=math.pi*i/partes,math.pi*(i+1)/partes
        e=aro*(1.17 if i==partes//2 else 1)
        pts=[]
        for dz in (-prof/2,prof/2):
            for ang,raio in [(a,r),(b,r),(b,r+e),(a,r+e)]:
                xx=raio*math.cos(ang)
                pts.append((x+xx*co-dz*si,y+raio*math.sin(ang),z+xx*si+dz*co))
        solid(pts,[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],
              cor if i%4!=1 or cor!=CLARA else MEL)


def vao(x,z,y,w,h,vidro=True):
    r=w/2
    arch(x,z,y,w,h,FERRO)
    arch(x,z+.004,y+.017,w-.038,h-.040,VIDRO if vidro else '615747')
    for lado in (-1,1):
        box(x+lado*(r+.021),z+.007,y-.01,.042,.072,h-r+.01,MEL)
    arco_talhado(x,z+.018,y+h-r,r,.041,.074)
    box(x,z+.01,y-.025,w+.13,.114,.035,CLARA)
    if vidro:
        # Panos de vidro soprado, com reflexos frios independentes entre os
        # montantes de chumbo. As cores deixam legíveis as vidraças à distância.
        for i in range(-2,3):
            for j in range(3):
                dx=i*w*.157; xx=x+dx
                box(xx,z+.007,y+.038+j*h*.175,w*.147,.004,h*.161,
                    ['667484','77818b','647682','71818a'][(i+j+6)%4])
        for i in range(-2,3):
            dx=i*w*.157
            alto=h-r+math.sqrt(max(0,(r-.014)**2-dx**2))
            box(x+dx,z+.012,y+.015,.009,.01,alto-.015,FERRO)
        for i in range(1,5):
            yy=h*.183*i
            meia=r if yy<h-r else math.sqrt(max(0,r*r-(yy-h+r)**2))
            box(x,z+.014,y+yy,2*meia,.012,.009,FERRO)


def estatua(x,z,y,h):
    box(x,z,y,h*.41,h*.36,h*.09,MEL)
    # Veste paneada, ombros, capuz e halo do peregrino no nicho do remate.
    torneado(x,z,y+.085*h,[(0,h*.17),(.41*h,.086*h),(.55*h,.12*h),(.66*h,.05*h)],CLARA,7)
    torneado(x,z,y+.71*h,[(0,.045*h),(.055*h,.092*h),(.15*h,.085*h),(.185*h,.034*h)],CLARA,8)
    torneado(x,z,y+h*.834,[(0,h*.104),(.017*h,.111*h),(.051*h,.067*h),(.081*h,.025*h)],MEL,9)
    for lado in (-1,1):
        ombro=(x+lado*h*.087,y+h*.654,z)
        mao=(x+lado*h*.106,y+h*(.55 if lado>0 else .41),z+h*.092)
        haste(ombro,mao,h*.051,MEL,h*.035)
        for j in (0,1):
            haste((x+lado*h*(.04+j*.037),y+h*.44,z+h*.054),
                  (x+lado*h*(.08+j*.04),y+h*.106,z+h*.079),h*.012,MEL,h*.019)
    haste((x+h*.172,y+h*.08,z+h*.13),(x+h*.126,y+h*.91,z+h*.102),h*.011,PATINA)


def campanario(x,z,y):
    w=.81
    box(x,z,y,w,.77,2.10,MURO)
    for a,larg,esp in [(0,.91,.11),(.57,.84,.035),(1.10,.85,.07),(1.93,.87,.06),(2.015,.94,.093)]:
        box(x,z,y+a,larg,larg*.94,esp,PEDRA)
    for s in (-1,1):
        for t in (-1,1):
            box(x+s*.338,z+t*.321,y+.10,.111,.107,1.88,BASE)
        coluna(x+s*.323,z+.377,y+1.17,.043,.74)
        box(x+s*.312,z+.376,y+.115,.085,.087,.986,PEDRA)
        box(x+s*.294,z+.405,y+.201,.047,.055,.82,MEL)
        coluna(x+s*.168,z+.407,y+1.183,.028,.488)
    vao(x,z+.39,y+.18,.238,.50)
    vao(x,z+.39,y+1.23,.227,.48,False)
    arco_talhado(x,z+.414,y+1.61,.166,.038,.053)
    estatua(x,z+.408,y+1.232,.368)
    # Os quatro lados são abertos entre os pilares, incluindo os arcos centrais.
    for nivel,larg,h in [(2.10,.765,.89),(3.065,.465,.465)]:
        piso=y+nivel
        meia=larg/2; recuo=meia-.059
        for sx in (-1,1):
            for sz in (-1,1):
                box(x+sx*recuo,z+sz*recuo,piso,.116,.116,h,BASE)
                coluna(x+sx*(recuo+.020),z+sz*(recuo+.020),piso+.05,.046*(larg/.76),h*.88)
        for rot in (0,math.pi/2,math.pi,3*math.pi/2):
            co,si=math.cos(rot),math.sin(rot)
            xx,zz=x-meia*si,z+meia*co
            larg_pilar=.059 if larg>.5 else .048
            box(xx,zz,piso,larg_pilar,.077,h*.75,MEL,rot)
            metade=(larg/2-.104)/2
            for s in (-1,1):
                off=s*(metade+larg_pilar*.5)
                arco_talhado(xx+co*off,zz+si*off,piso+h*.73,metade,.043,.084,CLARA,rot,7)
            if larg>.5:
                box(xx,zz,piso+.13,larg-.08,.055,.034,MEL,rot)
                for s in (-3,-2,-1,1,2,3):
                    box(xx+co*s*larg*.106,zz+si*s*larg*.106,piso+.025,.019,.027,.12,CLARA,rot)
        box(x,z,piso+h-.057,larg+.10,larg+.10,.068,MEL)
        box(x,z,piso+h+.009,larg+.14,larg+.14,.064,CLARA)
        for sx in (-1,1):
            for sz in (-1,1):
                pinaculo(x+sx*meia,z+sz*meia,piso+h+.072,larg*.43)
    # Bronze recuado: silhueta e badalo visíveis através da dupla arcada.
    box(x,z,y+2.695,.45,.072,.045,'625344')
    for dx in (-.15,.15):
        torneado(x+dx,z,y+2.35,[(0,.107),(.026,.112),(.07,.083),(.21,.052),(.23,.029)],BRONZE,12)
        torneado(x+dx,z,y+2.31,[(0,.016),(.025,.029),(.055,.013)],FERRO,8)
    cimborrio=[(0,.269),(.035,.263),(.092,.201),(.15,.186),(.232,.173),
               (.29,.132),(.345,.081),(.368,.085),(.405,.079),(.429,.046)]
    torneado(x,z,y+3.60,cimborrio,MEL,16)
    for i in range(8):
        ang=i*math.pi/4
        nervura=[(x+r*math.cos(ang),y+3.60+h,z+r*math.sin(ang)) for h,r in cimborrio[1:7]]
        for a,b in zip(nervura,nervura[1:]):haste(a,b,.012,CLARA,n=5)
    pinaculo(x,z,y+4.024,.256)
    box(x,z,y+4.266,.014,.014,.18,BRONZE)
    box(x,z,y+4.382,.107,.014,.013,BRONZE)


def fachada(x,z,y):
    for lado in (-1,1):
        campanario(x+lado*1.42,z-.39,y)
    box(x,z-.20,y,2.09,.38,1.86,MURO)
    # A frente central avança em três planos até o frontão recortado.
    pontos=[(-.99,0),(.99,0),(.99,.11),(.86,.13),(.78,.20),(.74,.37),
            (.61,.38),(.54,.47),(.47,.67),(.33,.71),(.33,.97),(.24,1.12),
            (0,1.23),(-.24,1.12),(-.33,.97),(-.33,.71),(-.47,.67),
            (-.54,.47),(-.61,.38),(-.74,.37),(-.78,.20),(-.86,.13),(-.99,.11)]
    extrudir_frente(x,z-.018,y+1.84,pontos,.30,MURO)
    for s in (-1,1):
        for dx,r in [(s*.505,.050),(s*.615,.047),(s*.942,.039)]:
            coluna(x+dx,z+.048,y+.085,r,1.02)
            coluna(x+dx,z+.046,y+1.18,r*.95,.73)
        for dx,w,yy in [(.55,.29,1.09),(.55,.27,1.92),(.92,.21,1.10),(.92,.22,1.90)]:
            box(x+s*dx,z+.01,y+yy,w,.22,.076,PEDRA)
        vao(x+s*.776,z+.001,y+.16,.178,.63)
        vao(x+s*.779,z+.001,y+1.25,.165,.43)
        arco_talhado(x+s*.768,z+.028,y+1.62,.115,.045,.051)
        for dx,yy,hh in [(.96,1.99,.36),(.71,2.20,.36),(.46,2.56,.28),(.29,2.82,.22)]:
            pinaculo(x+s*dx,z-.01,y+yy,hh)
        # Volutas em relevo nos ombros do retábulo de pedra.
        for dx,yy,r in [(.76,1.99,.076),(.52,2.34,.083),(.325,2.68,.068)]:
            for j in range(9):
                a=j*math.pi/7
                rr=r*(1-.058*j)
                box(x+s*(dx+rr*math.cos(a)),z+.017,y+yy+rr*math.sin(a),.031,.055,.030,MEL)
    # Porta dupla, tímpano em concha e o janelão de dois andares.
    vao(x,z+.012,y+.006,.756,.78,False)
    box(x,z+.025,y+.015,.026,.021,.51,FERRO)
    for s in (-1,1):
        box(x+s*.183,z+.025,y+.016,.341,.018,.468,'50554d')
        for i in range(2):
            for j in range(3):
                xx=x+s*(.092+i*.158);yy=y+.037+j*.148
                box(xx,z+.041,yy,.135,.018,.128,'6f6958')
                box(xx,z+.052,yy+.01,.11,.008,.107,'575e55')
                box(xx,z+.059,yy+.021,.081,.009,.081,'656c60')
        torneado(x+s*.055,z+.063,y+.21,[(0,.013),(.02,.018),(.038,.012)],BRONZE,7)
    for j in range(13):
        a=(j+.5)*math.pi/13
        xx=.32*math.cos(a);yy=.27*math.sin(a)
        pts=[(x,y+.487,z+.046),(x+xx-.015,y+.49+yy,z+.048),(x+xx+.015,y+.49+yy,z+.048)]
        face(pts,MEL,(0,0,1))
    arco_talhado(x,z+.043,y+.406,.42,.071,.104)
    vao(x,z+.024,y+1.012,.475,.70)
    vao(x,z+.016,y+1.84,.526,.64)
    arco_talhado(x,z+.057,y+2.203,.29,.053,.085)
    box(x,z+.04,y+1.75,.72,.19,.075,CLARA)
    for s in (-1,1):
        coluna(x+s*.342,z+.057,y+1.858,.039,.59)
        coluna(x+s*.217,z+.047,y+2.53,.035,.39)
        arco_talhado(x+s*.73,z+.019,y+2.02,.09,.035,.057)
    vao(x,z+.005,y+2.57,.221,.355,False)
    estatua(x,z+.032,y+2.567,.292)
    arco_talhado(x,z+.049,y+2.79,.14,.043,.074)
    pinaculo(x,z-.09,y+3.015,.254)
    box(x,z-.09,y+3.26,.012,.012,.119,BRONZE)
    box(x,z-.09,y+3.334,.077,.014,.011,BRONZE)


def corpo_cruciforme(x,z,y):
    """Nártex, naves escalonadas, braços do transepto, cruzeiro e cabeceira a leste."""
    fundo=.33
    def parede(dx,dz,w,d,topo,cor):
        box(x+dx,z+dz,fundo,w,d,y+topo-fundo,cor)
        paredes_catedral.append([round(x+dx,3),round(z+dz,3),round(w/2+.055,3),round(d/2+.055,3)])
    parede(0,-.40,3.68,.80,.06,BASE)
    parede(0,-1.52,1.94,2.50,.66,MURO)
    parede(0,-2.63,3.70,.72,.94,MURO)
    parede(0,-3.05,1.20,.85,.85,MURO)
    # As alas da praça prolongam a frente baixa nas duas direções. A loggia
    # superior recua atrás das colunas e deixa ver o céu entre os vãos.
    for lado,larg in [(-1,1.48),(1,.90)]:
        xc=lado*(1.82+larg/2)
        parede(xc,-.49,larg,.67,.61,MURO)
        box(x+xc,z-.48,y+.60,larg+.04,.72,.055,PEDRA)
        box(x+xc,z-.74,y+.64,larg,.14,.34,BASE)
        n=5 if lado<0 else 3
        for i in range(n+1):
            xx=x+xc-larg/2+.045+i*(larg-.09)/n
            coluna(xx,z-.20,y+.653,.032,.31)
            if i<n:
                cent=xx+(larg-.09)/(2*n)
                arch(cent,z-.151,y+.17,.118,.25,FERRO)
                box(cent,z-.143,y+.147,.15,.044,.032,MEL)
        box(x+xc,z-.48,y+.963,larg+.08,.73,.068,PEDRA)
        roof(x+xc,z-.48,y+1.027,larg+.10,.74,.13,'776576')
    box(x,z-1.48,y+.61,.98,2.62,.54,MURO)
    roof(x,z-1.58,y+1.15,1.11,2.80,.39,'776576')
    for s in (-1,1):
        roof(x+s*.65,z-1.53,y+.66,.81,2.47,.23,'776576')
        for j in range(4):
            zz=z-.84-j*.395
            box(x+s*.96,zz,y-.055,.121,.122,.68,PEDRA)
            arch(x+s*.973,zz-.18,y+.12,.122,.31,FERRO,s)
            arch(x+s*.495,zz-.16,y+.89,.12,.20,VIDRO,s)
            arco_talhado(x+s*.981,zz-.18,y+.369,.064,.023,.037,MEL,math.pi/2,7)
            arco_talhado(x+s*.498,zz-.16,y+1.03,.061,.017,.027,MEL,math.pi/2,7)
    # Duas águas do transepto têm cumeeira perpendicular à nave.
    for s in (-1,1):
        xx=x+s*.98; zz=z-2.63;w=.86;d=1.78
        pts=[(xx+dx,y+.94,zz+dz) for dx,dz in [(-d/2,-w/2),(d/2,-w/2),(d/2,w/2),(-d/2,w/2)]]
        pts.extend([(xx-d/2,y+1.31,zz),(xx+d/2,y+1.31,zz)])
        solid(pts,[(0,1,2,3),(0,3,4),(1,2,5),(0,1,5,4),(3,2,5,4)],'776576')
        for j in range(2):
            arch(x+s*1.855,z-2.80+j*.35,y+.26,.164,.40,VIDRO,s)
        for off in (.78,1.39):
            taper(x+s*off,z-3.02,fundo,.188,.188,y+.52-fundo,MURO,12)
            taper(x+s*off,z-3.02,y+.52,.217,.018,.16,'776576',12)
    taper(x,z-2.63,y+1.08,.485,.485,.73,PEDRA,8,angle=math.pi/8)
    taper(x,z-2.63,y+1.70,.52,.50,.092,MEL,8,angle=math.pi/8)
    torneado(x,z-2.63,y+1.79,[(0,.493),(.07,.428),(.16,.34),(.235,.19),(.27,.085)],'776576',12)
    pinaculo(x,z-2.63,y+2.058,.25)
    taper(x,z-3.35,fundo,.69,.69,y+.82-fundo,MURO,20)
    taper(x,z-3.35,y+.82,.735,.193,.31,'776576',20)
    paredes_catedral.append([x,z-3.48,.69,.54])
    for i in range(5):
        a=(i-2)*math.pi/5
        xx,zz=x+.619*math.sin(a),z-3.36-.619*math.cos(a)
        taper(xx,zz,fundo,.226,.226,y+.46-fundo,MURO,12)
        taper(xx,zz,y+.46,.253,.042,.19,'776576',12)
        taper(xx,zz,y+.424,.24,.24,.033,MEL,12)
        # As janelas da cabeceira seguem o arco de cada capela.
        for off in (-.79,0,.79):
            ang=a+off
            xxv,zzv=xx+.223*math.sin(ang),zz-.223*math.cos(ang)
            pts=[(xxv+u*math.cos(ang),y+.105+v,zzv+u*math.sin(ang)) for u,v in
                 [(-.038,0),(.038,0),(.038,.186),(.029,.216),(0,.228),(-.029,.216),(-.038,.186)]]
            face(pts,VIDRO,(math.sin(ang),0,-math.cos(ang)))
        paredes_catedral.append([round(xx,3),round(zz,3),.23,.23])


def praceta(x,z):
    # A cama de assentamento coincide com o piso da física. Cada laje é
    # cortada à medida na borda; a junta de 4 mm deixa entrever a argamassa.
    for j in range(16):
        for i in range(20):
            a,b=x-2.18+i*.218,z+.035+j*.183
            pts=[(xx,chao(xx,zz)+.012,zz) for xx,zz in [(a,b),(a+.218,b),(a+.218,b+.183),(a,b+.183)]]
            for tri in [(0,1,2),(0,2,3)]:
                piso_caminhavel.append(len(faces))
                face([pts[k] for k in tri],'c7b89c')
    largura,prof=4.36,.183*16
    for j in range(12):
        za=z+.035+j*prof/12+.002;zb=z+.035+(j+1)*prof/12-.002
        limites=[0]+[k*.44+(j%2)*.22 for k in range(11) if 0<k*.44+(j%2)*.22<largura]+[largura]
        for i,(a,b) in enumerate(zip(limites,limites[1:])):
            xa=x-largura/2+a+.002;xb=x-largura/2+b-.002
            pts=[(xx,chao(xx,zz)+.019,zz) for xx,zz in [(xa,za),(xb,za),(xb,zb),(xa,zb)]]
            cor=LAJES[(j*3+i*7+(j*i)%5)%len(LAJES)]
            face([pts[k] for k in (0,1,2)],cor)
            face([pts[k] for k in (0,2,3)],cor)


def escadaria(x,z):
    solo=PRACA+.012
    meia=(SOLEIRA+solo)/2
    def macico(dx,dz,w,d,topo):
        piso_caminhavel.append(len(faces)+1)
        box(x+dx,z+dz,PRACA-.17,w,d,topo-PRACA+.17,'c4b191')
    def guarda(x1,z1,y1,x2,z2,y2):
        # Balaustrada inclinada com corrimão contínuo e apoios torneados.
        dx,dz=x2-x1,z2-z1
        L=math.hypot(dx,dz); nx,nz=-dz/L*.023,dx/L*.023
        pts=[(x+xx+s*nx,yy+h,z+zz+s*nz) for h in (0,.034)
             for xx,zz,yy,s in [(x1,z1,y1+.144,-1),(x2,z2,y2+.144,-1),(x2,z2,y2+.144,1),(x1,z1,y1+.144,1)]]
        solid(pts,[(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],CLARA)
        n=max(1,round(L/.125))
        for j in range(n+1):
            t=j/n;xx=x+x1+t*dx;zz=z+z1+t*dz;yy=y1+t*(y2-y1)
            if j in [0,n]:
                box(xx,zz,yy-.033,.063,.066,.22,MEL)
                torneado(xx,zz,yy+.182,[(0,.04),(.018,.044),(.045,.03),(.065,.009)],CLARA,8)
            else:
                torneado(xx,zz,yy-.025,[(0,.022),(.036,.026),(.071,.015),(.104,.024),(.135,.017),(.17,.021)],MEL,6)
        guardas_escadas.append([round(x+(x1+x2)/2,3),round(z+(z1+z2)/2,3),abs(dx)/2+.031,abs(dz)/2+.031])
    macico(0,.41,.62,.77,SOLEIRA)
    for s in (-1,1):
        macico(s*1.40,.99,.36,.95,meia)
        for i in range(9):
            t=(i+.5)/9
            macico(s*(.27+t*.96),1.292,.96/9+.001,.352,solo+(meia-solo)*(i+1)/9)
            macico(s*(1.23-t*.93),.655,.93/9+.001,.307,meia+(SOLEIRA-meia)*(i+1)/9)
        guarda(s*.31,.807,SOLEIRA,s*1.19,.807,meia)
        guarda(s*.30,.496,SOLEIRA,s*1.20,.496,meia)
        guarda(s*1.568,.532,meia,s*1.568,1.447,meia)
        guarda(s*1.22,.802,meia,s*1.22,1.118,meia)
        guarda(s*1.23,1.465,meia,s*1.55,1.465,meia)
        guarda(s*1.23,.516,meia,s*1.55,.516,meia)
        guarda(s*.285,1.465,solo,s*1.20,1.465,meia)
        guarda(s*.285,1.118,solo,s*1.20,1.118,meia)
        guarda(s*.32,.06,SOLEIRA,s*.32,.478,SOLEIRA)
    guarda(-.30,.794,SOLEIRA,.30,.794,SOLEIRA)
    # Low door to the crypt recessed in the central foundation.
    arch(x,z+.799,solo,.229,.29,FERRO)
    arco_talhado(x,z+.80,solo+.178,.117,.022,.028,MEL)
    rota_escada.extend([[x,z+1.52],[x,z+1.285],[x+1.395,z+1.285],
                        [x+1.395,z+.653],[x,z+.653],[x,z+.20]])


def cathedral(x,z):
    praceta(x,z)
    corpo_cruciforme(x,z,SOLEIRA)
    fachada(x,z,SOLEIRA)
    escadaria(x,z)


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
    for x,z in postes_trilha():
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
    for x,z in [(-4.4,4.18)]:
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
            if 4.72<x<9.02 and 1.0<z<4.35:continue  # Clareira diante da praça.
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
        if 5.33<x<9.97 and -7.18<z<-.12:
            continue
        y=elevation(x,z);s=rng.uniform(.09,.29)
        taper(x,z,y-.04,s,s*.70,s*.65,rng.choice(['a7aa8e','afa88c','b4ac91']),5,stretch=.68,angle=rng.random())


def postes_trilha():
    pontos=[(x-.48,z+.38) for x,z in STAGES]
    pontos[0]=(STAGES[0][0]+.63,STAGES[0][1]+.41)
    pontos[-1]=(6.23,-.57)
    return [(round(x,4),round(z,4)) for x,z in pontos]


def export():
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    make_land();route=trail()
    inicio_catedral=len(faces)
    cathedral(7.65,-2.62)
    fim_catedral=len(faces)
    dress(route)
    dados=json.loads((OUT/'trilha.json').read_text(encoding='utf-8'))
    dados['catedral']={'paredes':paredes_catedral,'guardas':guardas_escadas,'subida':rota_escada,
                      'porta':rota_escada[-1]}
    dados['bosque']=bosque
    dados['postes']=postes_trilha()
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
    for nome,pigmentos in [('Cantaria do Obradoiro',(MURO,BASE,PEDRA)),('Granito esculpido',(CLARA,MEL,PATINA,*LAJES))]:
        material=mat.copy();material.name=nome;mesh.materials.append(material)
        for i in range(inicio_catedral,fim_catedral):
            if colors[i] in pigmentos:mesh.polygons[i].material_index=len(mesh.materials)-1
    solo=mat.copy();solo.name="Piso percorrivel";mesh.materials.append(solo)
    for i in piso_caminhavel:mesh.polygons[i].material_index=len(mesh.materials)-1
    bpy.ops.export_scene.gltf(filepath=str(OUT/'compostela.glb'),export_format='GLB',export_yup=True,export_cameras=False,export_lights=False,export_animations=False)
    print(f'Diorama: {len(faces)} faces. Blender {bpy.app.version_string}')


if __name__=='__main__':
    export()
