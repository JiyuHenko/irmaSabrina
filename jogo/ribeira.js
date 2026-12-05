import {
    BufferGeometry, Color, Float32BufferAttribute, InstancedMesh, IcosahedronGeometry,
    Mesh, MeshStandardMaterial, Object3D, ShaderMaterial
} from "./vendor/three-0.187.0.js?v=20925268a5a4";

export function criarRibeira(cena,curso,altura,random,panorama){
    const pos=[],uv=[],tri=[], fatias=160,faixa=12;
    for(let j=0;j<=fatias;j++){
        const z=-12+24*j/fatias;
        for(let i=0;i<=faixa;i++){
            const lateral=2*i/faixa-1;
            const x=curso(z)+lateral*(.65+Math.sin(z*2.3)*.017);
            pos.push(x,.113,z);uv.push(lateral,z);
            const n=j*(faixa+1)+i;
            if(j&&i)tri.push(n-faixa-2,n-1,n,n-faixa-2,n,n-faixa-1);
        }
    }
    const g=new BufferGeometry();
    g.setAttribute("position",new Float32BufferAttribute(pos,3));g.setAttribute("uv",new Float32BufferAttribute(uv,2));g.setIndex(tri);
    const agua=new ShaderMaterial({
        uniforms:{tempo:{value:0},panorama:{value:panorama},profundo:{value:new Color("#34524c")},leito:{value:new Color("#807b60")}},
        vertexShader:`
            varying vec2 fluxo; varying vec3 mundo;
            void main(){
                fluxo=uv;mundo=(modelMatrix*vec4(position,1.)).xyz;
                gl_Position=projectionMatrix*viewMatrix*vec4(mundo,1.);
            }`,
        fragmentShader:`
            uniform float tempo; uniform vec3 profundo,leito;
            uniform sampler2D panorama;
            varying vec2 fluxo; varying vec3 mundo;
            void main(){
                vec2 p=mundo.xz;
                float d=abs(fluxo.x);
                float r=sin(p.y*18.+p.x*6.-tempo*1.25+sin(p.x*13.+p.y*2.8));
                float s=cos(p.y*32.-p.x*10.-tempo*1.85+cos(p.x*19.+p.y*4.));
                float t=sin(p.x*27.+p.y*10.-tempo*.7);
                vec3 normal=normalize(vec3(.035*(r+t),1.,.065*r+.042*s));
                vec3 olho=normalize(cameraPosition-mundo);
                vec3 direcao=reflect(-olho,normal);
                vec2 uvCeu=vec2(fract(atan(direcao.z,-direcao.x)/6.283185),
                    .5+asin(clamp(direcao.y,-1.,1.))/3.141593);
                vec3 reflexo=texture2D(panorama,uvCeu).rgb;
                float fresnel=.16+.78*pow(1.-max(.0,dot(olho,normal)),3.);
                float margem=smoothstep(.45,1.,d);
                float cascalho=.91+.09*sin(p.x*67.+r)*cos(p.y*83.+s);
                vec3 fundo=mix(profundo,leito*cascalho,margem*.76);
                vec3 col=mix(fundo,reflexo,fresnel);
                float brilho=pow(max(0.,dot(direcao,normalize(vec3(-.75,.35,.38)))),72.);
                col+=vec3(.35,.19,.09)*brilho;
                col*=.78+.22*smoothstep(.18,.67,abs(p.y-1.92));
                gl_FragColor=vec4(col,1.);
                #include <colorspace_fragment>
            }`
    });
    cena.add(new Mesh(g,agua));
    const geo=new IcosahedronGeometry(1,0),seixos=[],m=new Object3D();
    const tintas=["#848373","#6b7367","#a29e87","#777b74","#8e9088"];
    for(let j=0;j<360;j++){
        const z=random()*15-7.5,x=curso(z)+(random()>.5?-1:1)*(.64+random()*.27);
        if(z>1.48&&z<2.35)continue;
        const tam=.022+.058*random()**2,solo=altura(x,z);
        m.position.set(x,Math.max(.1,solo-.052),z);
        m.rotation.set(random()*.7,random()*6,random()*.9);
        m.scale.set(tam*(1+random()),tam*(.55+random()*.43),tam);m.updateMatrix();
        seixos.push([m.matrix.clone(),new Color(tintas[j%tintas.length])]);
    }
    const margem=new InstancedMesh(geo,new MeshStandardMaterial({roughness:.83}),seixos.length);
    seixos.forEach(([mat,cor],i)=>{margem.setMatrixAt(i,mat);margem.setColorAt(i,cor);});
    margem.receiveShadow=true;cena.add(margem);
    return t=>{agua.uniforms.tempo.value=t;};
}
