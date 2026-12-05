import {CanvasTexture} from "./vendor/three-0.187.0.js?v=20925268a5a4";

// A máscara acompanha o percurso exportado pelo Blender, em coordenadas do
// terreno. O leito e as soleiras entram na mesma superfície iluminada da relva.
export function desgasteDaAldeia(pontos,casas){
    const tela=document.createElement("canvas");tela.width=1024;tela.height=768;
    const c=tela.getContext("2d");c.fillStyle="black";c.fillRect(0,0,1024,768);
    c.translate(512,384);c.scale(32,32);c.lineCap=c.lineJoin="round";
    c.beginPath();pontos.forEach(({x,z},i)=>{if(i)c.lineTo(x,z);else c.moveTo(x,z);});
    for(const [largura,tom] of [[.99,26],[.87,59],[.76,110],[.66,160],[.57,208]]){
        c.strokeStyle="rgb("+tom+","+tom+","+tom+")";c.lineWidth=largura;c.stroke();
    }
    for(const [x,z,rx,rz] of casas){
        c.save();c.translate(x,z);c.scale(rx+.45,rz+.39);
        const poeira=c.createRadialGradient(0,0,.59,0,0,1.08);
        poeira.addColorStop(0,"#ddd");poeira.addColorStop(.61,"rgba(205,205,205,.72)");poeira.addColorStop(1,"transparent");
        c.fillStyle=poeira;c.fillRect(-1.1,-1.1,2.2,2.2);c.restore();
    }
    const mascara=new CanvasTexture(tela);mascara.flipY=false;return mascara;
}

export function mesclarTerreno(mat,sedimento,desgaste){
    if(!sedimento)return;
    mat.userData.mapasDoTerreno=[sedimento,desgaste];
    mat.onBeforeCompile=shader=>{
        shader.uniforms.sedimento={value:sedimento};
        shader.uniforms.desgaste={value:desgaste};
        shader.vertexShader=shader.vertexShader.replace("#include <common>","#include <common>\nvarying vec2 terrenoXZ;")
            .replace("#include <begin_vertex>","#include <begin_vertex>\nterrenoXZ=position.xz;");
        shader.fragmentShader=shader.fragmentShader.replace("#include <common>",
            "#include <common>\nvarying vec2 terrenoXZ; uniform sampler2D sedimento; uniform sampler2D desgaste;")
            .replace("#include <map_fragment>",`#include <map_fragment>
                vec2 p=terrenoXZ;
                float ondula=sin(p.x*24.1+p.y*12.3)*.021+sin(p.y*31.5-p.x*17.7)*.012;
                float rio=-1.6+.14*p.y+.62*sin(.67*p.y);
                float distancia=abs(p.x-rio)+ondula;
                float margem=1.-smoothstep(.73,1.12,distancia);
                float caminho=texture2D(desgaste,(p+vec2(16.,12.)+vec2(ondula,-ondula))/vec2(32.,24.)).r;
                vec3 pedras=texture2D(sedimento,p/.71).rgb;
                pedras*=mix(.71,1.09,smoothstep(.60,1.12,distancia));
                float mistura=max(margem,caminho);
                diffuseColor.rgb=mix(diffuseColor.rgb,pedras,smoothstep(.02,.95,mistura));
            `);
    };
}
