/**
 * Local fabric deformation for the fitted, opaque fashion model.
 *
 * A picked surface point drives a damped displacement field, not rigid-body motion.
 * Each field acts on a bounded neighbourhood of the rest mesh; shoulder/waist
 * anchors stay pinned. The horizontal map is a twist about the garment centreline,
 * with a positive radial allowance for folds, rather than dragging cloth through
 * the body. Trims and stitch tubes sample the very same field as the fabric.
 * This is an interactive fitting approximation, not a full contact/cloth FEM.
 */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const lerp=(a,b,t)=>a+(b-a)*t;
const skirtNames=new Set(['pleated','aline','circle','pencil','tiered']);
const material={
  cotton:{k:375,d:31,returnK:110,returnD:15,move:1,fold:.94,pitch:.037},
  knit:{k:310,d:29,returnK:73,returnD:13,move:1.08,fold:.65,pitch:.051},
  silk:{k:285,d:25,returnK:50,returnD:8.6,move:1.18,fold:1.34,pitch:.028},
  denim:{k:455,d:40,returnK:155,returnD:23,move:.58,fold:.48,pitch:.059},
};
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z);
function armCenter(y,sign) {
  if(y>=1.13)return [sign*lerp(.235,.17,clamp((y-1.13)/.23,0,1)),0];
  if(y>=.94)return [sign*lerp(.27,.235,(y-.94)/.19),.004*(1-(y-.94)/.19)];
  return [sign*lerp(.28,.27,clamp((y-.86)/.08,0,1)),.004];
}
function region(part,p,state) {
  if(part==='bottom') {
    if(skirtNames.has(state.bottom))return 'skirt';
    return p.y<.85&&Math.abs(p.x)>.035?'leg':'shorts';
  }
  if(part==='top') {
    const hasSleeve=!['tank','cropTank'].includes(state.top);
    // Sleeves outside the torso shell; grip transition at the shoulder is smooth.
    return hasSleeve&&Math.abs(p.x)>.192&&p.y<1.352?'sleeve':'torso';
  }
  return part;
}
function limits(kind,state) {
  switch(kind) {
    case 'skirt': return state.bottom==='pencil'?{slide:.06,lift:.052,pull:.036,r:.145}:{slide:.115,lift:.100,pull:.082,r:.185};
    case 'torso': return {slide:.055,lift:.063,pull:.048,r:.132};
    case 'sleeve': return {slide:.027,lift:.042,pull:.027,r:.101};
    case 'leg': case 'shorts':return {slide:.038,lift:.033,pull:.034,r:.105};
    case 'gloves':return {slide:.009,lift:.014,pull:.013,r:.060};
    case 'mask':return {slide:.003,lift:.003,pull:.009,r:.065};
    default: return {slide:0,lift:0,pull:0,r:.05};
  }
}
function centerFor(kind,y,sign) {
  if(kind==='sleeve'||kind==='gloves')return armCenter(y,sign);
  if(kind==='leg')return [sign*.081,0];
  return [0,0];
}
function anchor(kind,x,y,z,sign,state) {
  switch(kind) {
    case 'skirt': return 1-smooth(.945,1.018,y);
    case 'shorts': return 1-smooth(.940,1.020,y);
    case 'leg': {
      const other=smooth(-.002,.048,x*sign);
      return (1-smooth(.829,.920,y))*other;
    }
    case 'torso': {
      const sleeve=(!['tank','cropTank'].includes(state.top))?smooth(.18,.237,Math.abs(x)):0;
      return (1-smooth(1.25,1.365,y))*(1-sleeve);
    }
    case 'sleeve': {
      const side=smooth(.150,.216,x*sign);
      return (1-smooth(1.225,1.353,y))*side;
    }
    case 'gloves': return smooth(.905,.944,y)*smooth(.18,.235,x*sign);
    case 'mask': return (1-smooth(.055,.095,Math.abs(x)))*smooth(1.453,1.482,y)*(1-smooth(1.513,1.535,y))*smooth(.035,.100,z);
    default:return 0;
  }
}
function clearance(kind,lift) {
  if(kind==='torso')return Math.max(0,lift)*.30;
  if(kind==='sleeve'||kind==='gloves')return Math.abs(lift)*.10;
  if(kind==='leg'||kind==='shorts')return Math.abs(lift)*.14;
  return Math.max(0,lift)*.035;
}
const axes=['slide','lift','pull'];
export function createFabricMotion() {
  let nextId=0,active=null,state={},kind='cotton';
  const fields=new Map();
  const list=part=>fields.get(part)||[];
  function remove(f){const arr=list(f.part),i=arr.indexOf(f);if(i!==-1)arr.splice(i,1);if(!arr.length)fields.delete(f.part);if(active===f)active=null;}
  function setState(s) {state=s;kind=material[s.fabric]?s.fabric:'cotton';}
  function begin(part,point) {
    if(!finite(point)||!['top','bottom','gloves','mask'].includes(part))return false;
    if(active){active.held=false;active=null;}
    const p={x:point.x,y:point.y,z:point.z},reg=region(part,p,state),sign=p.x<0?-1:1,lim=limits(reg,state);
    const [cx,cz]=centerFor(reg,p.y,sign),len=Math.hypot(p.x-cx,p.z-cz);
    const nx=len>1e-5?(p.x-cx)/len:0,nz=len>1e-5?(p.z-cz)/len:1;
    const a=list(part);
    // Keep released motion briefly so re-grabs do not reset the previous surface.
    // At most two residual fields per part, weakest discarded first.
    while(a.length>=3){let m=0;for(let i=1;i<a.length;i++)if(magnitude(a[i])<magnitude(a[m]))m=i;a.splice(m,1);}
    const f={id:++nextId,part,p,reg,sign,lim,nx,nz,rad:Math.max(.035,len),v:{slide:0,lift:0,pull:0},vel:{slide:0,lift:0,pull:0},goal:{slide:0,lift:0,pull:0},held:true,cache:new WeakMap(),phase:(nextId*2.399963)%Math.PI};
    a.push(f);fields.set(part,a);active=f;return true;
  }
  function updateTarget(point){
    if(!active||!finite(point))return;
    const f=active,{p,nx,nz,lim}=f,dx=point.x-p.x,dy=point.y-p.y,dz=point.z-p.z;
    const tangent=dx*nz-dz*nx,normal=dx*nx+dz*nz;
    // A pointer crossing the body gathers rather than penetrates. A modest
    // amount of inward motion is represented by an outward wrinkle.
    f.goal.slide=clamp(tangent,-lim.slide,lim.slide);
    f.goal.lift=clamp(dy,-lim.lift*.35,lim.lift);
    f.goal.pull=clamp(Math.max(0,normal)+.12*Math.max(0,-normal),0,lim.pull);
    // Bound combined diagonal strain instead of allowing each directional
    // limit to stack independently. Ordinary pulls keep their full travel.
    const combined=Math.hypot(f.goal.slide,f.goal.lift,f.goal.pull),budget=f.reg==='skirt'?.122:f.reg==='torso'?.074:f.reg==='sleeve'?.047:f.reg==='leg'||f.reg==='shorts'?.046:f.reg==='gloves'?.018:.01;
    if(combined>budget){const scale=budget/combined;for(const a of axes)f.goal[a]*=scale;}
  }
  function release(flick=true){
    if(active){
      // A very short pointer gesture may end between animation frames.
      // Give its unsampled target a small velocity, not a position jump.
      if(flick){const f=active,m=material[kind];for(const a of axes){
        const lag=f.goal[a]*m.move-f.v[a];
        if(Math.abs(lag)>.006)f.vel[a]=clamp(f.vel[a]+lag*5.2,-.62,.62);
      }}
      active.held=false;active=null;
    }
  }
  function clear(part){
    if(part){if(active?.part===part)active=null;fields.delete(part);}
    else{active=null;fields.clear();}
  }
  function magnitude(f){return axes.reduce((n,k)=>n+Math.abs(f.v[k])+Math.abs(f.vel[k])*.03,0);}
  function step(dt){
    const fmat=material[kind],n=Math.max(1,Math.ceil(dt/.008)),h=dt/n;
    for(const arr of [...fields.values()])for(const f of [...arr]){
      const k=f.held?fmat.k:fmat.returnK,d=f.held?fmat.d:fmat.returnD;
      for(let j=0;j<n;j++)for(const a of axes){
        const max=a==='slide'?f.lim.slide:a==='lift'?f.lim.lift:f.lim.pull;
        const desired=f.held?f.goal[a]*fmat.move:0;
        f.vel[a]+= (k*(desired-f.v[a])-d*f.vel[a])*h;
        f.v[a]+= f.vel[a]*h;
        const lo=a==='pull'?0:a==='lift'?-max*.45:-max*1.2,hi=max*1.2;
        if(f.v[a]<lo||f.v[a]>hi){f.v[a]=clamp(f.v[a],lo,hi);f.vel[a]*=.22;}
      }
      if(!f.held&&magnitude(f)<.00015)remove(f);
    }
  }
  function coefficients(f,mesh,base){
    let c=f.cache.get(mesh);if(c&&c.base===base)return c.data;
    const p=f.p,reg=f.reg,sign=f.sign,lim=f.lim;
    const data=new Float32Array(base.length/3*7);
    for(let k=0,j=0;k<base.length;k+=3,j+=7){
      const x=base[k],y=base[k+1],z=base[k+2],dx=x-p.x,dy=y-p.y,dz=z-p.z;
      // Compact support, vertically elliptical (cloth is more connected along
      // warp than across weft). Precisely zero outside the neighbourhood.
      const dist=Math.hypot(dx,dz,dy*.87)/lim.r;
      if(dist>=1.28)continue;
      const w=anchor(reg,x,y,z,sign,state)*(1-smooth(.05,1.28,dist));
      if(w<.00001)continue;
      const [cx,cz]=centerFor(reg,y,sign),rx=x-cx,rz=z-cz,r=Math.hypot(rx,rz);
      if(r<.001&&reg!=='mask')continue;
      const tx=dx*f.nz-dz*f.nx;
      data[j]=w;data[j+1]=cx;data[j+2]=cz;data[j+3]=r;
      data[j+4]=tx;data[j+5]=dy;data[j+6]=dist;
    }
    f.cache.set(mesh,{base,data});return data;
  }
  function sample(part,mesh,base,attr){
    const arr=list(part);if(!arr.length)return false;
    const m=material[kind];
    const dst=attr.array; // Caller already restored base or applied tiny hover ripple.
    for(const f of arr){
      if(magnitude(f)<.00008)continue;
      const c=coefficients(f,mesh,base),v=f.v,reg=f.reg;
      const amount=Math.abs(v.slide)+Math.abs(v.lift)+.6*v.pull;
      const foldCap=reg==='mask'?.0016:reg==='gloves'?.0025:reg==='sleeve'?.0055:reg==='skirt'?.012:reg==='torso'?.0085:.007;
      const amplitude=Math.min(foldCap,amount*.15)*m.fold;
      for(let k=0,j=0;k<base.length;k+=3,j+=7){
        const w=c[j];if(w<=0)continue;
        const x=base[k],y=base[k+1],z=base[k+2],cx=c[j+1],cz=c[j+2],r=c[j+3],tx=c[j+4],dy=c[j+5],dist=c[j+6];
        // Ridges run away from the pinched point; phase is related to actual
        // rest coordinates so seams and decorative tubes share fold motion.
        const creasePhase=(tx*.92+dy*.35)/m.pitch*Math.PI*2+dist*.9+f.phase;
        const ripple=(.5-.5*Math.cos(creasePhase))*Math.sin(Math.PI*clamp(dist/1.22,0,1));
        const lift=v.lift*w*(1-.065*ripple);
        const radial=Math.max(0,v.pull*w)+amplitude*w*(.25+.75*ripple)+clearance(reg,lift);
        if(reg==='mask'){dst[k]+=v.slide*w;dst[k+1]+=lift;dst[k+2]+=radial;continue;}
        // Rotation keeps the original radius; folds only add radius. The
        // centreline follows a lifted cuff on the arm instead of dislocating.
        const shift=clamp(v.slide*w/Math.max(.035,f.rad),-.75,.75);
        const cs=Math.cos(shift),sn=Math.sin(shift),localX=x-cx,localZ=z-cz;
        const factor=1+radial/Math.max(.009,r);
        const [newCx,newCz]=centerFor(reg,y+lift,f.sign);
        const nx=newCx+(localX*cs+localZ*sn)*factor,nz=newCz+(localZ*cs-localX*sn)*factor;
        dst[k]+=nx-x;dst[k+1]+=lift;dst[k+2]+=nz-z;
      }
    }
    // Residual fields overlap during a rapid re-grab. Their combined
    // displacement is continuously saturated, with a common limit for the
    // fabric and attached trims, to avoid layering several stretch budgets.
    if(arr.length>1){const limit=part==='bottom'?.165:part==='top'?.095:part==='gloves'?.028:.014;for(let k=0;k<base.length;k+=3){
      const dx=dst[k]-base[k],dy=dst[k+1]-base[k+1],dz=dst[k+2]-base[k+2],len=Math.hypot(dx,dy,dz);
      if(len>limit){const v=limit/len;dst[k]=base[k]+dx*v;dst[k+1]=base[k+1]+dy*v;dst[k+2]=base[k+2]+dz*v;}
    }}
    return true;
  }
  return {setState,begin,updateTarget,release,clear,step,sample,has:part=>list(part).length>0,isHeld:part=>active?.part===part};
}
