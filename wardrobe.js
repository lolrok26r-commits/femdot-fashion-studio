/** Parametric, local-only garment meshes for Fashion Studio 2.0. */
import {createFabricMotion} from './cloth.js';
export function createWardrobe(T) {
  const root = new T.Group(); root.name='Garment meshes';
  const parts=Object.create(null), cache=Object.create(null), interactive=[], fabricMotion=createFabricMotion(), textileMaps=Object.create(null);
  const springs={}; for(const p of ['top','bottom','socks','gloves','mask'])springs[p]={x:0,y:0,vx:0,vy:0};
  const fabrics={cotton:{k:91,d:15,a:1,rough:.9}, knit:{k:63,d:13,a:.93,rough:.92},silk:{k:43,d:9.5,a:1.23,rough:.53},denim:{k:145,d:23,a:.49,rough:.94}};
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)); const mix=(a,b,t)=>a+(b-a)*t;
  function color(hex, factor=0){const c=new T.Color(hex||'#c7a7e9');return factor>0?c.lerp(new T.Color('#ffffff'),factor):c.lerp(new T.Color('#251e37'),-factor);}
  function mat(hex, extra={}) {const m=new T.MeshStandardMaterial({color:hex,roughness:.83,metalness:0,side:T.DoubleSide,...extra});m.userData.ownTextile=!!extra.map;return m;}
  // Fine neutral textile detail; multiplied into the selected garment colour.
  // No image fetch or external asset needed. The sheen remains material-specific.
  function textile(kind){
    if(textileMaps[kind])return textileMaps[kind];
    const c=document.createElement('canvas');c.width=128;c.height=256;const x=c.getContext('2d');
    x.fillStyle='#fafafa';x.fillRect(0,0,128,256);
    const stroke=(color,w=1)=>{x.strokeStyle=color;x.lineWidth=w;};
    if(kind==='knit'){
      stroke('rgba(90,90,90,.09)',1.0);
      for(let row=-5;row<256;row+=7)for(let col=0;col<128;col+=6){
        x.beginPath();x.moveTo(col,row);x.lineTo(col+3,row+3.5);x.lineTo(col,row+7);x.stroke();
      }
      for(let i=0;i<128;i+=6){x.fillStyle='rgba(60,60,60,.055)';x.fillRect(i,0,1,256);}
    }else if(kind==='denim'){
      stroke('rgba(45,45,45,.085)',1.1);for(let i=-256;i<128;i+=5){x.beginPath();x.moveTo(i,0);x.lineTo(i+256,256);x.stroke();}
      for(let y=0;y<256;y+=3){x.fillStyle='rgba(70,70,70,.07)';x.fillRect(0,y,128,1);}
    }else if(kind==='silk'){
      for(let i=0;i<128;i+=4){x.fillStyle='rgba(100,100,100,.04)';x.fillRect(i,0,1,256);}
    }else{
      for(let y=0;y<256;y+=4){x.fillStyle='rgba(70,70,70,.05)';x.fillRect(0,y,128,1);}
      for(let i=0;i<128;i+=4){x.fillStyle='rgba(70,70,70,.05)';x.fillRect(i,0,1,256);}
    }
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;textileMaps[kind]=t;return t;
  }
  function mMesh(g,m,parent,part,weight=null){
    const obj=new T.Mesh(g,m); obj.castShadow=true; obj.receiveShadow=true;obj.userData.fabricPart=part;parent.add(obj); interactive.push(obj);
    if(weight!==null){const at=g.getAttribute('position');obj.userData.base=Float32Array.from(at.array);obj.userData.weight=typeof weight==='function'?Float32Array.from({length:at.count},(_,i)=>weight(at.getX(i),at.getY(i),at.getZ(i))):new Float32Array(at.count).fill(weight);obj.userData.dirty=false;if(part!=='socks'){g.computeBoundingSphere();if(g.boundingSphere)g.boundingSphere.radius+=.20;}}
    return obj;
  }
  // Smooth piecewise ring interpolation. p = [height, x radius, z radius, center x, center z].
  function profile(rings,y){for(let i=0;i<rings.length-1;i++){const a=rings[i],b=rings[i+1];if(y>=b[0]&&y<=a[0]){const t=(a[0]-y)/(a[0]-b[0]);return [y,...[1,2,3,4].map(k=>mix(a[k]||0,b[k]||0,t))];}}return y>rings[0][0]?rings[0]:rings[rings.length-1];}
  function ringGeometry(rings,{radial=64,vertical=28,shape=null,caps=false,cutout=null}={}){
    const a=rings[0][0],b=rings[rings.length-1][0],pos=[],uv=[],idx=[];
    // Retain every explicitly defined ring (seams/creases remain exact), plus intermediate samples.
    const ys=[a,b,...rings.map(r=>r[0]),...Array.from({length:vertical-1},(_,i)=>mix(a,b,(i+1)/vertical))].sort((x,y)=>y-x).filter((y,i,z)=>i===0||Math.abs(y-z[i-1])>1e-6);
    ys.forEach((y,j)=>{let [_,rx,rz,x0=0,z0=0]=profile(rings,y),t=(a-y)/(a-b);for(let i=0;i<=radial;i++){const u=i/radial,th=u*Math.PI*2,p=[x0+Math.sin(th)*rx,y,z0+Math.cos(th)*rz];const v=shape?shape(p,th,t,rx,rz,x0,z0):p;pos.push(...v);uv.push(u,1-t);} if(j===0)return;for(let i=0;i<radial;i++){const aa=(j-1)*(radial+1)+i,bb=j*(radial+1)+i;if(cutout&&cutout((y+ys[j-1])*.5,(i+.5)*Math.PI*2/radial))continue;idx.push(aa,bb,aa+1,aa+1,bb,bb+1);}});
    if(caps){for(const j of [0,ys.length-1]){const p=profile(rings,ys[j]), center=pos.length/3;pos.push(p[3]||0,p[0],p[4]||0);uv.push(.5,.5);for(let i=0;i<radial;i++){const v=j*(radial+1)+i;if(j===0)idx.push(center,v+1,v);else idx.push(center,v,v+1);}}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();return g;
  }
  function surface(rings,material,parent,part,weight,opt={}){return mMesh(ringGeometry(rings,opt),material,parent,part,weight);}
  function tubeCurve(points,radius,material,parent,part,weight=null,closed=false){const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)),closed,'catmullrom',.25);return mMesh(new T.TubeGeometry(curve,Math.max(12,points.length*3),radius,6,closed),material,parent,part,weight);}
  function ringTrim(y,rx,rz,cx,cz,material,parent,part,weight,makeShape=null,r=.0016){const points=[];for(let i=0;i<64;i++){const ang=i/64*Math.PI*2;let p=[cx+Math.sin(ang)*rx,y,cz+Math.cos(ang)*rz];if(makeShape)p=makeShape(p,ang);points.push(p);}return tubeCurve(points,r,material,parent,part,weight,true);}
  function sphere(x,y,z,r,sx,sy,sz,material,parent,part,weight=null){const g=new T.SphereGeometry(r,20,12);g.scale(sx,sy,sz);g.translate(x,y,z);return mMesh(g,material,parent,part,weight);}
  function patch(points,matr,parent,part,weight,zDepth=.118){ // smooth flat-ish curved front piece
    const pos=points.map(([x,y,z])=>new T.Vector3(x,y,z??zDepth));const g=new T.BufferGeometry(),vertices=[],idx=[];
    let center=new T.Vector3();pos.forEach(p=>center.add(p));center.divideScalar(pos.length);vertices.push(center.x,center.y,center.z+.004);for(const p of pos)vertices.push(p.x,p.y,p.z);for(let i=0;i<pos.length;i++)idx.push(0,1+i,1+(i+1)%pos.length);g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    const xmin=Math.min(...pos.map(p=>p.x)),xmax=Math.max(...pos.map(p=>p.x)),ymin=Math.min(...pos.map(p=>p.y)),ymax=Math.max(...pos.map(p=>p.y)),uv=[];
    for(let i=0;i<vertices.length;i+=3)uv.push((vertices[i]-xmin)/Math.max(.001,xmax-xmin),(vertices[i+1]-ymin)/Math.max(.001,ymax-ymin));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return mMesh(g,matr,parent,part,weight);
  }
  function bow(x,y,z,scale,matr,parent,part,wr){const q=(a,b,c=0)=>[x+a*scale,y+b*scale,z+c*scale];
    for(const side of [-1,1]){patch([q(0,0),q(side*.021,.015,.002),q(side*.028,.012,.005),q(side*.027,-.012,.003),q(side*.017,-.016),q(0,0)],matr,parent,part,wr);tubeCurve([q(side*.007,-.005,.002),q(side*.014,-.019,.002),q(side*.021,-.034,-.002)],.0021*scale,matr,parent,part,wr);}
    sphere(x,y,z+.004*scale,.0048*scale,1.2,.9,.7,matr,parent,part,wr);
  }
  function armCenter(y,s){if(y>=1.13)return [s*mix(.235,.17,(y-1.13)/.23),0];if(y>=.94)return [s*mix(.27,.235,(y-.94)/.19),.004*(1-(y-.94)/.19)];return [s*mix(.28,.27,clamp((y-.86)/.08,0,1)),.004];}
  function armRad(y){return .029+.018*clamp((y-.94)/.42,0,1);}
  function sleeves(parent,main,accent,type){
    if(type==='tank'||type==='cropTank')return;
    const short=type==='tee'||type==='cropTee';const end=short?1.215:.936;
    for(const sign of [-1,1]){
      const rings=[1.383,1.373,1.362,1.343,1.32,1.25,1.16,1.08,.99,end].filter(y=>y>end+.006);rings.push(end);
      const list=rings.map((y,i)=>{const [x,z]=armCenter(Math.min(y,1.36),sign),r=y>1.362?mix(.015,.046,clamp((1.383-y)/.021,0,1)):armRad(y)+(short?.017:type==='sweater'?.018:.023);return[y,r,r*.93,x,z];});
      const wr=(x,y)=>clamp((1.355-y)/.45,0,1)*.9+.1;
      surface(list,main,parent,'top',wr,{radial:40,vertical:18,caps:true,shape:(p,ang,t,rx,rz,cx,cz)=>{const bulge=(short?0.0005:.0023)*Math.sin(t*5*Math.PI+ang*2)*Math.sin(t*Math.PI);p[0]+=Math.sin(ang)*bulge;p[2]+=Math.cos(ang)*bulge;return p;}});
      const [x,z]=armCenter(end+.003,sign),r=list[list.length-1][1];surface([[end+.024,r+.003,r*.93+.003,x,z],[end+.004,r+.002,r*.93+.002,x,z],[end,r-.002,r*.93-.002,x,z]],accent,parent,'top',wr,{radial:40,vertical:3});
      ringTrim(end+.011,r+.003,r*.93+.003,x,z,accent,parent,'top',wr,null,.0013);
    }
  }
  function buildTop(parent,state){
    const type=state.top||'hoodie',hex=state.topColor||'#c7a7e9',main=mat(color(hex)),dark=mat(color(hex,-.11)),light=mat(color(hex,.16)),stitch=mat(color(hex,-.18));const loose=['hoodie','sweater','cardigan','cropJacket'].includes(type);
    const tank=type==='tank'||type==='cropTank',cropped=type==='cropTank'||type==='cropTee';const hem=type==='cropTank'?1.137:type==='cropTee'?1.105:type==='cropJacket'?1.078:1.004,r=loose?.018:.013;const neck=tank?.071:type==='sweater'?.064:.058;const hemX=cropped?.149:.135,hemZ=cropped?.098:.092;
    const rings=[[1.397,neck,.059],[1.384,.103,.072],[1.372,.15,.088],[1.343,.182+r*.45,.101+r*.4],[1.302,.174+r,.104+r],[1.20,.151+r,.098+r],[1.105,.141+r,.092+r]].filter(row=>row[0]>hem+.026);rings.push([hem+.026,hemX+r+.004,hemZ+r+.001],[hem,hemX+r,hemZ+r]);
    const wr=(x,y)=>clamp((1.36-y)/.37,0,1)*.85+.15;
    // Rib-folds / fabric drape, subtle unequal folds that follow the torso surface.
    surface(rings,main,parent,'top',wr,{radial:64,vertical:24,shape:(p,th,t,rx,rz,cx,cz)=>{const amp=(loose?.0027:.001)*Math.pow(t,1.3);const wave=amp*(Math.sin(th*6+t*.7)+.38*Math.sin(th*9-t*5))+(type==='cropTank'?.00085*Math.cos(th*24):0);p[0]+=Math.sin(th)*wave;p[2]+=Math.cos(th)*wave;return p;}});
    const waistband=type==='cropTank'?light:type==='tee'||type==='tank'||type==='cropTee'?main:dark;
    surface([[hem+.028,hemX+r+.005,hemZ+r+.003],[hem+.005,hemX+r+.002,hemZ+r+.002],[hem,hemX+r,hemZ+r]],waistband,parent,'top',wr,{radial:56,vertical:4});
    ringTrim(hem+.006,hemX+r+.003,hemZ+r+.003,0,0,type==='cropTank'?light:stitch,parent,'top',wr,null,.0011);
    sleeves(parent,main,dark,type);
    const necklineH=type==='sweater'?.028:.012;surface([[1.399+necklineH,.052,.051],[1.397,.063,.060],[1.39,.068,.065]],dark,parent,'top',.12,{radial:56,vertical:5});
    if(tank){
      for(const s of [-1,1]){tubeCurve([[s*.076,1.38,.064],[s*.135,1.346,.086],[s*.165,1.29,.075],[s*.169,1.263,.039]],.0026,light,parent,'top',wr);}
      // Soft athletic center seam; armholes clearly highlighted.
      tubeCurve([[0,1.363,.088],[0,1.26,.119],[0,Math.max(hem+.035,1.15),hemZ+r+.003],[0,hem+.006,hemZ+r+.003]],.0011,stitch,parent,'top',wr);
      if(type==='cropTank'){for(let i=0;i<18;i++){const th=2*Math.PI*i/18,points=[];for(const y of [hem+.026,1.19,1.24,1.29]){const p=profile(rings,y);points.push([Math.sin(th)*(p[1]+.0007),y,Math.cos(th)*(p[2]+.0007)]);}tubeCurve(points,.00065,light,parent,'top',wr);}}
    }else if(type==='hoodie'){
      // The hood is a folded arc lying behind the neck, not a solid ball.
      const rr=[[1.438,.066,.039,0,-.055],[1.415,.091,.055,0,-.071],[1.38,.11,.052,0,-.071],[1.34,.091,.044,0,-.063]];
      surface(rr,dark,parent,'top',.2,{radial:48,vertical:14,shape:(p,th,t)=>{p[1]-=.014*(.5+.5*Math.cos(th));return p;}});
      tubeCurve([[-.067,1.391,.055],[-.046,1.362,.102],[-.026,1.343,.116],[0,1.333,.121],[.026,1.343,.116],[.046,1.362,.102],[.067,1.391,.055]],.003,light,parent,'top',wr);
      for(const s of [-1,1]){tubeCurve([[s*.031,1.352,.119],[s*.032,1.307,.126],[s*.026,1.25,.123],[s*.035,1.215,.119]],.0027,light,parent,'top',wr);sphere(s*.035,1.213,.119,.0032,1,1.6,1,dark,parent,'top',wr);}
      const z=.113+r;patch([[-.082,1.092,z-.01],[-.063,1.153,z],[.063,1.153,z],[.082,1.092,z-.01],[.068,1.064,z-.008],[-.068,1.064,z-.008]],dark,parent,'top',wr);
      for(const s of [-1,1])tubeCurve([[s*.065,1.143,z+.002],[s*.049,1.120,z+.005],[s*.037,1.093,z+.006]],.0018,light,parent,'top',wr);
    }else if(type==='cardigan'||type==='cropJacket'){
      tubeCurve([[0,1.393,.063],[0,1.33,.12+r],[0,1.15,.102+r],[0,hem+.005,.093+r]],.003,dark,parent,'top',wr);
      for(const s of [-1,1])tubeCurve([[s*.063,1.389,.055],[s*.058,1.349,.11],[s*.014,1.305,.12+r]],.0032,light,parent,'top',wr);
      for(let i=0;i<5;i++){const y=1.295-i*(1.295-hem-.025)/4, p=profile(rings,y);sphere(.008,y,p[2]+.005,.005,1,1,.5,type==='cardigan'?light:stitch,parent,'top',wr);}
      if(type==='cropJacket'){for(const s of [-1,1])tubeCurve([[s*.05,1.28,.126],[s*.096,1.268,.12],[s*.11,1.263,.11]],.002,light,parent,'top',wr);}
    }else if(type==='sweater'){
      // Ribbing visually reads as knit even under flat studio lighting.
      for(let i=0;i<24;i++){const th=i*Math.PI*2/24;const points=[];for(const y of [hem+.003,hem+.012,hem+.024])points.push([Math.sin(th)*(.141+r),y,Math.cos(th)*(.095+r)]);tubeCurve(points,.00065,light,parent,'top',wr);}
    }else{
      // Tee chest pocket and stitched crew neck.
      patch([[.053,1.279,.117],[.101,1.279,.102],[.101,1.235,.103],[.076,1.221,.117],[.053,1.235,.122]],dark,parent,'top',wr);
      tubeCurve([[.053,1.279,.117],[.076,1.279,.123],[.101,1.279,.102]],.0013,light,parent,'top',wr);
    }
  }
  function skirt(parent,state){
    const type=state.bottom,base=state.bottomColor||'#51475c',main=mat(color(base)),edge=mat(color(base,-.14)),light=mat(color(base,.15)),wr=(x,y)=>Math.pow(clamp((1.035-y)/.47,0,1),1.18);
    const shapes={
      pleated:{rings:[[1.045,.132,.094],[1.01,.145,.104],[.942,.172,.117],[.855,.191,.128],[.713,.222,.147],[.674,.228,.151]],pleats:16,amp:.014},
      aline:{rings:[[1.045,.132,.094],[1.005,.145,.104],[.935,.17,.12],[.80,.198,.142],[.655,.236,.166]],pleats:7,amp:.003},
      circle:{rings:[[1.045,.132,.094],[1.01,.148,.108],[.935,.178,.126],[.82,.227,.163],[.645,.307,.224]],pleats:10,amp:.016},
      pencil:{rings:[[1.045,.132,.094],[1.005,.145,.103],[.935,.174,.123],[.78,.167,.112],[.61,.155,.105]],pleats:5,amp:.002},
      tiered:{rings:[[1.045,.132,.094],[1.005,.146,.108],[.94,.174,.122],[.862,.186,.135],[.854,.206,.148],[.748,.223,.164],[.741,.248,.184],[.626,.273,.207]],pleats:13,amp:.010}
    };
    const {rings,pleats,amp}=shapes[type]||shapes.pleated, top=rings[0][0],hem=rings[rings.length-1][0];
    const wave=(p,angle,t)=>{const tor=Math.pow(t,1.13),w=amp*tor*(type==='pleated'?(Math.abs(Math.sin(angle*pleats*.5))*2-1):Math.cos(angle*pleats));p[0]+=Math.sin(angle)*w;p[2]+=Math.cos(angle)*w;p[1]+=(type==='circle'||type==='tiered')?.0031*Math.pow(t,3)*Math.cos(angle*pleats):0;return p;};
    surface(rings,main,parent,'bottom',wr,{radial:128,vertical:38,shape:wave,caps:false});
    surface([[1.049,.134,.096],[1.021,.140,.101],[1.014,.144,.105]],edge,parent,'bottom',wr,{radial:72,vertical:5});
    ringTrim(1.023,.141,.102,0,0,light,parent,'bottom',wr,null,.0012);
    if(['pleated','tiered','circle'].includes(type))bow(0,1.027,.105,.83,light,parent,'bottom',wr);
    const h=rings[rings.length-1];ringTrim(hem+.003,h[1],h[2],0,0,edge,parent,'bottom',wr,(p,th)=>wave(p,th,1),.0022);
    if(type==='tiered'){for(const y of [.855,.743]){const r=profile(rings,y);ringTrim(y,r[1]+.003,r[2]+.003,0,0,edge,parent,'bottom',wr,(p,th)=>wave(p,th,(top-y)/(top-hem)),.0027);}}
    if(type==='pleated'){
      // Contrasting front and back stitching runs along each fold crest.
      for(let i=0;i<pleats;i++){const th=(i+.5)*2*Math.PI/pleats;const coords=[];for(let j=0;j<10;j++){const y=mix(.984,hem+.009,j/9),r=profile(rings,y);const t=(top-y)/(top-hem),p=wave([Math.sin(th)*(r[1]+.0016),y,Math.cos(th)*(r[2]+.0016)],th,t);coords.push(p);}tubeCurve(coords,.0008,light,parent,'bottom',wr);}
    }
    if(type==='pencil'){tubeCurve([[0,.985,.109],[0,.94,.124],[0,.77,.115],[0,.61,.109]],.0015,light,parent,'bottom',wr);}
    if(type==='aline'){for(const s of [-1,1])tubeCurve([[s*.134,.99,.046],[s*.167,.90,.077],[s*.226,.66,.078]],.0018,edge,parent,'bottom',wr);}
  }
  function shorts(parent,state){
    const type=state.bottom,base=state.bottomColor||'#51475c',main=mat(color(base)),dark=mat(color(base,-.14)),light=mat(color(base,.18));const dolphin=type==='dolphin';const yEnd=type==='bermuda'?.575:type==='sportShorts'?.742:type==='denimShorts'?.705:dolphin?.724:.725;
    const wr=(x,y)=>clamp((1.02-y)/(.98-yEnd),0,1)*.85+.1;
    surface([[1.043,.132,.096],[1.019,.144,.105],[.976,.157,.114],[.932,.175,.122],[.906,.174,.122],[.88,.169,.117],[.842,.163,.112],[.825,.159,.109],[.812,.139,.099],[.805,.127,.088],[.792,.104,.073],[.782,.075,.055],[.774,.043,.036],[.769,.018,.015]],main,parent,'bottom',wr,{radial:64,vertical:30,caps:true});
    surface([[1.049,.134,.097],[1.02,.143,.108]],dark,parent,'bottom',wr,{radial:64,vertical:6});
    if(dolphin){ringTrim(1.024,.1435,.1085,0,0,light,parent,'bottom',wr,null,.0022);}
    for(const s of [-1,1]){
      const legCx=s*.081,rad=type==='sportShorts'||dolphin?.093:type==='bermuda'?.082:.087;
      const rr=[[.939,.091,.106,legCx,0],[.87,.09,.105,legCx,0],[.815,rad,.09,legCx,0],[yEnd+.027,rad-.001,rad*.92,legCx,0],[yEnd,rad,rad*.93,legCx,0]];
      const scallop=th=>dolphin?.045*Math.pow(Math.max(0,s*Math.sin(th)),1.4):0;
      surface(rr,main,parent,'bottom',wr,{radial:56,vertical:18,caps:!dolphin,shape:(p,th,t)=>{const wave=.0017*Math.sin(th*4+t*5)*Math.sin(t*Math.PI);p[0]+=Math.sin(th)*wave;p[2]+=Math.cos(th)*wave;p[1]+=scallop(th)*Math.pow(t,2.5);return p;}});
      const h=rr[rr.length-1];surface([[yEnd+.017,h[1]+.002,h[2]+.002,legCx,0],[yEnd+.002,h[1]+.002,h[2]+.002,legCx,0]],type==='sportShorts'||dolphin?light:dark,parent,'bottom',wr,{radial:48,vertical:3,shape:(p,th,t)=>{p[1]+=scallop(th)*(0.84+0.16*t);return p;}});
      if(dolphin)ringTrim(yEnd+.003,h[1]+.003,h[2]+.003,legCx,0,light,parent,'bottom',wr,(p,th)=>{p[1]+=scallop(th);return p;},.0020);
      tubeCurve([[s*.156,.984,.041],[s*.166,.936,.063],[s*.173,.86,.043],[s*(.081+rad),yEnd+.01+(dolphin?.045:0),0]],type==='denimShorts'?.0017:.0012,light,parent,'bottom',wr);
      if(type==='sportShorts'||dolphin)tubeCurve([[s*.161,.96,.057],[s*.172,.89,.045],[s*(.081+rad),yEnd+(dolphin?.045:0),0]],dolphin?.0033:.003,light,parent,'bottom',wr);
      if(type==='denimShorts'||type==='shorts'||type==='bermuda'){tubeCurve([[s*.04,1.008,.1],[s*.05,.975,.117],[s*.109,.947,.106],[s*.148,.952,.073]],.0017,dark,parent,'bottom',wr);}
    }
    if(type==='sportShorts'||dolphin){for(const s of [-1,1]){bow(s*.133,.954,.080,.62,light,parent,'bottom',wr);}for(const s of [-1,1])tubeCurve([[s*.012,1.023,.11],[s*.023,.977,.117],[s*.04,.962,.12]],.0022,light,parent,'bottom',wr);}
    else{tubeCurve([[0,1.019,.11],[0,.977,.12],[.006,.934,.124]],.0018,dark,parent,'bottom',wr);sphere(0,1.031,.112,.005,1,1,.6,light,parent,'bottom',wr);if(type==='shorts')bow(0,1.023,.113,.77,light,parent,'bottom',wr);for(const ang of [-1.12,-.55,.55,1.12,2.55,-2.55]){const x=.144*Math.sin(ang),z=.107*Math.cos(ang);tubeCurve([[x,1.01,z],[x,1.027,z],[x,1.047,z]],.0028,light,parent,'bottom',wr);}}
  }
  // UV-wrapped textile design on a cylindrical mesh; generated locally.
  function sockTexture(base,accent,pattern) {
    const canvas=document.createElement('canvas');canvas.width=256;canvas.height=512;const ctx=canvas.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,256,512);ctx.fillStyle=accent;
    if(pattern==='top'){ctx.fillRect(0,29,256,24);ctx.fillRect(0,69,256,24);}else if(pattern==='stripes'){for(let y=0;y<512;y+=76)ctx.fillRect(0,y+3,256,34);}else if(pattern==='stars'){
      for(let row=0;row<7;row++)for(let col=0;col<5;col++){const cx=(col*56+(row%2?28:0)+8)%256,cy=38+row*70;for(const dx of [-256,0,256]){ctx.beginPath();for(let k=0;k<10;k++){const ang=-Math.PI/2+k*Math.PI/5,rr=(k%2?4.3:12);const x=cx+dx+Math.cos(ang)*rr,y=cy+Math.sin(ang)*rr; k?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.fill();}}
    }
    // Tiny vertical knit ribs; keep contrast subtle and at fine textile scale.
    for(let x=0;x<256;x+=4){ctx.fillStyle='rgba(255,255,255,.055)';ctx.fillRect(x,0,1,512);ctx.fillStyle='rgba(18,10,34,.038)';ctx.fillRect(x+2,0,1,512);}
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.RepeatWrapping;return tex;
  }
  const LEG=[ [.92,.075,.073],[.80,.071,.068],[.66,.059,.059],[.52,.052,.047],[.42,.055,.051],[.37,.058,.055],[.27,.048,.045],[.14,.038,.038],[.10,.039,.041] ];
  // Fixed-topology stockings: sliders mutate an existing vertex buffer and keep the UV texture,
  // GPU object and materials alive. This avoids reallocation/flash on every input frame.
  let sockDims='';
  function fixedRing(radial,vertical){const g=new T.BufferGeometry(),pos=new Float32Array((radial+1)*(vertical+1)*3),uv=new Float32Array((radial+1)*(vertical+1)*2),idx=[];for(let j=0;j<=vertical;j++){for(let i=0;i<=radial;i++){const n=j*(radial+1)+i;uv[n*2]=i/radial;uv[n*2+1]=1-j/vertical;if(i<radial&&j<vertical){const b=n+radial+1;idx.push(n,b,n+1,n+1,b,b+1);}}}g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(idx);g.boundingSphere=new T.Sphere(new T.Vector3(0,.5,0),.57);g.userData.radial=radial;g.userData.vertical=vertical;const angles=Array.from({length:radial+1},(_,i)=>2*Math.PI*i/radial);g.userData.sin=angles.map(Math.sin);g.userData.cos=angles.map(Math.cos);return g;}
  function buildSocks(parent,state){
    const hex=state.sockBase||'#b889dc',accent=state.sockAccent||'#f1e7ff',pat=state.sockPattern||'top';
    const matTex=mat(0xffffff,{map:sockTexture(hex,accent,pat),roughness:.94});const cuff=mat(color(hex,-.07)),cuffEdge=mat(color(hex,.1));
    const sections=[['body',35,matTex],['cuff',4,cuff],['edge',2,cuffEdge]];
    if(['cuff','ribbed','solid'].includes(state.sockLayer)){const layer=state.layerColor||'#f1e7ff',lm=mat(color(layer)),le=mat(color(layer,-.09));sections.push(['layer',22,lm],['layerTrim',4,le],['layerHem',4,le]);}
    for(const side of [-1,1])for(const [section,vertical,material] of sections){const mesh=mMesh(fixedRing(48,vertical),material,parent,'socks',0);mesh.userData.side=side;mesh.userData.section=section;}
    sockDims='';resizeSocks(parent,state);
  }
  function resizeSocks(parent,state){const key=[state.sockLength,state.sockFit,state.height,state.sockLayer].join('|');if(sockDims===key)return;sockDims=key;
    let length=Number(state.sockLength);if(!Number.isFinite(length))length=62;const fit=clamp(Number(state.sockFit)||100,60,120),tension=clamp((100-fit)/40,0,1),loose=clamp((fit-100)/20,0,1);
    const end=clamp(.118+length*1.72/(Number(state.height)||172),.25,.902),edgeR=.005-.0025*tension+.003*loose;
    const bot=.112,layerBot=.137,layerRatio=state.sockLayer==='cuff'?.28:state.sockLayer==='ribbed'?.52:.66,layerTop=layerBot+(end-layerBot)*layerRatio;
    for(const mesh of parent.children){const g=mesh.geometry,{radial,vertical,sin,cos}=g.userData,array=g.attributes.position.array,weights=mesh.userData.weight,base=mesh.userData.base,cx=mesh.userData.side*.075,section=mesh.userData.section;
      for(let j=0;j<=vertical;j++){const t=j/vertical,outer=section.startsWith('layer'),y=section==='body'?mix(end,bot,t):section==='cuff'?mix(end+.002,end-.022,t):section==='edge'?mix(end-.002,end-.006,t):section==='layer'?mix(layerTop,layerBot,t):section==='layerTrim'?mix(layerTop+.002,layerTop-.012,t):mix(layerBot+.012,layerBot-.003,t);const p=profile(LEG,y),dist=end-y,snug=(1-clamp(dist/.023,0,1))*tension,slack=(1-clamp(dist/.14,0,1))*loose;
        const r=outer?(section==='layer'?.016+.0025*Math.sin(t*5*Math.PI):.019+.003*Math.sin(t*Math.PI)):section==='body'?(.006+.004*slack-.004*snug):section==='cuff'?(edgeR+.003*Math.sin(t*Math.PI)):edgeR+.004;const rx=p[1]+r,rz=p[2]+r;
        for(let i=0;i<=radial;i++){const n=j*(radial+1)+i,wrinkle=section==='layer'&&state.sockLayer==='ribbed'?.0029*Math.cos(2*Math.PI*i/3):section==='layer'&&state.sockLayer==='cuff'?.002*Math.cos(t*8*Math.PI):section==='body'?.0009*loose*Math.sin(t*21*Math.PI+4*Math.PI*i/radial)*Math.exp(-Math.pow(t-.35,2)/.13):0;array[n*3]=cx+sin[i]*(rx+wrinkle);array[n*3+1]=y;array[n*3+2]=cos[i]*(rz+wrinkle);weights[n]=clamp((y-bot)/(end-bot),0,1)*.7;}}
      base.set(array);g.attributes.position.needsUpdate=true;g.computeVertexNormals();mesh.userData.dirty=false;
    }
  }
  function gloveTexture(base){const c=document.createElement('canvas');c.width=128;c.height=128;const x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,128,128);x.strokeStyle='rgba(255,255,255,.53)';x.lineWidth=2;for(let i=-128;i<256;i+=20){x.beginPath();x.moveTo(i,0);x.lineTo(i+128,128);x.stroke();x.beginPath();x.moveTo(i,0);x.lineTo(i-128,128);x.stroke();}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
  function buildGloves(parent,state){const type=state.glove||'none';if(type==='none')return;const hex=state.gloveColor||'#51475c',main=mat(type==='fishnet'?0xffffff:color(hex),type==='fishnet'?{map:gloveTexture(hex)}:{}),edge=mat(color(hex,-.06)),light=mat(color(hex,.18));const top=type==='long'?1.08:type==='fishnet'?1.025:.992;const bottom=.883;
    for(const s of [-1,1]){
      const rr=[top,top-.014,.97,.94,.916,bottom].filter(y=>y<=top).map(y=>{const [x,z]=armCenter(y,s),rad=y<.94?.035:armRad(y);return[y,rad+.006,rad*(y<.94?.74:1)+.006,x,z];});
      const wr=(x,y)=>.12+clamp((y-bottom)/(top-bottom),0,1)*.22;
      // Fingerless mitts need a thumb opening: keep the palm covered while
      // the separate sculpted thumb passes through the inward-side notch.
      const notchAngle=s>0?Math.PI*1.5:Math.PI*.5;
      const notchWidth=y=>.83*Math.sqrt(clamp((.916-y)/(.916-bottom),0,1));
      const cutout=(y,a)=>Math.abs(Math.atan2(Math.sin(a-notchAngle),Math.cos(a-notchAngle)))<notchWidth(y);
      surface(rr,main,parent,'gloves',wr,{radial:64,vertical:22,cutout});
      const topEdge=profile(rr,top-.004);ringTrim(top-.004,topEdge[1]+.001,topEdge[2]+.001,topEdge[3],topEdge[4],edge,parent,'gloves',wr,null,.0023);
      const lower=bottom+.003,p=profile(rr,lower),width=notchWidth(lower)+.08,pts=[];
      for(let i=0;i<=56;i++){const a=notchAngle+width+(Math.PI*2-2*width)*i/56;pts.push([p[3]+Math.sin(a)*(p[1]+.001),lower,p[4]+Math.cos(a)*(p[2]+.001)]);}
      tubeCurve(pts,.0020,edge,parent,'gloves',wr);
      // A narrow textile edge follows both sides of the thumb opening.
      for(const d of [-1,1]){const points=[];for(let i=0;i<=10;i++){const y=mix(.915,lower,i/10),q=profile(rr,y),a=notchAngle+d*notchWidth(y);points.push([q[3]+Math.sin(a)*(q[1]+.0005),y,q[4]+Math.cos(a)*(q[2]+.0005)]);}tubeCurve(points,.0013,edge,parent,'gloves',wr);}
      const [x,z]=armCenter(.90,s);tubeCurve([[x-.012,.925,z+.032],[x,.91,z+.034],[x+.012,.90,z+.031]],.0012,light,parent,'gloves',wr);
    }
  }
  function buildMask(parent,state){const type=state.mask||'none';if(type==='none')return;const hex=state.maskColor||'#a28bc0',main=mat(color(hex)),edge=mat(color(hex,-.14)),light=mat(color(hex,.2));const top=type==='sport'?1.535:1.542,bottom=type==='medical'?1.462:1.444;
    function p(u,v){const x=u*.103*(.9+.1*Math.sin(v*Math.PI)),edge=Math.abs(u),yy=mix(top-.012*edge,bottom+.04*edge,v),zz=.113*Math.sqrt(1-.76*u*u)+.002+(type==='medical'?.0025*Math.cos(v*Math.PI*8):.005*Math.sin(v*Math.PI));return [x,yy,zz]}
    const pos=[],uv=[],idx=[];const w=28,h=15;for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){pos.push(...p(i/w*2-1,j/h));uv.push(i/w,1-j/h);if(i&&j){const n=j*(w+1)+i;idx.push(n-w-2,n-1,n-w-1,n-w-1,n-1,n);}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();mMesh(g,main,parent,'mask',.08);
    for(const v of [0,1]){const points=[];for(let i=0;i<=24;i++)points.push(p(i/24*2-1,v));tubeCurve(points,.0018,edge,parent,'mask',.08);}
    if(type==='medical'){for(const v of [.32,.6]){const points=[];for(let i=0;i<=20;i++){const q=p(i/20*2-1,v);q[2]+=.0008;points.push(q);}tubeCurve(points,.0012,light,parent,'mask',.08);}}else {const points=[];for(const v of [0,.2,.4,.6,.8,1]){const q=p(0,v);q[2]+=.001;points.push(q);}tubeCurve(points,.0011,edge,parent,'mask',.08);}
    for(const s of [-1,1]){tubeCurve([p(s,0),[s*.113,1.525,.032],[s*.123,1.497,.005],[s*.11,1.472,.024],p(s,1)],.0019,edge,parent,'mask',.04);}
  }
  function discard(part){fabricMotion.clear(part);const old=parts[part];if(!old)return;const materials=new Set(),textures=new Set();old.traverse(o=>{if(o.isMesh){o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats){materials.add(m);if(m.map&&!Object.values(textileMaps).includes(m.map))textures.add(m.map);}const i=interactive.indexOf(o);if(i>=0)interactive.splice(i,1);}});textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose());root.remove(old);delete parts[part];}
  const builders={top:buildTop,bottom:(g,s)=>['pleated','aline','circle','pencil','tiered'].includes(s.bottom)?skirt(g,s):shorts(g,s),socks:buildSocks,gloves:buildGloves,mask:buildMask};
  const keys={top:['top','topColor'],bottom:['bottom','bottomColor'],socks:['sockBase','sockAccent','sockPattern','sockLayer','layerColor'],gloves:['glove','gloveColor'],mask:['mask','maskColor']};
  let activeFabric='cotton';
  function buildIfNeeded(part,state){const k=keys[part].map(x=>state[x]).join('|');if(cache[part]===k)return;discard(part);const obj=new T.Group();obj.name=part;parts[part]=obj;root.add(obj);builders[part](obj,state);cache[part]=k;}
  function update(state,dt=1/60,time=0){
    for(const part of Object.keys(builders))buildIfNeeded(part,state);
    resizeSocks(parts.socks,state);
    fabricMotion.setState(state);
    activeFabric=fabrics[state.fabric]?state.fabric:'cotton';const f=fabrics[activeFabric],seconds=clamp(Number(dt)||0,.001,.05);
    fabricMotion.step(seconds);
    for(const part of Object.keys(springs)){
      const s=springs[part];if(!parts[part])continue;
      // A tiny hover ripple uses the legacy spring. The grabbed cloth has its
      // own local field, with independent, material-weighted motion.
      if(fabricMotion.isHeld(part)){s.x=s.y=s.vx=s.vy=0;}
      const n=Math.max(1,Math.ceil(seconds/.012));const delta=seconds/n;for(let i=0;i<n;i++){s.vx+=(-f.k*s.x-f.d*s.vx)*delta;s.vy+=(-f.k*s.y-f.d*s.vy)*delta;s.x+=s.vx*delta;s.y+=s.vy*delta;}
      const hoverMoving=Math.abs(s.x)+Math.abs(s.y)+Math.abs(s.vx)+Math.abs(s.vy)>.0006;
      const fieldMoving=fabricMotion.has(part),moving=hoverMoving||fieldMoving;
      parts[part].traverse(o=>{if(!o.isMesh)return;if(o.material.userData.fabricKind!==activeFabric){
          o.material.roughness=f.rough;
          if((part==='top'||part==='bottom')&&!o.material.userData.ownTextile){o.material.map=textile(activeFabric);o.material.needsUpdate=true;}
          o.material.userData.fabricKind=activeFabric;
        }
        const base=o.userData.base,weights=o.userData.weight;if(!base||!weights)return;
        if(!moving&&!o.userData.dirty)return;const attr=o.geometry.getAttribute('position'),dst=attr.array;
        dst.set(base);
        if(hoverMoving){
          for(let i=0;i<attr.count;i++){
            const k=i*3,x=base[k],y=base[k+1],z=base[k+2],w=weights[i];
            let cx=0,cz=0,stretch=0;
            if(part==='socks'){cx=o.userData.side*.075;stretch=Math.abs(s.x+Math.sin(y*13)*s.y)*.007*w*f.a;}
            else if(part==='mask'){dst[k+2]+=Math.min(.0018,Math.abs(s.x+s.y)*.002)*w;continue;}
            else {
              if((part==='top'||part==='gloves')&&Math.abs(x)>.20){[cx,cz]=armCenter(y,x<0?-1:1);}
              if(part==='bottom'&&!['pleated','aline','circle','pencil','tiered'].includes(state.bottom)&&y<.835){cx=(x<0?-1:1)*.081;}
              stretch=Math.min(.0035,(Math.abs(s.x)+Math.abs(s.y))*.008)*w*f.a;
            }
            const r=Math.hypot(x-cx,z-cz)||1;dst[k]+=(x-cx)/r*stretch;dst[k+2]+=(z-cz)/r*stretch;
          }
        }
        if(fieldMoving)fabricMotion.sample(part,o,base,attr);
        attr.needsUpdate=true;o.geometry.computeVertexNormals();o.userData.dirty=moving;
      });
    }
  }
  function beginGrab(part,point){if(!parts[part]?.children.length||part==='socks')return false;return fabricMotion.begin(part,point);}
  function updateGrab(point){fabricMotion.updateTarget(point);}
  function releaseGrab(){fabricMotion.release();}
  function cancelGrab(){fabricMotion.release(false);}
  function interact(hit,dx=0,dy=0,kind='move'){const p=typeof hit==='string'?hit:hit?.userData?.fabricPart;const s=springs[p];if(!s)return;if(kind==='release'){s.vx*=.7;s.vy*=.7;return;}
    const factor=kind==='drag'?1.8:.76;s.vx=clamp(s.vx+clamp(dx,-1,1)*factor*13,-10,10);s.vy=clamp(s.vy+clamp(dy,-1,1)*factor*13,-10,10);s.x=clamp(s.x+dx*factor*.07,-.65,.65);s.y=clamp(s.y+dy*factor*.07,-.65,.65);
  }
  return {group:root,update,interact,beginGrab,updateGrab,releaseGrab,cancelGrab,getInteractiveMeshes:()=>interactive,dispose:()=>{Object.keys(parts).forEach(discard);Object.values(textileMaps).forEach(t=>t.dispose());}};
}
