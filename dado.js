/* dado: un cubo redondeado dibujado con WebGL; el resultado queda siempre en la cara de arriba */
window.DADO=(()=>{
const cv=document.createElement('canvas');cv.className='dcv';cv.setAttribute('aria-hidden','true');let gl=null,pr,uM,uN,w=0,ult=null,nn=5;
const mul=(a,b)=>{const o=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++)o[i*3+j]=a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j];return o};
const eje=(x,y,z,a)=>{const l=Math.hypot(x,y,z)||1,c=Math.cos(a),s=Math.sin(a),t=1-c;x/=l;y/=l;z/=l;return[t*x*x+c,t*x*y-s*z,t*x*z+s*y,t*x*y+s*z,t*y*y+c,t*y*z-s*x,t*x*z-s*y,t*y*z+s*x,t*z*z+c]};
const H=Math.PI/2,ARR={1:eje(1,0,0,-H),2:eje(0,0,1,H),3:eje(1,0,0,0),4:eje(1,0,0,2*H),5:eje(0,0,1,-H),6:eje(1,0,0,H)},CAM=eje(1,0,0,1.08);
const VS='attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}';
const FS=`precision highp float;varying vec2 v;uniform mat3 M;uniform float px;
float caja(vec3 p){vec3 q=abs(p)-.385;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-.115;}
float pt(vec2 p,vec2 c,float r){return 1.-smoothstep(r-.012,r+.012,length(p-c));}
float cara(vec2 p,float n){float r=0.,z=.082,d=.235;
 if(n<1.5)return pt(p,vec2(0.),.115);
 if(n>1.5)r=max(pt(p,vec2(-d,d),z),pt(p,vec2(d,-d),z));
 if(n>3.5)r=max(r,max(pt(p,vec2(d,d),z),pt(p,vec2(-d,-d),z)));
 if(n>5.5)r=max(r,max(pt(p,vec2(-d,0.),z),pt(p,vec2(d,0.),z)));
 if(n>2.5&&n<3.5||n>4.5&&n<5.5)r=max(r,pt(p,vec2(0.),z));return r;}
vec4 rayo(vec2 u){vec3 o=vec3(u,2.)*M,d=vec3(0.,0.,-1.)*M;float t=.9,h=1.,m=1.;
 for(int i=0;i<34;i++){h=caja(o+d*t);m=min(m,h);if(h<.0015||t>3.2)break;t+=h;}
 if(h>.004)return vec4(0.);vec3 p=o+d*t;vec2 e=vec2(.002,0.);
 vec3 n=normalize(vec3(caja(p+e.xyy)-caja(p-e.xyy),caja(p+e.yxy)-caja(p-e.yxy),caja(p+e.yyx)-caja(p-e.yyx))),a=abs(n);
 float k;if(a.z>a.x&&a.z>a.y)k=cara(p.xy,n.z>0.?1.:6.);else if(a.x>a.y)k=cara(p.zy,n.x>0.?2.:5.);else k=cara(p.xz,n.y>0.?3.:4.);
 vec3 N=M*n;vec3 L=normalize(vec3(-.35,.72,.62));float l=dot(N,L);
 float s=pow(max(dot(reflect(-L,N),vec3(0.,0.,1.)),0.),40.);
 vec3 c=mix(vec3(.60,.63,.60),vec3(1.,.985,.94),smoothstep(-.55,.85,l));c=mix(c,vec3(.03,.16,.125)+.05*max(l,0.),k);c+=s*.16*(1.-k*.5);
 return vec4(min(c,1.),1.);}
void main(){vec2 u=v*.92;vec4 c=rayo(u+vec2(-.25,-.25)*px)+rayo(u+vec2(.25,-.25)*px)+rayo(u+vec2(-.25,.25)*px)+rayo(u+vec2(.25,.25)*px);gl_FragColor=c*.25;}`;
function monta(){try{gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true})}catch(e){}if(!gl)return;
 pr=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS)&&!gl.isContextLost())console.error(gl.getShaderInfoLog(x));gl.attachShader(pr,x)}
 gl.linkProgram(pr);gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const a=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);uM=gl.getUniformLocation(pr,'M');uN=gl.getUniformLocation(pr,'px')}
cv.addEventListener('webglcontextlost',e=>e.preventDefault());cv.addEventListener('webglcontextrestored',()=>{monta();ult&&pinta(ult)});
monta();
function pinta(R){ult=R;if(!gl){plano();return}const M=mul(CAM,R);gl.viewport(0,0,w,w);gl.uniformMatrix3fv(uM,false,[M[0],M[3],M[6],M[1],M[4],M[7],M[2],M[5],M[8]]);gl.uniform1f(uN,1.84/w);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,3)}
/* sin WebGL: la cara plana */
function plano(){const c=cv.getContext('2d');if(!c)return;const s=w/1.84,o=(w-s)/2;c.clearRect(0,0,w,w);c.fillStyle='#fffbef';c.fillRect(o,o,s,s);c.fillStyle='#08261e';for(const k of['',[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][nn]){c.beginPath();c.arc(o+s*(.22+k%3*.28),o+s*(.22+Math.floor(k/3)*.28),s*.09,0,7);c.fill()}}
const final=(n,g=.62)=>mul(eje(0,1,0,g),ARR[n]);
return{cv,
 /* mete el lienzo en su hueco; l es la arista en px y k la escala máxima a la que se va a ver */
 en(e,l,n,k=1.5){nn=n;const d=Math.round(l*1.84*k*Math.min(3,devicePixelRatio||1));if(d!==w){w=d;cv.width=cv.height=d}cv.style.width=cv.style.height=l*1.84+'px';cv.style.margin=-l*.42+'px';e.append(cv);pinta(final(n))},
 /* rueda en la dirección (dx,dy) de la pantalla; a = ángulo que le falta (negativo) o lleva */
 rueda(n,dx,dy,a,g=.62){nn=n;pinta(mul(eje(dy,0,-dx,a),final(n,g)))}}})();
