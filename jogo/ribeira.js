import {
    BufferGeometry, Color, Float32BufferAttribute, InstancedMesh, IcosahedronGeometry,
    Mesh, MeshStandardMaterial, Object3D, ShaderMaterial
} from "./vendor/three-0.187.0.js?v=6a29d2ebbbc4";

export function criarRibeira(cena,curso,altura,random){
    const pos=[],uv=[],tri=[], fatias=100,faixa=12;
    for(let j=0;j<=fatias;j++){
        const z=-7.50+15*j/fatias;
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
        uniforms:{tempo:{value:0},ceu:{value:new Color("#a395a1")},profundo:{value:new Color("#365659")},historico:{value:new Color("#847c66")}},
        vertexShader:`
            varying vec2 fluxo; varying vec3 mundo;
            void main(){
                fluxo=uv;mundo=(modelMatrix*vec4(position,1.)).xyz;
                gl_Position=projectionMatrix*viewMatrix*vec4(mundo,1.);
            }`,
        fragmentShader:`
            uniform float tempo; uniform vec3 ceu,profundo,historico;
            varying vec2 fluxo; varying vec3 mundo;
            void main(){
                vec2 p=mundo.xz;
                float d=abs(fluxo.x);
                float r=sin(p.y*18.0+p.x*3.1-tempo*1.7+sin(p.x*13.0+p.y*2.8)*.9);
                float s=sin(p.y*30.0-p.x*5.0-tempo*2.4+cos(p.x*17.0+p.y*5.0));
                float ondula=(r+s*.43)/1.43;
                vec3 olho=normalize(cameraPosition-mundo);
                float reflexo=pow(1.-max(.0,olho.y),4.);
                vec3 col=mix(profundo,historico,smoothstep(.54,1.,d)*.73);
                col=mix(col,ceu,reflexo*(.39+.11*ondula));
                float brilho=pow(max(0.,ondula),9.)*(.35+.65*reflexo);
                float paralela=sin(p.x*28.+sin(p.y*4.7))*0.5+0.5;
                col+=vec3(.10,.087,.067)*brilho*paralela;
                float margem=smoothstep(.90,.98,d)*(.40+.60*smoothstep(-.2,.64,sin(p.y*27.+tempo*1.1)));
                col+=vec3(.018,.017,.013)*margem;
                gl_FragColor=vec4(col,1.);
                #include <colorspace_fragment>
            }`
    });
    cena.add(new Mesh(g,agua));
    const geo=new IcosahedronGeometry(1,0),seixos=[],m=new Object3D();
    const tintas=["#848373","#6b7367","#a29e87","#777b74","#8e9088"];
    for(let j=0;j<205;j++){
        const z=random()*14.4-7.2,x=curso(z)+(random()>.5?-1:1)*(.64+random()*.27);
        if(z>1.45&&z<2.38)continue;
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
