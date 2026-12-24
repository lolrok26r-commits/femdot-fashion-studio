// CPU fallback for the very same Three.js geometry, materials, camera and picking.
// Z-buffered triangle rasterizer, perspective-correct UVs, interpolated normal lighting.
// It requires Canvas2D only (no WebGL or external dependencies).
export function createSoftwareRenderer(T) {
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx) throw Error('Canvas 2D unavailable');
  const domElement=canvas;
  const vp=new T.Matrix4(),mvp=new T.Matrix4(),normal=new T.Matrix3(),frustum=new T.Frustum();
  const cache=new WeakMap(),texCache=new WeakMap(),gridCache=new WeakMap();
  let W=1,H=1,cssW=1,cssH=1,ratio=1,target=360000,pixels,zbuf,image,ready=false,last=0,slow=0,fast=0,rendering=false,aaPixels,pendingTarget=null;
  const limits=(v,a,b)=>v<a?a:v>b?b:v;
  const rgbHex=c=>c?.getHex?.()??0xffffff;
  const rgba=(r,g,b)=>((255<<24)|((b|0)<<16)|((g|0)<<8)|(r|0))>>>0;
  function resize(){
    const factor=Math.min(ratio,Math.sqrt(target/Math.max(1,cssW*cssH)),1.6);
    const w=Math.max(1,Math.round(cssW*factor)),h=Math.max(1,Math.round(cssH*factor));
    if(w===W&&h===H&&image)return; W=w;H=h;canvas.width=W;canvas.height=H;
    image=ctx.createImageData(W,H);pixels=new Uint32Array(image.data.buffer);zbuf=new Float32Array(W*H);aaPixels=new Uint32Array(W*H);ready=false;
  }
  function setSize(w,h,updateStyle=true){cssW=Math.max(1,w);cssH=Math.max(1,h);if(updateStyle){canvas.style.width=w+'px';canvas.style.height=h+'px'}resize()}
  function setPixelRatio(v){ratio=limits(Number(v)||1,.5,2);resize()}
  function textureData(map){
    if(!map?.image)return null;
    const existing=texCache.get(map);if(existing&&existing.version===map.version)return existing;
    const im=map.image,w=im.width||im.naturalWidth,h=im.height||im.naturalHeight;if(!w||!h)return null;
    try{
      let d;
      if(im.getContext)d=im.getContext('2d').getImageData(0,0,w,h).data;
      else {const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);d=x.getImageData(0,0,w,h).data}
      const out={w,h,d,version:map.version,flipY:map.flipY!==false,repeatS:map.wrapS===T.RepeatWrapping,repeatT:map.wrapT===T.RepeatWrapping};texCache.set(map,out);return out;
    }catch{return null}
  }
  function meshData(obj,n) {
    let d=cache.get(obj);
    if(!d||d.n!==n){d={n,x:new Float32Array(n),y:new Float32Array(n),q:new Float32Array(n),l:new Float32Array(n),nl:new Float32Array(n)};cache.set(obj,d)}
    return d;
  }
  // Fixed studio directions, matching the requested pastel key/fill arrangement.
  const K=[-.4243,.7071,.5657],F=[.7428,.3714,-.5571],FR=[0,.2873,.9578];
  function light(x,y,z){
    const a=Math.max(0,x*K[0]+y*K[1]+z*K[2]), b=Math.max(0,x*F[0]+y*F[1]+z*F[2]), c=Math.max(0,y*FR[1]+z*FR[2]);
    return .73+.23*a+.09*b+.08*c+.045*Math.max(0,y);
  }
  function project(obj,mat){
    const g=obj.geometry, pos=g.attributes.position, norm=g.attributes.normal;if(!pos)return null;if(!norm)g.computeVertexNormals();
    const n=pos.count,d=meshData(obj,n);
    mvp.multiplyMatrices(vp,obj.matrixWorld);const m=mvp.elements;
    normal.getNormalMatrix(obj.matrixWorld);const a=normal.elements;
    const pa=pos.array,na=g.attributes.normal?.array;
    const basic=!!mat.isMeshBasicMaterial,side=mat.side===T.DoubleSide;
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
    for(let i=0,j=0;i<n;i++,j+=3){
      const x=pa[j],y=pa[j+1],z=pa[j+2];
      const cw=m[3]*x+m[7]*y+m[11]*z+m[15];if(cw<.035||!Number.isFinite(cw)){d.q[i]=-1;d.x[i]=d.y[i]=-1e5;continue}
      const iw=1/cw;d.q[i]=iw;d.x[i]=(m[0]*x+m[4]*y+m[8]*z+m[12])*iw*W*.5+W*.5;d.y[i]=H*.5-(m[1]*x+m[5]*y+m[9]*z+m[13])*iw*H*.5;
      left=Math.min(left,d.x[i]);right=Math.max(right,d.x[i]);top=Math.min(top,d.y[i]);bottom=Math.max(bottom,d.y[i]);
      if(basic||!na){d.l[i]=d.nl[i]=1;continue}
      const nx=na[j],ny=na[j+1],nz=na[j+2];let wx=a[0]*nx+a[3]*ny+a[6]*nz,wy=a[1]*nx+a[4]*ny+a[7]*nz,wz=a[2]*nx+a[5]*ny+a[8]*nz;
      const inv=1/(Math.sqrt(wx*wx+wy*wy+wz*wz)||1);wx*=inv;wy*=inv;wz*=inv;
      d.l[i]=light(wx,wy,wz);if(side)d.nl[i]=light(-wx,-wy,-wz);
    }
    d.w=right-left;d.h=bottom-top;return d;
  }
  // Coarser original-grid triangles only when the mesh projects to a small number of pixels.
  // Mesh data, geometry paths and ray hits are unchanged; this is a rasterizer LOD.
  function lodIndices(g,d){
    const orig=g.index?.array;if(!orig||orig.length<800)return orig;
    let meta=gridCache.get(g);
    if(meta===undefined){
      const stride=Math.max(orig[1],orig[2]),radial=stride-1,count=g.attributes.position.count;
      const tail=count%stride,rows=(count-tail)/stride,total=(rows-1)*radial*6,forward=orig[1]===1&&orig[2]===stride,reverse=orig[1]===stride&&orig[2]===1;
      if(orig[0]===0&&radial>=12&&radial<=160&&rows>=4&&rows<=180&&tail<=3&&(forward||reverse)&&total<=orig.length&&orig[radial*6]===stride){meta={stride,radial,rows,total,forward,map:new Map()};}
      else meta=null;
      gridCache.set(g,meta);
    }
    if(!meta)return orig;
    const {stride,radial,rows,total,forward,map}=meta;
    // Preserve closely viewed faces, tiny creases and all texture coordinates.
    const rStep=d.w<150&&radial>=36?2:1, vStep=d.h/(rows-1)<1.9?2:1;
    if(rStep===1&&vStep===1)return orig;
    const key=rStep+':'+vStep;if(map.has(key))return map.get(key);
    const out=[];
    for(let row=0;row<rows-1;row+=vStep){const r2=Math.min(rows-1,row+vStep);
      for(let j=0;j<radial;j+=rStep){const j2=Math.min(radial,j+rStep),a=row*stride+j,b=row*stride+j2,c=r2*stride+j,dd=r2*stride+j2;
        if(forward)out.push(a,b,c,b,dd,c);else out.push(a,c,b,b,c,dd);
      }
    }
    for(let i=total;i<orig.length;i++)out.push(orig[i]);
    const arr=g.attributes.position.count>65535?new Uint32Array(out):new Uint16Array(out);map.set(key,arr);return arr;
  }
  function raster(obj,mat){
    if(mat.visible===false||mat.opacity===0)return;
    const g=obj.geometry, pos=g.attributes.position;if(!pos)return;
    if(obj.geometry.type==='PlaneGeometry'&&obj.position.y<0)return; // same pastel floor and background, avoid giant clip polygon
    if(obj.frustumCulled&&!frustum.intersectsObject(obj))return;
    const d=project(obj,mat);if(!d)return;
    const {x,y,q,l,nl}=d,tex=textureData(mat.map),uva=g.attributes.uv?.array, textured=!!(tex&&uva);
    const index=lodIndices(g,d), n=index?index.length:pos.count;
    const h=rgbHex(mat.color),mr=(h>>16)&255,mg=(h>>8)&255,mb=h&255;
    const opacity=limits(mat.opacity??1,0,1), depthWrite=mat.depthWrite!==false,depthTest=mat.depthTest!==false;
    const side=mat.side??T.FrontSide;
    for(let k=0;k+2<n;k+=3){
      const ia=index?index[k]:k,ib=index?index[k+1]:k+1,ic=index?index[k+2]:k+2;
      const qa=q[ia],qb=q[ib],qc=q[ic];if(qa<=0||qb<=0||qc<=0)continue;
      let ax=x[ia],ay=y[ia],bx=x[ib],by=y[ib],cx=x[ic],cy=y[ic];
      const abx=bx-ax,aby=by-ay,acx=cx-ax,acy=cy-ay;
      const area=abx*acy-aby*acx;
      if(Math.abs(area)<.007)continue;
      const front=area<0;
      if(side===T.FrontSide&&!front||side===T.BackSide&&front)continue;
      const xmin=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),xmax=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)-.5)),
            ymin=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),ymax=Math.min(H-1,Math.floor(Math.max(ay,by,cy)-.5));
      if(xmax<xmin||ymax<ymin)continue;
      // Fast barycentrics at the pixel centre, affine increments in each scanline.
      const iarea=1/area;
      const bdx=acy*iarea,bdy=-acx*iarea,cdx=-aby*iarea,cdy=abx*iarea;
      const ix=xmin+.5-ax,iy=ymin+.5-ay;
      const b0=ix*bdx+iy*bdy,c0=ix*cdx+iy*cdy;
      const sl=front||side!==T.DoubleSide?l:nl;
      const la=sl[ia],lb=sl[ib]-la,lc=sl[ic]-la;
      const dqb=qb-qa,dqc=qc-qa;
      let au=0,av=0,bu=0,bv=0,cu=0,cv=0;
      if(textured){au=uva[ia*2]*qa;av=uva[ia*2+1]*qa;bu=uva[ib*2]*qb-au;bv=uva[ib*2+1]*qb-av;cu=uva[ic*2]*qc-au;cv=uva[ic*2+1]*qc-av;}
      for(let py=ymin;py<=ymax;py++){
        let wb=b0+(py-ymin)*bdy,wc=c0+(py-ymin)*cdy,off=py*W+xmin;
        for(let px=xmin;px<=xmax;px++,off++,wb+=bdx,wc+=cdx){
          if(wb<-.00015||wc<-.00015||wb+wc>1.00015)continue;
          const depth=qa+dqb*wb+dqc*wc;
          // The tiny tolerance only admits intentional overlay surfaces, z precision otherwise exact.
          if(depthTest&&depth<zbuf[off]-1e-7)continue;
          const shade=limits(la+lb*wb+lc*wc,.45,1.18);
          let r=mr,g0=mg,b=mb,alpha=opacity;
          if(textured){
            let u=(au+bu*wb+cu*wc)/depth,v=(av+bv*wb+cv*wc)/depth;
            if(tex.repeatS)u-=Math.floor(u);else u=limits(u,0,1);
            if(tex.repeatT)v-=Math.floor(v);else v=limits(v,0,1);
            const tx=limits((u*(tex.w-1)+.5)|0,0,tex.w-1),ty=limits(((tex.flipY?1-v:v)*(tex.h-1)+.5)|0,0,tex.h-1), at=(ty*tex.w+tx)*4;
            r=mr*tex.d[at]/255;g0=mg*tex.d[at+1]/255;b=mb*tex.d[at+2]/255;alpha*=tex.d[at+3]/255;
          }
          if(alpha<.006||alpha<(mat.alphaTest||0))continue;
          r=Math.min(255,r*shade);g0=Math.min(255,g0*shade);b=Math.min(255,b*shade);
          // Mild cool undertone in the matte shaded areas gives a coherent studio palette.
          if(shade<.78){const k0=(.78-shade)*4;r+=k0;g0+=k0;b+=k0*3;}
          if(alpha<.999){const old=pixels[off],inv=1-alpha;r=r*alpha+(old&255)*inv;g0=g0*alpha+((old>>>8)&255)*inv;b=b*alpha+((old>>>16)&255)*inv;}
          pixels[off]=rgba(r,g0,b);if(depthWrite)zbuf[off]=depth;
        }
      }
    }
  }
  // Procedural radial contact shadow on the 3D podium (true depth-tested decal).
  const shadow=(()=>{
    const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const grad=g.createRadialGradient(32,32,4,32,32,32);
    grad.addColorStop(0,'rgba(100,72,120,0.30)');grad.addColorStop(.5,'rgba(120,94,142,0.17)');grad.addColorStop(1,'rgba(120,94,142,0)');g.fillStyle=grad;g.fillRect(0,0,64,64);
    const t=new T.CanvasTexture(c);const m=new T.MeshBasicMaterial({color:0xffffff,map:t,transparent:true,depthWrite:false,side:T.DoubleSide});
    const o=new T.Mesh(new T.PlaneGeometry(.52,.40),m);o.position.set(0,.004,.02);o.rotation.x=-Math.PI/2;o.updateMatrixWorld(true);return o;
  })();
  function smoothEdges(){
    // Lightweight contrast-aware antialiasing for crisp curved silhouettes.
    aaPixels.set(pixels);
    const lum=c=>3*(c&255)+6*((c>>>8)&255)+(c>>>16&255);
    for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
      const i=y*W+x,c=aaPixels[i],l=aaPixels[i-1],r=aaPixels[i+1],u=aaPixels[i-W],b=aaPixels[i+W];
      if(c===l&&c===r&&c===u&&c===b)continue;
      const dx=Math.abs(lum(l)-lum(r)),dy=Math.abs(lum(u)-lum(b));
      if(Math.max(dx,dy)<300)continue;
      const p=dx>dy?l:u,q=dx>dy?r:b, blend=(a,z,v)=>(a*.76+z*.12+v*.12);
      pixels[i]=rgba(blend(c&255,p&255,q&255),blend(c>>>8&255,p>>>8&255,q>>>8&255),blend(c>>>16&255,p>>>16&255,q>>>16&255));
    }
  }
  function render(scene,camera,force=false){
    if(rendering)return;const start=performance.now();if(!force&&ready&&start-last<31)return;rendering=true;
    try{
      // Adapt only at the beginning of an ordinary frame. A forced export always
      // leaves the freshly rendered canvas intact for the caller's toBlob().
      if(!force&&pendingTarget!==null){target=pendingTarget;pendingTarget=null;resize();}
      if(!image)resize();
      camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);
      vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(vp);
      const bg=rgbHex(scene.background||new T.Color('#f7effa'));pixels.fill(rgba((bg>>16)&255,(bg>>8)&255,bg&255));zbuf.fill(-Infinity);
      const opaque=[],transparent=[];
      scene.traverseVisible(obj=>{
        if(!obj.isMesh||!obj.geometry||Array.isArray(obj.material))return;
        const m=obj.material;if(m.transparent||m.opacity<1)transparent.push(obj);else opaque.push(obj);
      });
      // All rendered mesh positions are derived from the actual scene/camera; sorting isn't needed for opaque geometry.
      for(const obj of opaque)raster(obj,obj.material);
      raster(shadow,shadow.material);
      for(const obj of transparent)raster(obj,obj.material);
      smoothEdges();ctx.putImageData(image,0,0);ready=true;
      const elapsed=performance.now()-start;last=start;
      if(!force){
        if(elapsed>52){slow++;fast=0;}else if(elapsed<23){fast++;slow=0;}else{slow=fast=0;}
        if(slow>=6&&target>180000){pendingTarget=Math.max(180000,target*.80);slow=0;}
        if(fast>=90&&target<360000){pendingTarget=Math.min(360000,target*1.12);fast=0;}
      }
    }finally{rendering=false;}
  }
  return {domElement,setSize,setPixelRatio,render,isSoftware:true,shadowMap:{enabled:false},dispose(){shadow.geometry.dispose();shadow.material.map.dispose();shadow.material.dispose();}};
}
