// Femdot Fashion Studio 2.0 — hand-authored stylized three-dimensional avatar.
// Coordinates in metres, front +Z, nominal floor to crown ~1.72.
export function createAvatar(T) {
  const group = new T.Group(); group.name='FashionAvatar';
  const mat = (color, roughness=.88, extra={}) => new T.MeshStandardMaterial({color, roughness, metalness:0, ...extra});
  const materials = [];
  const m = (color, roughness=.88, extra={}) => { const x=mat(color,roughness,extra); materials.push(x); return x };
  const skin=m('#efd1b8',.73), skinSoft=m('#d6a78f',.78), nails=m('#f3d5ca',.58), lips=m('#a75f75',.88), mouthDark=m('#875366',.94);
  const hair=m('#423747',.79), hairShade=m('#514456',.81), hairLight=m('#5b4c61',.79);
  const eyeLine=m('#423448',.94), white=m('#fff4ed',.82), iris=m('#655070',.55), irisDark=m('#493953',.54);
  const pupil=m('#292439',.78), eyeGlint=m('#fffaf8',.47,{emissive:'#fff9f1',emissiveIntensity:.17});
  const baseTop=m('#e7dbea',.91), under=m('#54495f',.94), seam=m('#736677',.92);
  const shoes=m('#f4edf5',.76), sole=m('#d9cfdf',.96), piping=m('#b4a8c2',.84), shoelace=m('#fffafb',.92);
  const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const lerp=(x,y,t)=>x+(y-x)*t;
  const sphereGeo=new T.SphereGeometry(1,32,24);
  function mesh(geo,material,parent=group,name='') {const q=new T.Mesh(geo,material);if(name)q.name=name; q.castShadow=true; q.receiveShadow=true; parent.add(q); return q;}
  function ellipsoid(x,y,z,rx,ry,rz,material,parent=group,name='') {
    const q=mesh(sphereGeo,material,parent,name);q.position.set(x,y,z);q.scale.set(rx,ry,rz);return q;
  }
  function profileAt(profile,y){
    if(y<=profile[0][0])return profile[0].slice(1);
    if(y>=profile.at(-1)[0])return profile.at(-1).slice(1);
    for(let i=1;i<profile.length;i++){
      const b=profile[i],a=profile[i-1]; if(y<=b[0]){
        const u=(y-a[0])/(b[0]-a[0]);return a.slice(1).map((value,j)=>lerp(value,b[j+1],u));
      }
    }
  }
  function smoothProfile(profile,y){
    // Monotone cubic Hermite, bounded to ring dimensions. This avoids angular bands
    // without expanding the garment clearance specified in the rig contract.
    if(y<=profile[0][0]) return profile[0].slice(1);
    if(y>=profile.at(-1)[0]) return profile.at(-1).slice(1);
    let i=1;while(i<profile.length-1&&y>profile[i][0])i++;
    const a=profile[i-1], b=profile[i], p=profile[Math.max(0,i-2)], n=profile[Math.min(profile.length-1,i+1)];
    const d=b[0]-a[0],u=(y-a[0])/d;
    return a.slice(1).map((av,j)=>{
      j++; const bv=b[j], slope=(bv-av)/d;
      let ma=(bv-p[j])/(b[0]-p[0]||d), mb=(n[j]-av)/(n[0]-a[0]||d);
      if(Math.abs(slope)<1e-9){ma=0;mb=0} else {
        if(ma*slope<0)ma=0;if(mb*slope<0)mb=0;
        const q=Math.hypot(ma/slope,mb/slope);
        if(q>3){ma*=3/q;mb*=3/q}
      }
      const u2=u*u,u3=u2*u;
      return (2*u3-3*u2+1)*av+(u3-2*u2+u)*d*ma+(-2*u3+3*u2)*bv+(u3-u2)*d*mb;
    });
  }
  function loft(profile, radial=44, steps=68, material=skin,parent=group,name='') {
    const arr=[], uv=[], idx=[], y0=profile[0][0], y1=profile.at(-1)[0];
    for(let i=0;i<=steps;i++){
      const y=lerp(y0,y1,i/steps), [rx,rz,ox=0,oz=0]=smoothProfile(profile,y);
      for(let j=0;j<=radial;j++) {
        const a=j/radial*Math.PI*2;
        arr.push(ox+rx*Math.sin(a),y,oz+rz*Math.cos(a)); uv.push(j/radial,i/steps);
      }
    }
    for(let i=0;i<steps;i++)for(let j=0;j<radial;j++){
      const a=i*(radial+1)+j,b=a+1,c=a+radial+1,d=c+1;idx.push(a,b,c,b,d,c);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(arr,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere();
    return mesh(geo,material,parent,name);
  }
  function tube(points,r,material,parent=group,name='',segments=28){
    const c=new T.CatmullRomCurve3(points.map(q=>Array.isArray(q)?v(...q):q),false,'centripetal');
    return mesh(new T.TubeGeometry(c,segments,r,9,false),material,parent,name);
  }
  function loopAt(y,rx,rz,cx,cz,material,r=.0015,parent=group){
    const points=Array.from({length:49},(_,i)=>{let t=2*Math.PI*i/48;return v(cx+rx*Math.sin(t),y,cz+rz*Math.cos(t))});
    return tube(points,r,material,parent,'Hem seam',48);
  }

  // Opaque, nontransparent base outfit. Underlayers stay present for every wardrobe state.
  const torsoProfile=[
    [.981,.100,.072,0,0],[.99,.137,.093,0,0],[1.04,.131,.090,0,0],
    [1.15,.144,.098,0,0],[1.22,.158,.101,0,0],[1.29,.171,.101,0,0],
    [1.34,.17,.087,0,0],[1.36,.168,.081,0,0],[1.383,.102,.053,0,0],
    [1.389,.047,.04,0,0],[1.392,.002,.002,0,0]
  ];
  const tMesh=loft(torsoProfile,48,52,baseTop,group,'Opaque base sleeveless top');
  const collar=loopAt(1.378,.059,.049,0,.004,baseTop,.003);
  // Basic opaque shorts: full pelvic cover plus separate leg hems. This cannot disappear.
  loft([[.805,.117,.078,0,0],[.825,.151,.099,0,0],[.88,.158,.106,0,0],[.93,.155,.105,0,0],[.97,.151,.101,0,0],[.989,.148,.099,0,0],[.991,.003,.003,0,0]],48,40,under,group,'Opaque undershorts pelvis');
  const legProfiles=[];
  const legs=[];
  for(const s of [-1,1]){
    const cx=s*.075;const legProfile=[
      [.123,.035,.034,cx,0],[.14,.038,.038,cx,0],[.21,.041,.040,cx,0],[.27,.048,.045,cx,0],
      [.37,.058,.055,cx,0],[.42,.055,.051,cx,0],[.52,.052,.047,cx,0],[.57,.051,.055,cx,0],
      [.66,.059,.059,cx,0],[.73,.065,.064,cx,0],[.8,.071,.068,cx,0],[.92,.075,.073,cx,0],[.935,.045,.043,cx,0]
    ];
    const leg=loft(legProfile,48,116,skin,group,s>0?'Left leg skin':'Right leg skin');
    legs.push({mesh:leg,base:new Float32Array(leg.geometry.getAttribute('position').array),center:cx});
    legProfiles.push(legProfile);
    // Opaque legs of the base shorts. Fitted construction, not naked underneath.
    loft([[.772,.071,.066,cx,0],[.782,.073,.068,cx,0],[.82,.076,.073,cx,0],[.89,.079,.078,cx,0],[.935,.076,.074,cx,0],[.948,.034,.038,cx,0]],38,38,under,group,'Opaque undershorts leg');
    loopAt(.778,.0715,.0665,cx,0,seam,.0015);
    // Soft linen sneakers. Broad toe and heel, rounded sculpted sole, raised laces.
    const shoe=loft([[.012,.013,.041,cx,.043],[.015,.060,.118,cx,.041],[.025,.064,.120,cx,.04],[.037,.061,.118,cx,.039],[.039,.01,.03,cx,.039]],48,24,sole,group,'Cushioned outsole');
    loft([[.036,.055,.108,cx,.041],[.042,.062,.116,cx,.04],[.053,.061,.113,cx,.04],[.07,.059,.1,cx,.035],[.091,.052,.076,cx,.017],[.108,.044,.049,cx,.0],[.126,.041,.04,cx,0],[.13,.038,.038,cx,0]],48,48,shoes,group,'Canvas sneaker upper');
    loopAt(.039,.061,.118,cx,.04,piping,.0018);
    loopAt(.126,.042,.042,cx,0,piping,.0018);
    // Toe seam follows the rounded vamp.
    tube([v(cx-.047,.063,.097),v(cx-.031,.071,.118),v(cx,.074,.124),v(cx+.031,.071,.118),v(cx+.047,.063,.097)],.0015,piping,group,'Toe cap',20);
    const tongue=ellipsoid(cx,.098,.041,.028,.007,.050,piping,group,'Shoe tongue');tongue.rotation.x=-.40;
    for(let i=0;i<4;i++){
      const z=.012+i*.018,y=.109-i*.006;
      tube([v(cx-.027,y-.002,z-.004),v(cx,y+.0025,z+.003),v(cx+.027,y-.002,z+.004)],.0023,shoelace,group,'Cotton lace',12);
      for(const sign of [-1,1])ellipsoid(cx+sign*.027,y-.002,z+sign*.004,.003,.0017,.0033,piping,group);
    }
    // Modest tone-on-tone seam detailing on the shoe sides.
    for(const dir of [-1,1])tube([v(cx+dir*.058,.056,.003),v(cx+dir*.059,.065,.035),v(cx+dir*.057,.058,.077)],.00145,piping,group,'Canvas seam',18);
  }
  // Hand in outward/down/forward coordinates, shared by both mirrored sides.
  // A smoothly blended signed-distance sculpt joins the wrist, palm, webbing,
  // thumb and each phalanx in one continuous skin; fingers are never loose beads.
  const digitPaths=[
    {name:'Index',p:[[-.016,.061,.004,.0092],[-.016,.085,.003,.0082],[-.019,.105,-.004,.0073],[-.021,.120,-.013,.0067]]},
    {name:'Middle',p:[[.000,.064,.005,.0091],[.001,.090,.003,.0084],[.001,.113,-.007,.0072],[.000,.132,-.021,.0065]]},
    {name:'Ring',p:[[.016,.062,.004,.0086],[.017,.087,.000,.0079],[.020,.109,-.011,.0068],[.020,.125,-.024,.0060]]},
    {name:'Little',p:[[.030,.052,.001,.0076],[.033,.077,-.004,.0067],[.036,.096,-.016,.0059],[.037,.108,-.028,.0053]]},
    {name:'Thumb',p:[[-.016,.026,.006,.0130],[-.032,.044,.008,.0110],[-.039,.061,.005,.0090],[-.040,.075,-.002,.0076]]}
  ];
  function ellSdf(x,y,z,cx,cy,cz,rx,ry,rz){
    const a=(x-cx)/rx,b=(y-cy)/ry,c=(z-cz)/rz;
    const k0=Math.sqrt(a*a+b*b+c*c);
    const k1=Math.sqrt((a/rx)**2+(b/ry)**2+(c/rz)**2);
    return k1>1e-8?k0*(k0-1)/k1:-Math.min(rx,ry,rz);
  }
  function smin(a,b,k){
    const h=Math.max(k-Math.abs(a-b),0)/k;
    return Math.min(a,b)-h*h*k*.25;
  }
  const bones=[];
  for(const [di,d] of digitPaths.entries())for(let i=0;i<d.p.length-1;i++){
    const a=d.p[i],b=d.p[i+1],vx=b[0]-a[0],vy=b[1]-a[1],vz=(b[2]-a[2])*1.12;
    bones.push({a,b,vx,vy,vz,den:vx*vx+vy*vy+vz*vz,di});
  }
  function handField(x,y,z){
    // Palm shoulders and thenar eminence; the dorsal side is slightly flatter.
    let f=ellSdf(x,y,z,0,-.003,0,.025,.022,.0235);
    f=smin(f,ellSdf(x,y,z,.006,.030,.002,.0295,.034,.0205),.012);
    f=smin(f,ellSdf(x,y,z,.007,.052,.001,.031,.023,.017),.008);
    f=smin(f,ellSdf(x,y,z,-.014,.035,-.004,.019,.025,.019),.008);
    let current=-1,sub=1;
    for(const {a,b,vx,vy,vz,den,di} of bones){
      if(current!==di){
        if(current>=0)f=smin(f,sub,current===4?.006:.0038);
        current=di;sub=1;
      }
      const px=x-a[0],py=y-a[1],pz=(z-a[2])*1.12;
      const t=clamp((px*vx+py*vy+pz*vz)/den,0,1);
      const sphere=Math.sqrt((px-t*vx)**2+(py-t*vy)**2+(pz-t*vz)**2)-lerp(a[3],b[3],t);
      sub=smin(sub,sphere,.0013);
    }
    return smin(f,sub,.006);
  }
  // The hand field above is sculpted into one watertight mesh, then retopologized
  // offline from a 67k-triangle paired marching-tetrahedra draft to 8,756
  // triangles total. Quantized shared vertices keep both loading time and the
  // CPU-renderer budget low; precise normals are recovered from the SDF.
  function decodeHandMesh(){
    const unpack=(strigned,signed)=>{
      const b=Uint8Array.from(atob(strigned),c=>c.charCodeAt(0));const v=new DataView(b.buffer),out=[];
      for(let i=0;i<b.length;i+=2)out.push(signed?v.getInt16(i,true)*.00005:v.getUint16(i,true));
      return out;
    };
    const positions=unpack(
      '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' +
      '3gFsCLX+9QFiCM/+IwGbCLj+FQGaCNL+CQKYCND+K/7FCNT+YP6iCNr+m/7MCMz+DgHPCND+EgLQCND+Bf41Caj+L/4VCaL+9/0MCdT+mf4KCa3+yv4KCdP+' +
      'zf8SCbj+XQAECcv+EAEICdD+EAIICdD+5v0/Ccz+1f4+Cc7+of8kCdT+uf9HCaD+kv9GCdX+s/8KCdL+gQBACdD+HQFACdD+BAI+Cc7+5P15Ccv+Af52Can+' +
      '1v55Cc7+lP95Cav+hv94CdD+jgB4CdD+OQF1Cc/+9gF2Cbf+4gF6CdL+9gFQCd3++/2uCdH+Iv6xCa3+mP6wCa/+wf6oCdH+gf+vCdD+kQCwCdD+cQGoCcn+' +
      'ywGoCbv+KP7QCdD+YP7cCdD+nv7JCc/+hf/oCdD+iQDoCdD+lP8gCtD+egAbCsz+sf9YCs3+VgBWCs7+6v+ICsf+HwCfCrT+OwCeCqj+7/8//iL/JQBA/iL/' +
      'Pf9z/g7/mf9g/vv+Z/+O/tP+eABf/gX/ygCG/vn+AQGD/ir/0P7A/gj/B/+c/v7+/gDA/tn+z/7r/tv+NgHG/gb/awH9/g7/nP4m/+T+bf5l//z+nwFp/wz/' +
      'SP6k/yD/qgGw/wP/SP7c/x//ZP4QAAL/vQFAAA3/k/59APL+0AGAAB7/lv62APX+0wG5ABv/l/7yAOH+xQHwAAj/Xf4pAej+M/4pARL/wQEjAf3+C/5eAQ3/' +
      '1gFkAf7+8v2cAfH+3wETAuT+GQK1ARb/qv0dAgT/GAIhAgf/lv2VAgL/GgLVAgb/3AEIA+L+l/3nAgP/o/04AwH/HAJ5AwL/v/2QAwH/6AH6A+z+6P3lAwf/' +
      'GwLrAwT/LP41BAT/EgJXBA7/Yf55BBz/5gGABAT/8f7vBD//IP/tBCn/Qv+7BPr+VAGoBOP+yQGqBAX/jf/VBPz+AADkBO7+eQDgBOL+XAHnBP3+BQAZBQf/' +
      'cwAcBf/+5QAbBQP/UgEVBRL/vwI2Bgb/+wJiBgb/RwKdBgT/VAJqBgv/ZgKZBuX+9gKnBtT+HgOgBgj/PwLVBgT/MQPYBgj/QgIPBwf/OgMPBwj/TgJJBwj/' +
      'UQJIB9D+OANKBwr/ZQKABwj/bwGgBwP/pwGgBwr/hgK6Bwn/JwOzBwD/MgOBBwn/NQHEBwb/EQH5BxP/UQH1B+f+4wHvBwb/vwLpB/n++gLMBxH/FwPXB+/+' +
      'IgEtCPD+PwEtCNf+DgErCAv/AAIoCAj/Yf4xCBv/mf5wCPv+GAFuCOL+BwFgCAj/FgJgCAj/Kf5yCAr/AP6iCBP/0f6YCAf/5/95CA7/IQDDCN/+WACYCAj/' +
      'BQGYCAj/GwKYCAj/B/7WCOX+8v3RCAj/z/7SCPL+4f7PCAf/rP/NCAX/yP/MCO7+6v/CCOT+WQDPCO3+fgDTCAr/DQHQCAj/EwLQCAj/4v0ECQX/6f4ICQj/' +
      'kv8ECQP/jwAICQj/JwEVCRD/BAIECQX/2P08CQX/6P5DCQr/hP9ACQj/lwA+CQf/OwE8CQX/4AFACQj/9AElCQb/2f14CQf/3v59CQn/gv94CQj/lgB4CQj/' +
      'cgFrCf7+qwFfCQv/yAFwCe/+8P2uCQn/yv6rCQj/iv+wCQj/iwCwCQj/J/7aCQ3/YP7lCQj/kP7bCQ//sP7ICQ7/nv/nCQj/ewDgCQH/tP8ZCv7+UwAbCgP/' +
      'bAAcCub+6v9DCvz+IQA2Cgf/PABOCun+h/8//kP/WQAu/lr/lAA//lT/Cv9x/kH/0/6d/jL/dgHe/j//mP7s/hj/h/7K/mH/ZP4x/yj/qwE4/z7/RP5n/0D/' +
      'zwGx/z7/Qf4SAD7/5QE9AEX/av5OABT/Xf5+ADv/Y/63AC//Q/7qADz/Zf7wAA3/FP4oAUL/3/1zAT//EwIxATr/TgK3AUP/uP23AUD/xf3HARL/kv0jAjX/' +
      'VwIgAjv/WwLWAjr/fP2aAkT/f/0BA0L/mv1zAzv/ZQLBAzD/gwJ8A0//u/3HA0H/7/0aBDn/UgIjBCn/If5kBE//aQJyBET/wQHaBBX/GALgBED/UQLbBFH/' +
      'eP8TBSX/4QEXBUX/o/9PBUL/AwBZBTL/egBPBR//DQFYBTD/jwE4BTn/NwCDBVD/qgB8BUT/hwK2BUL/TwL3BT//hQIDBiX/wALYBT3/9AIEBkb/OgISBkb/' +
      'MgI4Bkf/YgIzBhn/9wI4BiT/CQMvBkD/PwJzBiL/LQJpBkH/IANoBkD/LgKfBj7/LQOhBkD/NgLXBj//MAPYBkD/SQIVB0L/KwMPBz//NgEtBz//bgEhBzz/' +
      'pgEvB0P/YAJABz7/IQNABzj/MwF3ByT/3wGBB0D/igJzBzv/wAKEB0L/9AJ8Bzz/FQN1Byv/+wC3Bz//BAGCB0L/GAG4Bx7/3wG/ByD/AALbB0D/wQLHBxr/' +
      'Yv7FB03/mP7DB0n/zv70B0b/9gDvBz//Kf4aCD//Rv4nCCj/mP4nCCD/1/4lCDn/6P8SCDn/HwBZCBf/WwAhCD7/9wAoCED/EAIpCED/EP5hCCv//v1lCET/' +
      '0f5dCCT/7/5gCED/q/9oCDz/zf9cCCj/WQBVCCv/ggBkCET//gBgCED/GQJgCED/7/2YCED/+P6YCED/uv+gCBH/kf+dCET/lACXCD//BgGYCED/GgKYCED/' +
      '4/3OCD7/+f7QCED/mP/YCBv/h//RCEH/oADMCD3/GwHQCED/CQLMCD3/3/0HCT//8/4PCUP/g/8HCUD/oAAJCUD/PAEBCTv/2wEJCT7//gHuCCb/5P1ECUP/' +
      '4/5HCUT/hf9ACUD/mgBCCUH/cAEgCUD/qQEeCUX/8P14CUD/z/54CUD/kP94CUD/jAB3CT//JP65CUf/wP6fCTP/rP+zCUP/fQCkCTT/YwC5CUj/X/7HCUr/' +
      'nP62CUT/sP/nCR3/TADkCTb/agDjCRz/5//qCUH/Pv9N/ln/lf8o/nj/xgBR/lT/AQFW/pz/zP6D/nb//v5h/nX/OwGQ/mD/n/6p/nP/dwGy/pD/U/7//of/' +
      'rAH3/pL/cf4I/zj/Mv5W/3b/zgFQ/3r/HP6h/4v/6AG0/3T/G/7Z/4v/If4OAJD/DQJyAHv/Qf58AHz/O/66AHf/HQK4AHb/JP7wAHf/HQLvAF3/9P03AXb/' +
      'VQJJAXb/fwLBAXv/lP3pAXP/v/2LAXj/igIgAnf/eP1RAnn/jQKmAnf/kgIAA3P/bf0fA5v/gv1XA3r/sQKgA3z/k/2cA47/s/3bA3f/vwIeBHz/7f06BHj/' +
      'wAKeBH7/UP6sBHf/VAKjBEX/lP7jBHX/wALhBHn/gwLgBF//0v4XBX3/Cf9SBZT/GQIWBVn/UAIVBVv/ggIYBVz/yAIXBXL/QP9TBXT/uAFnBXP/3wFRBXT/' +
      'GAJQBXD/SQJVBVv/igJTBVX/wAKDBVj/pPxxBXz/0vy4BVP/2PxRBXz/E/2LBWz/D/1UBYD/of+DBXr/4f+9BaL/EAGQBWb/YQGIBXH/GAKHBXv/RQKLBVj/' +
      '+gKjBXn/lPy8BWX/EP2+BVr/SP3ABXj/UQC7BZX/zgC/BZX/AQG+BYz/NQLJBVz/VgLEBUr/mfz5BWL/1/z4BVP/EP34BVr/Rv36BXf/FgL3BXf/FAP4BXj/' +
      'n/wxBnf/2Pw6Bmz/E/01BnP/GAIwBnj/HgMwBnj/IAJnBnj/JQNpBnj/NAG/Bmz/cQGyBm3/LQKgBnj/JAOgBnj/qAG/Bnv/RQLZBnj/HAPTBnP/9gAKB3L/' +
      'AwHQBnr/GAEKB1v/2gEVB3r/VQLzBnP/hwImB3f/FAMNB2P/CAPnBoT/mf4YB37/0f5HB3b/5wBFB3P/CwFPB0v/6wFFB3T/wgItB33/+gJLB1f/VP6YB2T/' +
      'lf57B1//zv6lB17///6DB4L/IADoB0P/4QB7B3T//AGAB3j/JP67B3b/Af+7B3r/x//qB1b/WQDWB1v/fQC3B4D/4AC0B3f/BgK5B3j/A/75B33/CP/wB3j/' +
      'pP/xB27/jADxB3j/5QDxB3n/CwLxB3j/Cv40CFL/9/0pCHn/D/8nCHf/uP8tCEf/jf8qCHr/nAAoCHf/8wAqCHj/CgIoCHj/7/1gCHj/D/9hCHj/l/9rCFb/' +
      'hv9hCHj/owBaCHb/BQJcCHX/6P2YCHj/Bv+YCHj/gf+YCHj/qACZCHf/EgFxCHj/AwKUCG3/6v3SCHr/+/7QCHj/fv/PCHj/qwDSCHr/OwHLCHP/2wHUCHX/' +
      '+wHPCFn/8v0ICXj/6/4ECXX/hP8ICXj/oQAOCXr/cAHcCIT/Af45CXT/zf4+CXb/n/9LCYH/jQA/CXf/Kv51CXT/lf56CXT/uv5uCWP/sv93CXT/egByCWn/' +
      'XgB+CX7/YP5+CXz/6f+qCXH/IQDECWL/SACqCWj/6v8Y/pb/IgAY/pb/WgAV/tD/Iv8//rb/n/8b/q7/jwAg/tX/xwAy/sn/uv58/rb/PwF6/rD/df7B/q7/' +
      'Nv4k/6//1gEz/8//H/5m/6//7AGA/6r/FgI2ALH/MP6AALL/MgKdAK7/F/7vAK7/UALwAKr/9P0pAbD/xP13Aav/jAJ9AbD/mv3JAbz/qgINArD/ff0hAq//' +
      'af1zArz/Z/3CAp//rwLGArD/c/1TA6P/wAJBA7D/fv2RA63/zwKQA6z/6wIGBLH/uv0IBLD/5P0/BKX/B/52BLj/Lf6nBLH/8QLDBLL/2PzGBLT/Ef3sBKj/' +
      'UP7cBLD/oPzkBLn/Sf0YBa//cP4TBbL/mP4XBZv//QIRBa//hfxgBZX/VP1HBaf/lv5RBa7/zP5QBaD/BANDBa7/YPyFBa3/SP2LBYv/bf2oBa//mf6HBa7/' +
      'z/6IBav/CP+IBbD/QP+HBbP/df+TBar/3wGLBav/U/y/Bav/cvy/BX//0P6/Bav/t/++BbP/IQDABZr/jgDCBaP/NAHABYn/bwHABZD/tQHBBbD/GgK/BXr/' +
      '9QHABbD/EAOUBbH/U/z5Bar/cfz3BYD/bv3+Ba//l/5XBq7/5//5Bbf/IAD7BbT/VwDxBb7/yQD0Bb3/+QD6BZ7/KAH4BY7/cAH4BZH/twH7Ba3//QEFBq//' +
      'IAP4BbD/a/wxBqz/Uf03Bq3/0P5pBqr/8QAoBp//0QAwBrr/OQFcBoL/cAFoBoL/pwFXBpr/xAFDBq//DgIvBqb/AgIwBrD/HgMwBrD/oPxeBrD/1/xtBq7/' +
      'F/1jBrD/7gBqBpz/DwFaBo7/HwJbBrP/FANrBrX/lv6qBqH/CP+gBrD/5v+6Bq7/IQC2Bqr/2gGiBrL/SwKoBrH/EgOfBpv//QKjBrP/YP6zBrT/0P4EB4n/' +
      'Df/XBqv/VwDNBrP/4wAAB4r/5gHWBq7/UgLNBpL/iALZBrH/7gLQBqb/CP8uB5j/5v8cB5f/HwAbB5L/YQAJB6j/8gEIB63/9QIPB33/LP4fB7X/I/8tB7D/' +
      'pf9LB6j/sv8RB7P/WQB2B3//iwBPB7D//QFKB7H/EP6IB6v/Nf56B4T/Kv+YB7D/v/92B4f/iP+IB7f/jAB+B6T/sQCAB7D/zwB8B7H/AQKEB7P/A/6/B67/' +
      'kv/gB4v/sP+4B3j/g/+6B7L/tAC4B7D/qACYB7D/2AC7B7D/AAK9B7X/9/3wB7D/Jf/0B7H/fv/wB7D/sQDqB7D/7wDrB6H/6QDwB7D/+QHxB7T/7P0oCLD/' +
      'Iv8xCLL/fP8oCLD/rwAoCK//BQESCK//+gEpCJj/5gEsCLT/7v1hCLD/F/9rCLD/fv9fCLD/qwBkCLL/OAFhCLD/2gFbCKr/9/2XCLD/A/+UCK//hP+XCLD/' +
      'owCdCLT/OQGGCJf/cgGKCK7/pwGSCKn/ywGYCJv/7AGZCIb/B/7QCLD/8/7DCKH/3/7ZCLb/i//QCLD/nADTCLT/qQHaCIj/J/4JCbH/xf4JCaj/4v77CJD/' +
      'pP8SCbv/kAAICbD/KP49CZL/YP40Car/mf4kCa//tP86Cav/ewBBCZj/6f9rCaL/IABuCaX/WABVCan/lf8X/uj//P8M/uj/H/86/u3/BQFM/gEAzf5p/ub/' +
      'OgFt/vz/aAGS/gQAk/6X/uX/lgHC/v//Uf7j/u3/tQHw/ub/H/5M/+f/Df6f//3/+AGN/+L/DP7Y//z/FP4OAOj/KQJJAO7/Kf64AMP/Kf6BAOj/UQK+AOj/' +
      'FP7uAP3/5f05Aer/kAJOAej/q/2fAQYArgK1Aej/fv0BAgIAvgImAuf/X/1mAu3/WP3eAsX/wAKwAuj/Q/3mAuX/TP2xAun/xwIBA+j/O/0eA+D/Wf1JA8T/' +
      'Pv1ZA9f/2gJhA+b/Q/2RA9P/Ef15A+z/Yv2nA8v/EP3VA9z/RP3JA9P/if3IA7v/+ALIA+j/0/wiBOL/R/0BBM//dv0LBNL/AQP9A+b/Cv1XBMz/Rv06BM//' +
      'fP1BBNr/tv1EBOP/BANOBOf/mfx+BOD/0/xuBM//qPw5BPT/Rv2PBND/gv12BOX/qf1dBO7/D/2tBL3/fP2oBOv/EP6pBOv/gvzkBM3/SP3bBMX/ef3gBOr/' +
      'KP7gBOj/AQO/BOn/XPwTBeT/gP0YBej/Sf4rBdL/T/xNBeT/bvxKBbT/hf1PBej/a/5TBb7/CAM5Ber/SfyDBeT/hP2JBej/R/y8Beb/fv3ABej/TP5RBtP/' +
      'bf5bBr3/CP+2Bbn/QP/ABdj/dv/BBdv/kP/BBcX/4AHABdb/AgLbBdL/CgOmBez/TPz4Bef/dP35Bej/P/8PBuD/eP/3Bez/vv/8BcP/mP/5BdH/jQD5Bdn/' +
      '4AH3Bdr/EAP1Be3/ZPwzBun/aP0cBu3/Vf08Buv/B/9dBrf/d/84BvD/mv9HBtP/WAAwBsH/jgAzBuD/wwA5Bs3/4AEvBtT/GAIrBuj/FgM5Bsb/BAMzBu//' +
      'oPxlBuj/N/1XBvH/jQCUBtr/yAB8BsX/8gFzBuj/8QFBBuj/SwJvBun/8AJoBuP/2PxzBur/RP6lBs3/Lf6iBur/Pv+4Btj/a/+5Buf/uv/EBr7/qwDRBsv/' +
      'ywCDBrv/9AGjBuf/UAKGBs7/iQKSBuT/wwKXBt3/Hv7sBuf/lf/gBs7/kADYBs7/yADYBrH/+AHZBuj/wALaBrP/QP8NB9z/eP8RB+z/jf9BB8T/jgARB8X/' +
      'sQAHB8z/yQAPB7P/+AEUB+r/DP5IB+T/QP9GB+H/eP9KB+n/twA3B9f/ywBIB7f/qABIB8j/9gFMB+z/Bf5+B+j/QP9rB+r/eP9/B+L/Xf+AB+j/xAB/B+j/' +
      'yAB2B+n/7QGEB+3/NP+5B+j/d/+3B9//Zf+rB+r/pwCXB8f/uQC4B+f/7wC8B+X///3JB+j/Kf/tB+n/ef/vB+n/qwDTB8v/rQD4B8L/sgDyB+r/BgHsB83/' +
      'NwELCOf/1wHqB9//4gG5B+n/+f0oCOj/G/8cCO7/gP8nCOj/pwAtCOv/cAEjCOj/qAFHCM7/xwEpCM7/Af5gCOj/CP9gCOj/kv90COj/mgBkCOv/I/6fCOz/' +
      '8/6bCNL/iwChCOT/KP7NCND/YP7RCOn/y/69COH/sv/MCOb/mP7RCOj/VgAGCeX/dQAVCcr/6P82CdL/IQApCeP/RgAvCdX/lf8X/iEA/v8N/iIAWAAW/j4A' +
      'H/87/iUAigAh/kAAxwA0/j0AzP5q/iAAlP6X/h4AUv7k/iUAtQH1/kEA1gEw/yEAIP5M/yAA+QGN/xwAFf4RACEAJgI1ACMAKv6BACAASQKbAB8AKv65ACAA' +
      'lQJIAR4A5/02AR4AswKtASIAxAIbAiEAYP0+Ah8AQv18AiYAK/2yAiIAxwKoAiEAH/3ZAhQAIv35Av7/Af09A///zgIDAyEA3fwrAyIA3wJfAyAAzPyOAxMA' +
      '5fy5A/T//gLHAyAAjfwjBBQABgMBBCIAePw0BCkAYvxtBB4A8v1uBO3/8v2dBCMABQNbBCIATvyoBBwAcfygBPL/uP2tBCAAaPzgBOj/R/ziBCEAp/3aBCEA' +
      'B/7hBB8A+ALQBB4ARfwSBRwAnP0ZBSEAEf4eBRcALf4cBe//8wIXBR4ARPxMBR4AlP1cBSMA8QJhBRsASPyHBSAAGP68BRcAVfzNBSMAef2/BR8Ah/2SBSIA' +
      'FgKtBR8AGAK+BRIA7ALeBRMAY/z9BSEAaf3vBRkAHv5SBhoA7gHOBfb/IAIJBvb/6gECBvP//AHlBSAATwIEBiAAgfwwBiAASf0pBh4A6wE4BvT/9QE5Bh8A' +
      'TgI7BhEA5AI4Bg0AnfxDBigA2fxfBhsADP1aBhcAEf1rBuj/M/5bBu//7QFyBvb/iQJdBhAAwAJaBgsAFv7NBh8AeP/FBu//8gF7BiIA8wHcBiQAEf4OBx8A' +
      '6QETByMAD/5HByAA3AFGBx4AEf6cBx8AP/9sByAAQP9dB/3/Xf+AByAAuABwBxAAyABcB/z/uwCCByEAyQBRByAAAQF4ByEA0wF2BxUALf+uBxsAeP+XB///' +
      'eP+7B/n/eP+jByIAsQChBwkArQC7ByMAAAHDB+r/OQGxBx8AqwGgByAAxQG3BwUAIP70ByUAGP/QByoAnQDxByQAcQHFBxwArAH3B/X/J/4oCCEABf8GCBsA' +
      'CP8aCAYAkP8FCB8AjgAnCB8AKv5fCBYA7v5vCAMAsP9OCCEAfQBqCA8AYf6TCBYAmP6SCBkAyP5/CBcAr/+cCPf/6P+QCCAAWQB9CCAA5/8KCer/IQDFCA0A' +
      'VwDPCPr/AgAT/loAHv9E/loAnv8c/lgA/gBV/mkAzP5z/loAQwGG/nYAlP6h/lgAfAG8/ngAX/7f/lgANP4r/1gA2gFK/1sAG/58/1sACQLj/1sAFv7Y/1gA' +
      'Hv4dAFwAM/6JAFcAPAKJAFkAM/68AFQAIP7uAFsAkQJHAVgA7P03AVUAmv3CAVoAqQKXAVsAuQLhAVkAXf0vAloAwgJAAlgAMP16AlkADf2uAlkA3vztAk8A' +
      'w/wcA0wAxwL+AlkA2QJtA1oAofyBA1gAs/yLAzMA8QLIA1cA+QIABFgAbfwiBFcA9gJGBFkASvx4BFMAPPyoBFgA5wK6BEcAPPzfBFgAuP3cBFgA8P29BFcA' +
      '/P3eBFcAoP0oBVwACP4zBVcAvQIVBVUA2QIQBT8ASPwwBVgAiAJQBVgArwJNBU0AX/yOBVsAe/2ABVcAFQJ8BVAA/AGVBVgASQJyBU0ALgKLBTYAUgJYBV0A' +
      'hAJ/BUkAygLABSwAbvy6BVQAaP2/BUUAU/3BBWAAGv42BlYA+wGjBTsA8AHPBS8AUwLCBTAAn/z6BVkAOv39BUsAiQIwBicAwwIrBiEA2fxCBj0AEf1CBjQA' +
      '3QFTBlcAGP6fBlgA2wGeBlUAHf7eBloA2gHiBlQAI/4TB1oAKf5IB1gAQP80B1cAQP9DB0AAeP9XB1oAvABDB1YAygAfB1oA6wAzB0MAAgE5B1IAoQFOB08A' +
      'xQE9Bz4AMf56B1QAK/9/B0UAdv9nB0AAef+GBywAoQB/B10AOQFeB1AAcgFlB1EAKf61BzoAW/67B18AB/+bB1cAj/+ZB1gAjwC3B1cAYP78B0oA0P7dB1cA' +
      'sv/rB1UAfQD6B0kAnf4uCEEA3P4qCC0A6P8fCFgAVQAWCFUAX/5mCC0Amv5qCC4AVf8+/pQAsP8n/pAADQAg/o8AdQAt/pAAywBK/pIA4f52/pYAkf66/pIA' +
      'ZP7y/pAAlwH6/qoARP4t/5EAKf6J/5EA2gF4/5QAJf7Z/5EAK/4bAI4ADwI1AJQAOwKuAI8ASv6zAJAAgQJKAZEAMP7xAI4A8v1EAZAAoQK8AZUAjv3hAZIA' +
      'sQIkApEAL/1uApAAwgKoAlYAA/2oAo8ArwK/ApoAw/z0Ao4AuwI6A5AApvw0A5AAj/yfA5EA1ALGA40AxgKRA5IAdPwABI8A3AIFBIsAYPxKBJAA3AJ0BHYA' +
      'Q/ynBJAA8f2jBI8AyQLZBGIAQ/zfBJAAuP3UBJAA1v3GBHYA1v3GBI8ADv7gBJAAU/wZBZAAk/0kBZAAGv4mBZEAhAL3BIkAfwIlBXAAa/xSBY0Aef1MBYoA' +
      'BwJRBZcAPQJGBXMAUQIaBZMAi/1bBVwAJv6fBZEA3wGIBZAAnvygBYsA2Py9BY0AE/15BbMAQv2VBYwA0QG8BYIAuAGyBaAA6QHGBVkArQEXBpUAMv5dBo4A' +
      'xQAkBoUAAAFqBpAAxQF9BnEAuQBxBoEAyACJBm8ArgB2BpEAowGJBogAMf6dBo8A4gCgBnEABAHcBn4APP7YBpAAeP/UBo4AxgDZBmwA1gDeBmoAOAHYBpEA' +
      'nAHrBoIAW/4XB5QAL/8bB4IAQP8OB3EAQP/bBpYAeP8RB4AAygASB2AApgARB5QACgEVB28AOQENB4QAdQEYB4AAcAHYBpEAtgECB20AYv5YB4EAAv88B4sA' +
      'h/8zB44AmABJB5EANQFKB2AAmf5/B4UA0v5PB5UAsf99B48AfgCQB34AmP7eB2AAsP+zB24A6P+rB5EAVQCjB44Ayv84/sgAPAA5/sgAoQBP/sgAAf99/swA' +
      'W/9R/skABQGC/s0Auf6z/s0AVAG9/skAfP73/sgAUf5G/8cAsQEw/7IAxAF7/8kAO/6//8kARP4dAMYA+QE9AMYAZP63AMgAFQKaAMcAOQL3AM0AV/7uAM0A' +
      'J/4lAcgA+/1bAcYAZAJUAcwAewKiAdEAu/27AccAfP0XAsgAjgLvAcsARv1eAscADP2mAskA0/zkAskAtPwXA8gAngJWA8UAoPxxA8oAnwK9A8wAkPzNA8sA' +
      'pQIABMUAf/wfBMcAxQI2BKEAbvxyBMcA8f1sBMEAJ/5qBLgAKf48BM8APf5zBMgAuAJ0BJ8AZPyoBMsAtf2sBMUA1v2LBMwADf6NBK0AJ/61BKwAgwKnBLoA' +
      'ZPzhBMsAQf68BMgAWALWBMQAbvwRBcAAgP38BMgAKgIEBcYAovxQBb8ATv0uBdMAYP1WBaMAX/6yBcgA0wFYBb4AHAIwBaoA2vx2BbgAQP97BcMApwFvBcoA' +
      'M//TBbsAQP+6BbIAev+zBb8AigC5Bc4AxwDBBa4A/gC7Bb0AOAHMBb8AbgHDBb4AkgG+BbMAX/5bBrkAQP9bBqEAeP/sBa8AhgDwBcAAkAD7BbIAyAD2BZQA' +
      'AQH3BagAeP+FBpgAdQGdBpUAlf5hBtAAB/9aBscAs/+2BsIAkgCIBqcANwGjBpcAYP7CBrcAlf6fBtAAB/+gBscAK/+0BrQAQP+jBqEAfQD1BrcAmP7YBsgA' +
      'AP/gBr8AmP4xB6MA0P7hBsoAGf8AB6QAs/8QB70AsP9HB64A6P9IB8gAUgBNB8AAdgBIB7EAHgBTB8kAIAC7B48A6P9T/v8APQBU/v0AIv+K/gABlv9e/gAB' +
      'kgCD/iMBywCD/gMBGAHA/hMBnv77/v0Azv7G/v4AYAH6/v8AdQEt/w0BcP5S/wABX/6g/wEBtAG3/wABXv7Y/wEBY/4kAPoA2gFmAAEBkf63AAgBAALfAAIB' +
      'kP7qAAgBZf4ZAf4AJ/5eAQEBTAJ8Af0A7f2zAQMBYwLzAQQBtv3/AQMBhwJGAuEARP2NAgABgv1BAgABdgLgAvIAkQLLAs4AF/2+Av8A/fzdAgcBzvwcAwUB' +
      'vPxUAwEBegKrA+8AtvyxA/8AqvwABPoAKP4ABP8AXv4EBPoAaAL+A/oApvw5BPkA8v04BOwAYf5ABNsAk/40BPwAcAI7BOsAo/xyBPgAt/1jBP4Am/6RBPUA' +
      'OQJyBAIBcwJwBNwAofyqBPkAdf28BPQAYf66BN0Az/6oBAMBTQKwBOAAofzgBPcAR/3QBAABmP7kBO8A9f7SBAAB/QH2BOsA+QGpBBIBoPwUBeUA2fwlBfEA' +
      '2PziBAYBDf0HBf4AH/0kBe8Az/4uBewADf8hBesAPv8MBfQArQHrBBMB6/5QBeQAF/9xBdYAfP94BdUAsP9SBQABOwF4BeQA6QBWBQABbQEzBQIBsP+mBeMA' +
      '5v90BQIBIAByBQYBWABvBQABhAB7BfEAxgCWBc8AEAGFBd4AdAGDBdUA6P+1BfMAHgC+BfMARgDBBeoA6f/GBtUAYwDYBdsA0v5nBtQAXQCdBs0AJADEBtkA' +
      '0v6jBtQAWgASB8oA6P8SB9IAIgAVB9cAkf+L/jsBBgCA/j8BWQCG/joBIv+9/jsBzgC6/kAB5P7y/jwBHAH3/kABt/4v/z0BPAEu/0cBmf5o/zgBiQFp/xkB' +
      'kf61/0ABhwGm/zEBlP4sADYBpAEzAC8B0f7pADwBoAF3AD0BxQHUADEByf4kAT8B3wEnATcBWv6HAT0BoP5JATwBGQJ9ASsBKv7CATgBKQLBATAB8f0KAjUB' +
      'MgImAjcBvf1GAjEB6f07AkQBfv2mAjwBsv12AkABUQJzAh0BTv29AisBXQLLAg0BRv3kAj0BSAIaAx4BDP0dAz0B6PxWAzMB3vyRAysBYP5+Az4BUAKyAxIB' +
      '2fzlAyABDP3HA0EBKP7CAygBZP7FAx0BmP6rAzEB+gGmA0kBEP0ABDgBrP0WBC8B8v3ZAzUBCP4IBA4BFf85BDkBKAIfBCAB1/w2BBkBEf05BC4BSP04BDQB' +
      'f/0iBDUB3P5rBA8B2vyHBBEBEP2MBBsBTv1zBCIBif1xBBIB7QFkBC0BF/+rBBIBeP+yBDQBjwGnBDoBrf/KBDkBUwHfBDQBLQAVBS4BlwD9BD0B5AAIBTMB' +
      'GQERBSYBiwBIBRABev/G/msBx/+5/nMBIAC8/ncBdAC+/msBPP/2/nQByQD3/nIBBP8u/3UB7AAs/34B1v5o/2wBIAFo/3YBzf62/3QBHQGa/4QBaAG1/1MB' +
      'zv4rAGkBDf/YAGoBeQHEAGEBVwH3AHgBpwEuAVsBJf9IAWwB+v5TAV0B6AGlAVcBmP6YAVoB6P6RAWoBTP+1AYMBXf7zAV0Bqf7RAW0BJ/4qAlcBn/4LAnIB' +
      '7gERAmMBav5CAmwB3wFgAm4BFf5yAl4Bcf5vAm4BFAJ+Ak0B1P2sAlkBKf6wAmYBdf6rAm0Bff0MA1wBuP3pAl4B8f3oAmMBOP7kAmUBmf75AmQB//4pA2sB' +
      '1AEFA2kBEgL2AkcBSP0gA1YBuP0hA2MBAP4aA2EBXf4lA1oB1P5GA1oBEP1YA04BSv1pA2UBgP1YA2kBuP1YA2YBAf5YA1kBJ/58A0YBmP5ZA0wBEP2RA0wB' +
      'hP2eA2cBt/2PA2IB8f2UA1EBy/6+AzwBWf+xA3ABkgGaA3cBR/3nA0sBv/3HA1IBYv8YBF4BzgHyA1QByf89BHIBjgFYBFUBnf94BFUBIwFfBG0B6f/LBEYB' +
      'PgDEBFUBogCuBGABGQGvBFQBkv/3/pMBBAD6/qIBcwD5/pMBZv8z/6QBzP8r/7cBRAAt/7UBkQAw/6UBNP9r/6MBrQBo/68BCP+x/5gBPv+f/68ByQC7/7IB' +
      'Pf/t/7ABCQHg/5gBTQEAAHEBB/8mAI8B5QAlAKoBQP9WAKIBWAF0AG8Bf/+/AKIB5AChAKIBOQGlAIABQf/kAIIB3ADuAKIBWP85AYIBr/89AZ0B6P9JAagB' +
      'pQATAasBJwE5AZEBbQFAAXkB4wB1AaYBqf+qAZwBWwHFAZkBqwG4AXkBUf8UAo4BsP8IAqcBIgEAAq4BkAEjApEBL/9HAooBrf9gAqkB8/6uAnkBzv+eAq8B' +
      'UwFtAqUBpwGGAocBVf8CA4cB/P9VA6UBSwHfAqABoAEcA38BsP+QA40BOwFvA5UBZADGA54BlACHA6cB5ACtA5wBBgDuA44BIgHtA4gBcQHwA3QBsAD0A5QB' +
      'QABfBHkBsgBgBHoBkf9k/78B/v9o/8wBWgBo/8QBev+9/8YBzf+q/9MBMQCu/9UBlQC7/8MBsP/m/9ABdv8tALwB5/8gANIBMQAfANMBjQAiAMUBy/9hAMYB' +
      'sv/bAKoBKgDQALkBegCkALoB6//iALIBRwAcAbIBAACWAa0BewB8AbEBCQAcAroBfQACAr8ByQD7AboBHwBkAr4BewBjAsMB7ABjArsBQwDJArsBtgDEArsB' +
      '+QDrArAB',true);
    const indices=unpack(
      'AAABAAIAAQADAAIABAAFAAAAAAAFAAEABQADAAEAFAAGAAIAFAACAAgAAgAJAAgAAAAGAAsACgALAAcABgAHAAsAAgAGAAAACQACAAMAAwAMAAkAAAALAAQA' +
      'BAALAA4ADQAOAAsADQALAAoAAwAFAA8ADwAMAAMADQAQAA4ADgAQAAQABAARAAUABAAQABEABQARABIABQASAA8AEwA5ABUAEwA4ADkAEwAUADgAFgAUAAgA' +
      'FAAWADgAFgAIABcABgAUABMABgATAAcAGAAHABMAGAATABUAFwAIAAkACQAZABcACgAHABoAGAAaAAcACQAMABsACQAbABkACgAcAA0AGgAcAAoADAAPAB0A' +
      'DAAdABsADQAeABAADQAcAB4AHgAfABAAEgAgAA8AEgARACAAIAARAB8AIAAdAA8AEAAfABEAIQAiAEYAIgAjAEYAIwAkAEYAIwBMACQAIQAnACIAIQAoACcA' +
      'JQAoACEAJQAhACYAIgApACMAIgAnACkAIwApACoAIwAqAEwAKgArAEwAKAAtACcALAAtACgALAAoACUAJwAuACkAJwAtAC4AKQAuAC8AKgApAC8ALwAwACoA' +
      'MAArACoALAAxAC0ALQAyAC4AMQAyAC0AMgAzAC4ALgAzAC8ALwAzADAANAA1AFkANQBRAFkANwA5ADgANgA5ADcANwA4ADoAOwA4ABYAOAA7ADoAOwAWAKsA' +
      'PAAVADkAPAA5ADYAFgAXAKsAFwA9AKsAGAAVAD4APAA+ABUAFwAZAD8AFwA/AD0AGABAABoAPgBAABgAGQAbAEEAGQBBAD8AGgBCABwAQABCABoAQgBDABwA' +
      'QgBAAEMARAAbAB0ARABBABsAQwAeABwAHgBFAB8AHgBDAEUARQAgAB8ARAAgAEUARAAdACAASABJALkARgC5AEkARwBGACQAJABKAEcAIQBGAEkAIQBJACYA' +
      'SwAmAEkASwBJAEgASgAkAEwATABNAEoAJQAmAE4ASwBOACYATAArAE8ATABPAE0AUQBSAFAAUQBTAFIAJQBOACwALABOAFQAKwAwAFUATwArAFUAWABZAFAA' +
      'VgBYAMUAUADFAFgAUABZAFEAUQBaAFMAVABbACwALABbADEAMwAyAFwAMwBcADAAMABcAFUAXQBeAFgAVgBXAF0AVgBdAFgANABZAFgANABYAF4ANQBfAFEA' +
      'WgBRAF8AXwBgAFoAMQBbAGEAMQBhAGIAMQBiADIAMgBiAFwAXQBjAF4ANABeAGQAYwBkAF4ANABlADUANABkAGUANQBlAGYANQBmAF8AZgBgAF8AYwBnAGQA' +
      'ZABnAGgAZABoAGUAZQBoAGYAaQDcANsAaQBrANwAawBsANwAbADdANwAbADeAN0AbABtAN4AaQBqAG4AbgBvAGkAbwBwAGsAaQBvAGsAbABrAHAAbABwAHEA' +
      'bABxAG0AcQByAG0AbgBzAHQAbgB0AG8AbwB1AHAAbwB0AHUAcAB2AHEAcAB1AHYAdgB3AHEAcQB3AHIAeABzAOgAcwB4AHQAdAB4AHkAdAB5AHUAdQB5AHoA' +
      'dQB7AHYAdQB6AHsAdgB7AHwAdgB8AH0AdgB9AHcAeADoAH4AeAB/AHkAeAB+AH8AeQB/AIAAeQCAAHoAegCAAHsAfACBAH0AfgCCAIMAgwCEAH8AgwB/AH4A' +
      'fwCFAIAAfwCEAIUAgACGAHsAgACFAIYAewCGAHwAhgCBAHwAhACHAIUAhwCGAIUAhwCIAIYAjgCPAAcBigAHAY8AjwCQAIoAigCQAIsAkACRAIsAiwCRAIkA' +
      'iQCRAIwAkQCSAIwAjACSAI0AkgAOAY0AkACPAJMAkACUAJEAkACTAJQAkQCUAJUAkQCVAJIAlgCOABQBlgCXAI4AjgCXAI8AjwCXAJMAlQCYAJIAkgCYAA4B' +
      'lwCZAJMAkwCaAJQAkwCZAJoAlACaAJUAlQCaAJsAlQCbAJgAlgAUAZwAnACdAJYAlgCdAJcAlwCdAJkAmQCeAJoAnQCfAJkAnwCeAJkAngCgAJoAoAChAJoA' +
      'mgChAJsAnQCcAKIAnQCiAKMAnQCjAJ8AowCkAJ8AnwCkAJ4ApAClAJ4AngClAKAAqQA6AKYAqQA3ADoAqAA3AKkApwA6ADsApgA6AKcApwA7AC0BNgA3AKoA' +
      'qACqADcAOwCrAC0BqwCsAC0BNgCtADwAqgCtADYAPQCuAKsArgCsAKsAPACvAD4APACtAK8APQA/ALAAPQCwAK4APgCxAEAArwCxAD4AsQCyAEAAswA/AEEA' +
      'swCwAD8AQACyAEMAtABFAEMAsgC0AEMAtABEAEUAswBEALQAswBBAEQARgC1ALkAuAC5ADkBtQA5AbkARwC2ALUARwC1AEYARwC6ALYAtgC6ALcAugC7ALcA' +
      'SAC5ALwAuAC8ALkARwBKALoASgC9ALoAugC9ALsASAC+AEsAvAC+AEgASgBNAL8ASgC/AL0AwADFAEwBxQBDAUwBxQBQAEMBUABSAEMBUgDBAEMBUgDCAMEA' +
      'SwDDAE4ASwC+AMMATQBPAMQAvwBNAMQAUgBTAMIAwgBTAMcATgDIAFQAwwDIAE4ATwBVAMkAyQDKAMQAxABPAMkAVgDFAFcAVwDGAMsAwADGAFcAwABXAMUA' +
      'UwBaAMwAUwDMAMcAyABbAFQAWwDIAM0AzgBcAGIAzgBiAF8BXADOAFUAzgDKAFUAyQBVAMoAVwDPAF0AVwDLAM8AWgBgANAAWgDQAMwAWwDNAGEAYQDNAF8B' +
      'YQBfAWIAYwBdANEAXQDPANEAYABmANAA0ABmANIA0QDTAGMAYwDUAGcAYwDTANQAaADVAGYA1QBoAGcBZgDVANIA1ABnAWcAZwBnAWgA2gDbAGsB2wDWAGsB' +
      '1gDbANwA1gDcANcA1wDcANgA2ADcAN0A2ADdANkA2QDdAN4A3gDfANkA3wDgANkA4QBqANoA4QDaAG4BaQDbANoAaQDaAGoAbQDfAN4AbQDgAN8AbgBqAOMA' +
      '4wBqAOEAbQByAOAAcgDiAOAA4wDlAHMAbgDjAHMAcgB3AOIA4gB3AOYA4gDmAOQA5QDoAHMA5wDoAOUAdwB9AOkAdwDpAOYA5wDqAOgAfgDoAOoAfgDqAIIA' +
      '6gDrAIIAfQCBAOwAfQDsAOkA7QCCAOsA7QDuAIIA7gDvAIIAggDvAIMAhACDAPAAgwDvAPAAhADwAIcAhgCIAPEAhgDxAIEAgQDxAPIAgQDyAOwA7gDzAO8A' +
      '8AD0AIcAhwD0AIgA8QB+AfIA9QD2APMA7wDzAPYA9gD3AO8A7wD3APAA9wD4APAA8AD4APQA+AD5APQAiAD0APkAiAD5APEA+QD6APEA8QD6AH4B/AD9AIIB' +
      '9QCCAf0A9wD+APgA+AD+APkA/gD/APkA+QD/APoA/QABAfUAAQECAfUA9QACAfYAAgEDAfYA9gADAfcAAwEEAfcA9wAEAf4ABAEFAf4A/gAFAf8AAAEHAYoA' +
      'BgEHAQABAAGLAPsAAAGKAIsAiQD8APsAiQD7AIsA/ACMAP0AiQCMAPwA/QCMAAEBBAEIAQUBCQEHAYwBBgGMAQcBjQABAYwAAQGNAAIBAgGNAAoBAgEKAQMB' +
      'CgEEAQMBBAEPAQgBDwELAQgBjgAHAQwBDAEHAQkBjQAOAQoBCgEPAQQBEAEMAQ0BCQENAQwBCgEOAREBEQEPAQoBEgETAQ8BDwETAQsBEAEUAQwBjgAMARQB' +
      'DgGYABUBDgEVAREBEQESAQ8BFgEUARABmACbABUBEgEXARMBFgEYARkBFgEZARQBnAAUARkBmwAaARUBFQEbAREBGwEcAREBEQEcARIBHAEXARIBmwChABoB' +
      'GgEbARUBGQEYAR0BGQEeAZwAHQEeARkBnAAeAaIAoQCgAB8BGgGhAB8BpQAgAaAAIAEfAaAAHwEhARoBHgEiAaIAogAiAaMAowAjAaQAIgEjAaMApAAjAaUA' +
      'IwEgAaUAHwEgASQBpgAmASUBpgAlAakAKAGpACUBpwAnAaYApgAnASYBpwAqAScBqACpACsBKwEpASwBKAEpASsBKAErAakApwAtASoBLQEuASoBqAArAaoA' +
      'KwEvAaoAKwEsAS8BrAAwAS0BMAEuAS0BrQCqADEBqgAvATEBrACuADIBrAAyATABrQAzAa8AMQEzAa0ANAGuALAANAEyAa4ArwAzAbEAsQAzAb0BsQC9AbIA' +
      'NQG0ALIAsgC9ATUBNQGzALQANAGzADUBNAGwALMAtQC2AMEBtgA2AcEBtgA3ATYBOAE5AToBtQA6ATkBtgC3ADsBtgA7ATcBOwG3ADwBOwE8ATcBuAA5AT0B' +
      'OAE9ATkBtwC7AD4BtwA+ATwBPwFAAUEBQAFCAUEBuABGAbwAPQFGAbgAuwC9AEcBPgG7AEcBSAFJAT8BPwFJAUABSQFKAUABQAFKAUIBSwFMAdgBQwHYAUwB' +
      'QwHBAEQBRAHBAE0BRAFNAUUBTQFOAUUBvABPAb4AvABGAU8BvQC/AFABRwG9AFABSAFRAUkBSQFRAUoBwABMAVIBSwFTAVIBSwFSAUwBwgBNAcEAwgBUAU0B' +
      'TQFUAU4BvgBVAcMAvgBPAVUBvwDEAFYBUAG/AFYBwABSAcYAUgFYAcYAUgFTAVgBwgDHAFkBwgBZAVQBVQHIAMMAyABVAVoBxADKAFYBXAFWAcoAXAFXAVYB' +
      'xgBdAcsAxgBYAV0BxwDMAF4BWQHHAF4ByABaAc0AWwFfAc0AzQBaAVsBzgBcAcoAzgBfAVwBXwFbAVwBywBgAc8AywBdAWABzADQAGEBXgHMAGEB0QDPAGIB' +
      'YAFiAc8A0ADSAGMBYwHSAGQBYQHQAGMBYgHTANEA0wBlAdQA0wBiAWUBZgFnAdQAZQFmAdQAZgHVAGcB1QBmAfsB1QD7AWQB1QBkAdIAawHWAAACaAEAAtYA' +
      'aAHWANcAaAHXAGkBaQHXANgA2QBqAdgAaQHYAGoBagHZAGwBbAHZAG0B2gBrAW4B4ABtAdkA4ABvAW0BbQFvAQYCbwFwAQYCbgEHAuEA4ADiAG8B4gDkAG8B' +
      'bwHkAHAB5ABxAXABcgHjAOEA4QAKAnIB5ABzAXEB5QDjAHIBdAHlAHIB5gB1AeQA5AB1AXMBdgHnAOUAdgHlAHQB5gDpAHUB6gDnAHcBdwHnAHYB6QB4AXUB' +
      'dwHrAOoA6QDsAHgB6wB3AXkBeQHtAOsAeAHsAHoBewHtAHkB7ADyAHoBewF9Ae0AewF8AX0B7gDtAPMA7QB9AfMA8gB+AX8B8gB/AXoBgAGBARYCfAEWAoEB' +
      'gQGCAXwBfAGCAX0B9QDzAH0B9QB9AYIBfgH6AIMBfgGDAX8BhAEYAoUBgAGEAQABhAGAARgC+wCBAYAB+wCAAQAB/ACCAYEB/ACBAfsA+gD/AIYBgwH6AIYB' +
      'hgGHAYMBiAEGAYQBhAGFAYgBAAGEAQYB/wCJAYYB/wAFAYkBhgGJAYoBhgGKAYcBiwGMAR0CiAEdAowBBgGIAYwBBQGNAYkBBQEIAY0BiQGNAY4BiQGOAYoB' +
      'CQGMAQ0BiwENAYwBCAELAY0BjgGPAYoBiwGQAQ0BCwGRAY0BjgGNAZEBkQGPAY4BEAENAZABEAGQAZIBCwETAZEBkQGTAY8BEAGSARYBlAEWAZIBEwGVAZEB' +
      'EwEXAZUBFgGUARgBlQGTAZEBlAGWARgBlgGXARgBlwEdARgBlQGYAZMBlwGZAR0BHQGZAR4BGgEhARsBGwGaARwBHAGaARcBFwGaAZsBFwGbAZUBlQGbAZwB' +
      'nAGYAZUBHgGZAZ0BHgGdASIBHwEkASEBIQGeARsBGwGeAZoBnQGfASIBIgGfAaABIgGgASMBJAGhASEBoQGeASEBngGiAZoBmgGjAZsBogGjAZoBowGkAZsB' +
      'mwGkAZwBoAGlASMBIwGlASABpQGmASABpgGnASABIAGnASQBpwGhASQBoQGoAZ4BngGoAaIBqAGpAaIBogGpAaMBqgGsASYBqwGqASYBqwEmAUICJgEnAUIC' +
      'JwGuAUICJQGsAa8BrwGtAbABrAGtAa8BJgGsASUBJwGxAa4BJQGvASgBKAGvASkBrwFJAikBrwGwAUkCJwEqAbIBJwGyAbEBKQGzASwBKQFJArMBKgEuAbQB' +
      'KgG0AbIBLAG1AS8BLAGzAbUBLgEwAbYBLgG2AbQBLwG3ATEBLwG1AbcBuAEwATIBuAG2ATABMQG8ATMBMQG3AbwBvAG9ATMBvAG3AVUCvAFVAr0BvgE1Ab0B' +
      'vQFVAr4BvgE0ATUBuAE0Ab4BuAEyATQBvwHAAVkCuQFZAsABuQHAAcEBuQHBAboBugHBATYBNgHCAboBugHCAbsBwgHDAbsBtQDBAcABtQDAAToBxAE6AcAB' +
      'xAHAAb8BNwHCATYBNwHGAcIBxgHDAcIBOAE6AcQBxAHKATgBxAHFAcoBNwE8AcsBNwHLAcYBxwHMAc0BzQFBAcgBxwHNAcgByAFBAc8ByAHPAckBzwHQAckB' +
      '0QFDAW8CZQJDAUQBQwFlAm8CRAHSAWUCOAHTAT0BOAHKAdMBPAE+AdQBywE8AdQBPwHNAcwB1QHMAc4BQQHNAT8BQgHPAUEBQgHWAc8BzwHWAdABQwHRAdgB' +
      '1wHYAdEB1wHRAdoBRAFFAdIB0gFFAdsBPQHcAUYBPQHTAdwBPgFHAd0B1AE+Ad0BPwHMAUgBSAHMAd8B3gHfAcwB3gHMAdUBQgFKAeABQgHgAdYBSwHYAeEB' +
      '4QHZAeIB1wHZAeEB1wHhAdgBRQFOAeMBRQHjAdsBRgHkAU8BRgHcAeQBRwFQAeUB5QHmAecB5QHnAd0B3QFHAeUBSAHfAekB3wHoAekB3gHoAd8BSAHpAVEB' +
      'SgFRAeoBSgHqAesBSgHrAeABSwHhAVMB4QHsAVMB4QHiAewBTgFUAe0B4wFOAe0BTwHkAVUBVQHkAe4B7wHlAVcB7wHmAeUBUAFWAeUBVgFXAeUB6QHoAfAB' +
      '6QHwAfEB6QHxAVEBUQHxAfIBUQHyAeoB6gHyAesBUwHzAVgBUwHsAfMBVAFZAfQBVAH0Ae0BVQHuAVoBWwFaAe4BXAHvAVcBXAFbAe8BWAH1AV0BWAHzAfUB' +
      'WQFeAfYB9AFZAfYBXQH3AWABXQH1AfcBYQFjAfgBYQH4AZQCYQGUAvYB9gFeAWEBYAH3AWIB9wH5AWIB+wFjAWQB+wH6AZcC+wGXAvgB+wH4AWMBYgH5AWUB' +
      'ZQH6AWYB+QH6AWUBZgH6AfsB/gEAAv8BaAH/AQAC/AH/AWgB/AFoAf0B/QFoAWkBagEBAmkB/QFpAQECagFsAQECAQJsAQICBAIFApwCawEAAgUC/gEFAgAC' +
      'bQECAmwBbQEGAgICAgIGAgMCBgIIAgMCBAKeAgcCbgFrAQcCBAIHAgUCBQIHAmsBBgJwAQgCCAJwAQkC4QAHAgoCBwKeAgoCcAFxAQkCcgEKAgsCCgKgAgsC' +
      'cQFzAQwCcgELAnQBDQJ0AQsCdQEOAnMBDAJzAQ4CDwJ2AXQBDwJ0AQ0CdwF2ARACDwIQAnYBdQF4ARECdQERAg4CdwEQAqYCdwGmAhICeQF3ARICeAF6ARMC' +
      'eAETAhECeQESAnsBewESAhQCegEVAhMCFgKoAqoCFAKoAhYCewEUAnwBfAEUAhYCegF/ARcCegEXAhUCgAEWAhgCGAIWAqoCgwEaAn8BFwJ/ARoCGwKFARgC' +
      'GwIYAhkCgwGHARoCGgKHARwCiAGFAR0CGwIdAoUBhwGKARwCHAKKAR4CHgIfAhwCIAKLAbACHQKwAosBjwEeAooBHgIhAh8CIAKQAYsBIgKSAZABIAIiApAB' +
      'HgIjAiECjwEkAh4CjwGTASQCHgIkAiMCkgElApQBIgIlApIBJQImApQBJgKWAZQBJAInAiMClwGWASgCJgIoApYBkwEpAiQCkwGYASkCJAIpAicCKAIqApcB' +
      'KQIrAicClwEqApkBmQEqAiwCmQEsAp0BnAGkAZgBmAGkASkCKQItAisCLAIuAp0BnQEuAp8BpAEvAikCLwItAikCnwEwAqABoAEwAjECoAEyAqUBoAExAjIC' +
      'owGpATMCowEzAqQBMwI0AqQBpAE0Ai8CMgI1AqUBpQE1AqYBpgE2AqcBNQI2AqYBpwE2AqEBoQE2AjcCoQE3AqgBqAE3AqkBqQE4AjMCOAK+AjMCMwK+AjQC' +
      'NQI5AjYCOQI6AjYCNgI6AjcCOgI7AjcCNwI7AqkBOwI8AqkBqQE8AjgCqgE9AswCPwJBAkACqgFAAkECqwE9AqoBPQKrAT4CPgKrAUICQgJDAj4CqgFBAqwB' +
      'rAFBAq0BRAKtAUECRAJBAj8CQgKuAUUCQgJFAkMCRgKwAa0BRAJGAq0BrgGxAUcCrgFHAkUCRgJIArABSAJJArABsQGyAUoCsQFKAkcCSQJLArMBSAJLAkkC' +
      'sgG0AVACsgFQAkoCtQGzAU4CSwJOArMBtAG2AU8CTwJQArQBTAJRAlMCTAJTArkBTAK5AU0CTQK5AboBugFUAk0CTgK3AbUBtwFOAlUCVgK+AVUCuAFXArYB' +
      'uAG+AVcCVgJXAr4BVwJWAk8CVwJPArYBWAJSAloCUQJSAlgCuQFTAlkCWAJZAlMCWAJTAlECugG7AVQCVAK7AVsCvwFZAlgCvwFYAl4CWAJfAl4CWAJaAl8C' +
      'uwHDAWACuwFgAlsCXAJhAscBXALHAcgByAFdAlwCZQJmAvcCvwFeAsQBxAFeAsUBXgJnAsUBXgJfAmcCwwHGAWgCwwFoAmACaQJiAmoCYQJiAmkCYQJpAscB' +
      'yQFdAsgByQFrAl0CXQJrAmMCawJsAmMCbQJuAgcDZAIHA24CZAJuAm8CZAJvAmUCZQJwAmYCcAJxAmYCxQFyAsoBxQFnAnICxgHLAXMCxgFzAmgCxwFpAswB' +
      'zAFpAs4BdALOAWkCdAJpAmoCyQHQAWsCawLQAXUCdQJsAmsC0QFvAm4C0QFuAtoBdgLaAW4CdgJuAm0C0gFwAmUC0gF3AnACcAJ3AnECygF4AtMBygFyAngC' +
      'ywHUAXkCcwLLAXkC1QHOAXoCdAJ6As4B1gF7AtABewJ1AtAB1wF8AtkB1wF2AnwCdgLXAdoB0gHbAX0C0gF9AncC0wF+AtwB0wF4An4C1AHdAYACgALdAecB' +
      'gALnAX8CeQLUAYAC1QGBAt4BegKBAtUB1gHgAYIC1gGCAnsC2QGDAuIB2QF8AoMC2wHjAYQC2wGEAn0C3AF+AuQB5AF+AoUChwLnAeYBhwKGAn8ChwJ/AucB' +
      '3gGIAugBgQKIAt4B6wGJAuAB4AGJAoIC4gGKAuwB4gGDAooC4wHtAYsC4wGLAoQC5AGFAu4BhQKGAu4B7gGGAlsB7wGHAuYB7wFbAYcCWwGGAocC6AGMAvAB' +
      '6AGIAowC8QHwAY0C8AGMAo0C8gHxAY4C8QGNAo4C8gGOAo8C8gGPAokCiQLrAfIB7AGQAvMBigKQAuwB9AGRAu0BiwLtAZEC8wGSAvUB8wGQApIC9AH2AZQC' +
      'lAKTAi0DlAItA5ECkQL0AZQC9QGSAvcB9wGSApUClwKUAvgBlwKWApMClwKTApQC9wGVAvkBlQKWAvoB+gH5AZUC+gGWApcCmAL/AfwB/QEBApkCmQIBApoC' +
      'mwIFAv4B/gEvA5sCmAIvA/4BmAL+Af8BAgIxAwECmgIBAjEDAgIDAjEDmwKcAgUCAwIIAjUDNQMIAp0CnAKfAp4CnAKeAgQCCAIJAp0CCgKeAjoDCgI6A6AC' +
      'CQJxAaECCQKhAp0CogILAqACcQEMAqECogINAgsCDgKjAgwCDAKjAqECDwKkAhACDgIRAqUCDgKlAqMCpAKmAhACpAKnAqYCEgKmAqcCEQITAqUCEgKnAhQC' +
      'FAKnAqgCqQKqAqgCFQIXAkYDGAKqAqkCGAKpAhkCqwIZAqkCFwIaAq0CFwKtAkYDrAIbAqsCqwIbAhkCHAKtAhoCHQIbAqwCHAIfAq0CHwKuAq0CrAKvArAC' +
      'rAKwAh0CIAKwArECrwKxArACrgIhArICHwIhAq4CIAKxAiICsQK0AiICIQIjArMCIQKzArICtQIlAiICtQIiArQCJQK1AiYCJgK1ArYCIwInArcCIwK3ArMC' +
      'twK4ArMCJgK2AigCtgK5AigCKAK5AioCJwIrArcCKgK5AroCKwK7ArcCKgK6AiwCKwItArsCugK8AiwCLAK8Ai4CuwItAr0CLQIvAlkDLQJZA70CLgIwAp8B' +
      'NAK+Ar8CNAK/Ai8CvwLAAi8CLwLAAlkDMQLBAjICMgLBAjUCNQLBAjkCOALHAr4COAI8AscCvgLHAsICMQLDAsECwwLEAjkCwQLDAjkCOQLFAjoCOQLEAsUC' +
      'OgLGAjsCOgLFAsYCOwLGAjwCPALGAscCxALIAsUCxQLIAskCxQLJAsYCywLMAn0DygJ9A8wCzALNAsoCzwLRAssCywLRAswCzAI9As0CzgI9AtICzQI9As4C' +
      '0gLTAs4C1AJAAtEC1ALQAtUCzwLQAtQCzwLUAtECqgHMAtECqgHRAkACPgLSAj0CPgLWAtIC0gLWAtMCPwJAAtQCPwLUAtcC1ALVAtcCPgJDAtgCPgLYAtYC' +
      'PwLZAkQC1wLZAj8CQwJFAtoC2AJDAtoCRALbAkYC2QLbAkQC3ALaAkUCRQJHAtwCRgLgAkgC2wLgAkYC4QJHAkoC4QLcAkcC4gKdA+kC3QKdA+IC3QJMAt4C' +
      '3QLiAkwCTAJNAt8C3gJMAt8C3wJNAuMCSALkAksCSALgAuQC5wJKAlAC5wLmAqAD5wKgA+EC4QJKAucC6gJRAuIC6ALqAukC4gLpAuoCTALiAlECTQLrAuMC' +
      '6wLsAuMCSwLkAk4C5ALlAk4CTgLlAu0C7QLlAlYC5gJWAuUCTwLnAlAC5wJPAlYCVgLmAucCUQLqAlIC8QJSAuoC8QLqAugCTQJUAusCVALsAusCTgLtAlUC' +
      'VgJVAu0C7gLyAvMC7gLzAlwCXAL0Au4C7gL0Au8C9AL1Au8C7wL1AvAC9wKlA/YC9wL4AqUD+QJaAlIC+QJSAvECVAJbAvoCVAL6AuwCXALzAmEC+wJhAvMC' +
      '+wLzAvICXQL0AlwCXQL9AvQC9AL9AvUC/QL+AvUCAANkAvYC/wIAA7gD9gK4AwAD9gJkAvcC9wIBA/gCAQMCA/gCAwNfAloCAwNaAvkCWwJgAgQD+gJbAgQD' +
      'YQL7AmICBQNiAvsCBQP7AvwCXQJjAv0CYwIGA/0C/QIGA/4CZAIAAwcD/wIHAwADZQL3AmQCZgIBA/cCZgIJAwEDAQMJAwIDXwIKA2cCAwMKA18CYAILAwQD' +
      'YAJoAgsDDANqAmICDANiAgUDYwJsAg0DYwINAwYDbQIHAw4DDgMIAw8D/wIIAw4D/wIOAwcDZgJxAhADZgIQAwkDZwIRA3ICZwIKAxEDEgNoAnMCEgMLA2gC' +
      'dAJqAhMDDAMTA2oCbAJ1AhQDbAIUAw0DbQIOA3YCDgMVA3YCDgMPAxUDcQJ3AhYDcQIWAxADcgIXA3gCcgIRAxcDcwJ5AhkDGQN5AoACGQOAAhgDGQMYA88D' +
      'GQPPAxIDEgNzAhkDdAIaA3oCEwMaA3QCdQJ7AhsDdQIbAxQDdgIcA3wCdgIVAxwDfQIdA3cCHQMWA3cCeAIeA34CeAIXAx4DGAOAAn8CGAN/AoYCGAOGAh8D' +
      'egIgA4ECGgMgA3oCewKCAiEDewIhAxsDfAIiA4MCfAIcAyIDfQKEAiMDfQIjAx0DfgIeA4UChQIfA4YCHgMfA4UCIAOIAoECiAIgAyQDJQOCAokCJQMhA4IC' +
      'gwImA4oCgwIiAyYDJwOEAosCJwMjA4QCJAOMAogCjAIpA40CjAIkAykDjQIpA44CjgIpAyoDjgIqA48CJQOPAioDJQOJAo8CigIrA5ACJgMrA4oCKwMmAy4D' +
      'iwKRAi0DLQMsAygDJwMtAygDJwOLAi0DkAIrA5ICKwMuA5UCKwOVApICLgOWApUCLgPhA5YCLAMtA5MCLAOTApYClgLhAywDLwOYAjAD/AEwA5gCMAP8AeMD' +
      '/AHkA+MD/AH9AeQD/QGZAuQDmwI0A5wCMwOcAjQDNAObAi8DMQMDAjIDAwI1AzIDnAI2A58CMwM2A5wCNQOdAjcDngKfAjoDOAM6A58CnQI5AzcDoAI6AzgD' +
      'oAI4AzsDnQKhAjkDoQI8AzkDoAI7A6ICPQMNAqICPQOiAjsDoQKjAj4DPAOhAj4DPwMPAg0CPwMNAj0DDwJAA6QCPwNAAw8CowKlAj4DpAJAA0IDpQJBAz4D' +
      'pAJCA6cCpQITAkEDpwJCA6gCqAJCA0MDEwIVAkQDQQMTAkQDqAJDA6kCRQOpAkMDFQJGA0QDRQNHA6sCRQOrAqkCRgOtAkgDrAKrAkcDrAJLA68CRwNLA6wC' +
      'rQKuAkgDrgJJA0gDSgOvAksDrwJKA7ECsgJMA64CSQOuAkwDTQOxAkoDTQO0ArECsgKzAk4DsgJOA0wDswJPA04DUANRA7UCtQJRA7YCswK4Ak8DuAJSA08D' +
      'tgJRA1MDtgJUA7kCtgJTA1QDuAK3AlIDugK5AlQDtwJVA1IDVANWA7oCtwK7AlUDVgO8AroCuwK9AlcDuwJXA1UDLgK8AlgDvQJZA1cDWANaAy4CWQNcA1sD' +
      'wAJcA1kDWQNbA1cDWgNdAy4CLgJdAzACMAJdA14DvgJfA78CvgLCAl8DvwJgA8ACvwJfA2ADYANhA8ACwAJhA2IDwAJiA1wDXANiA1sDMAJeA2MDMAJjAzEC' +
      'MQJjA8MCwgLHAmUDxwJkA2UDZQNmA8ICXwPCAmYDZgNnA18DXwNnA2ADYANoA2EDYANnA2gDYQNoA2IDYgNoA2kDawNsA2oDawNtA2wDbQNuA2wDYwNvA8MC' +
      'wwJwA8QCwwJvA3ADxAJwA8gCxgLJAnEDxwLGAnIDxgJxA3IDcgNkA8cCZQNzA2YDZgNzA3QDZgN0A2cDZwPKAmgDZwN0A8oCaAPKAmkDaQN1A2IDdgNrA2oD' +
      'bQNrA3cDdwN4A20DyAJ5A8kCyQJ5A3oDyQJ6A3sDewNxA8kCfAN9A3QDfANzAygEdANzA3wDygJ0A30DygLNAmkDaQPNAnUDfgMgBCwEdgMgBH4DawN+A38D' +
      'fgNrA3YDawOAA3cDawN/A4ADdwOAA4EDdwOBA3gDywJ9A3wDywJ8A88CggPPAnwDggN8AygEdQPNAs4CzgKDA3UDfgMsBIQDhAOFA34DfgOFA38DhQOGA38D' +
      'fwOGA4ADhgOBA4ADhwPQAs8ChwPPAoID0wKIA84CzgKIA4MD0AKJA9UChwOJA9AC0wLWAooD0wKKA4gD1QKNA9cC1QKJA40D1gLYAo4DigPWAo4D1wKQA9kC' +
      '1wKNA5AD2ALaApEDjgPYApEDlAPdAosDkgOUA5MDiwOTA5QDiwPeAowDiwPdAt4CjAPeAo8DjwPeAt8C3wKVA48D2QKWA9sCkAOWA9kClgOXA9sC3AKYA9oC' +
      'mANiBJkDmAOZA5EDkQPaApgD3QKUA50DnAOdA5QDnAOUA5ID3wKeA5UD2wKXA+ACoAOfA2IE3ALhApgDmAPhAqADoANiBJgDmgOhA6IDogOjA5oDmgOjA5sD' +
      'owOkA5sDpQNnBF8EpgPpAp0DnAOmA50D3wLjAp4DngPjAqcD4AKXA+QC5AKfA+UClwOfA+QCnwPmAuUCnwOgA+YCqAOhA2sEogPuAu8CoQPuAqIDogPvAqMD' +
      'owOpA6QDqgNtBHUEXgRtBKoDXgSqA/YCXgT2AqUDpQOrA2cEqwOsA2cE6ALpAq0DpgOtA+kC4wLsAq4D4wKuA6cD7gKhA/ICqAPyAqED7wLwAqMDowPwArAD' +
      'owOwA6kDsQOqA3UEqwOyA6wD6AKzA/ECrQOzA+gCrgPsArQDtQOvA7YDqAOvA7UDqAO1A/IC8AL1ArcD8AK3A7ADsQO4A6oD9gKqA7gD+AKrA6UD+AK6A6sD' +
      'qwO6A7ID8QK7A/kCswO7A/EC7AL6ArwDtAPsArwD8gK1A/sC+wK1A/wCvQP8ArUDvQO1A7YD9QL+Ar4D9QK+A7cD/wK4A78DvwO5A8ADsQO5A78DsQO/A7gD' +
      '+AICA8ED+ALBA7oDuwPHA/kC+QLHAwMD+gIEA8IDvAP6AsIDBQP8AsMDwwP8Ar0D/gIGA8QD/gLEA74D/wK/AwgDvwPFAwgDvwPAA8UDCQPGAwIDAgPGA8ED' +
      'AwPHAwoDyAMEAwsDwgMEA8gDBQPJAwwDwwPJAwUDBgMNA8oDxAMGA8oDCAPLAw8DCAPFA8sDCQMQA8wDCQPMA8YDCgPNAxEDCgPHA80DEgPPAwsDzwPOA5cE' +
      'zwOXBMgDyAMLA88DDAPQAxMDyQPQAwwDDQMUA9EDygMNA9EDDwPSAxUDDwPLA9IDEAMWA9MDEAPTA8wDEQPNAxcD1AMeAxcDFwPNA9QD1AMfAx4DHwPUA50E' +
      'zgPPAxgDzgMYAx8DHwOdBM4DEwPVAxoDEwPQA9UDFAMbA9YDFAPWA9EDFQPXAxwDFQPSA9cDFgMdA9gDFgPYA9MDGgPZAyADGgPVA9kD2wMbAyED2wPWAxsD' +
      'HAPcAyIDHAPXA9wD3QMdAyMD3QPYAx0DIAPZAyQDJAPZAykDKQPZA98D2gMqAykDKQPfA9oDIQMlA9sDJQMqA9sD2gPbAyoDIgPcAyYD3APgAyYDIwMnA90D' +
      'JwMoA90D4gPdAygD4gPeA90DJgPgAy4D4APhAy4D4gMoAywDLAPhA+IDLwPmAzQDLwMwA+YDMAPnA+YD4wPnAzAD5AOZAuUDmQLoA+UDmQKaAugDMQPpA5oC' +
      'mgLpA+gDMQMyA+kDMwM0A+oD5gPqAzQDNQPrAzID7AM2A+oD6gM2AzMDNQM3A+sDOAOfAuwD7AOfAjYDOAPtAzsDOQM8A+4D7wM7A+0D7gM8A/AD7wM9AzsD' +
      'PgPwAzwDPgPxA/AD8gNCA0ADPgNBA/EDQQPzA/EDQgO8BEMDQgPyA7wERAPzA0EDRQNDA/QD9ANDA7wERANGA/UDRAP1A/MD9AP2A0cD9ANHA0UDRgNIA/UD' +
      '9wNHA/YDSAP4A/UD9wNLA0cDSANJA/gDSgNLA/kD9wP5A0sDSQP6A/gDSgP5A/sDTAP6A0kDTQNKA/sD+wP8A00DTANOA/oDTQP9A7QC/AP9A00DTgP+A/oD' +
      'tAL9A7UCTgNPA/4D/QPHBFAD/QNQA7UCTwMABP4DUAP/A1EDTwNSAwAE/wMBBFEDAQRTA1EDUgMCBAAEAQTVBFMDUgMDBAIEUwPVBAQEUwMEBFQDUgNVAwME' +
      'VAMFBFYDBAQFBFQDVgMGBLwCVgMFBAYEVQNXAwMEBgQHBLwCvAIHBFgDVwMIBAMEWAMHBAsEWAMLBFoDVwNbAwgECQQMBGoDWgMOBA8ECwQOBFoDWgMPBF0D' +
      'YgMQBFsDWwMQBAgEDATyBBEEDAQRBGoDagNsAwkECQRuAwoECQRsA24DCgRuAxIECgQSBA0EDwQOBBMEEwQUBA8EDwQUBF0DFAReA10DYgMVBBAEagMRBCAE' +
      'FgQgBBEEFgQRBPIEbQMXBG4DEgRuAxcEFwQYBBIEGQQaBBMEEwQaBBQEGgQbBBQEFAQbBF4DXgMbBBwEXgMcBGMDYwMdBG8DYwMcBB0EZANyAx4EZAMeBGUD' +
      'ZQMeBHMDYgN1AxUEFQR1AyoEFgQfBCAEagMgBHYDbQN4AxcEFwR4AxgEGQQhBBoEHQQiBG8DbwMiBHADcAMjBMgCyAIjBHkDeQMkBHoDcQMlBHIDcQN7AyUE' +
      'cgMlBCYEcgMmBCcEcgMnBB4EHgQoBHMDHgQpBCgEKwQsBCAEHwQrBCAEeAOBAy0EeAMtBBgELgQhBBkEcAMiBC8EcAMvBDAEcAMwBCMEIwQwBDEEIwQxBHkD' +
      'JAQyBHoDegMyBDMEegMzBHsDewM0BCUEMwQ0BHsDJQQ1BCYEJQQ0BDUEJgQ1BDYEJgQ2BCcEggMoBDcEKQQ3BCgEdQODAzgEdQM4BCoEKwQ5BCwEhAMsBDkE' +
      'gQOGAzoEOgQtBIEDLgQ7BCEEPAQyBD0EMwQyBDwENARJBD4EPARJBDQEPAQ0BDMENAQ/BDUENAQ+BD8ENQQ/BDYEQARBBDYEggNCBIcDQgQ3BEMENwRCBIID' +
      'gwOIA0QEOASDA0QEOQRFBIQDhANGBIUDhANFBEYEhQNHBIYDhQNGBEcEhgNHBDoESAQ9BCgFPAQ9BEgESARJBDwENgQ/BEAEQgRDBEoEQgRKBIcDhwNKBIkD' +
      'iAOKA0sERASIA0sELgRUBEwETAQ7BC4EOwRNBA8FTgRPBC8EMAQvBE8ESASTA0kEiwM+BEkEiwNJBJMDjAM/BD4EjAM+BIsDPwSPA0AEjAOPAz8EQASPA1AE' +
      'QARQBEEEiQNRBI0DiQNKBFEEigOOA1IEUgRTBEsESwSKA1IETARVBDsEVQRWBDsEOwRWBE0EWAQoBTAFSAQoBVgESARYBJMDjwNZBFAEjQNaBJADUQRaBI0D' +
      'WgRRBFsEjgORA1IEUgSRA5kDUgSZA1wEXARTBFIETAShA5oDVAShA0wETASaA1UEVQRdBFYEXQRkBFYEXgQmBWYETgQmBV4EXgRfBE4ETgRfBE8EXwRgBE8E' +
      'TwRgBFcEkgOTA1gEWAQwBTgFjwOVA2EEjwNhBFkEkANaBJYDWgRbBJYDlgNbBJcDlwNbBDIFlwMyBZ8DnwMyBWIEXARiBDIFYgRcBJkDawShA1QEVARjBGsE' +
      'mwNVBJoDmwNdBFUEZQRtBGYEXgRmBG0EXwRnBGAEZwRoBGAEkgNYBJwDWAQ+BZwDWAQ4BT4FngNpBJUDaQRhBJUDagRrBGMEmwOkA10EXQSkA2wEXQRsBGQE' +
      'ZQQ1BW4EpQNfBF4EZwRvBGgEbwRwBGgEnANxBKYDnAM+BXEEngOnA3IEngNyBGkEqANrBGoEpAOpA2wEdAR1BG0EdARuBHYEZQRuBHQEZQR0BG0EZwSsA3cE' +
      'bwRnBHcEdwR4BG8EbwR4BHAEpgN5BK0DpgNxBHkEpwOuA3oEcgSnA3oEqANzBK8DcwR7BK8DagRzBKgDqQOwA3wEqQN8BGwEsQN1BHQEdAR2BH0ErAOyA34E' +
      'rAN+BHcErQN/BLMDfwR5BIAErQN5BH8ErgO0A4EEegSuA4EEggS2A68DggSvA3sEtwODBLADgwR8BLADsQN0BLkDdASEBLkDdAR9BIQEugOFBLIDhQR+BLID' +
      'swOGBLsDfwSABIYEfwSGBLMDtAO8A4cEhwSIBIEEgQS0A4cEvQO2A4kEiQS2A4IEtwO+A4oEtwOKBIMEuQOLBMADuQOEBIsEugPBA4wEugOMBIUExwO7A40E' +
      'uwOGBI0EvAPCA4cEhwTCA5cEhwSXBI4EjgSIBIcEvQOPBMMDvQOJBI8ExAOQBL4DvgOQBIoEwAORBMUDwAOLBJEEwQPGA5IEwQOSBIwEjQSTBMcDkwSNBJQE' +
      'lgSVBF0FlgRdBY4EwgPIA5cElgSOBJcEwwOYBMkDwwOPBJgExAPKA5kEmQSaBJAEkATEA5kExQObBMsDxQORBJsExgPMA5wExgOcBJIExwOTBM0DkwSUBM0D' +
      'zQOUBNQD1AOUBJ0ElASVBJ0ElgSXBM4DlgTOA50EnQSVBJYE0APJA54EyQOYBJ4EygPRA6AEoASfBJoEmQSgBJoEmQTKA6AEywOhBNIDywObBKEEzAPTA6IE' +
      'zAOiBJwE0AOjBNUDngSjBNADowSeBKQEnwSgBNYD0QPWA6AE0gOmBNcD0gOhBKYEpwTTA9gDpwSiBNMD1QOjBNkDowTfA9kDowSkBN8DpQTaA98D3wOkBKUE' +
      '1gPbA58E2wPaA58E2gOlBJ8E1wOoBNwD1wOmBKgE2APdA6cE3QPeA6cEqgSnBN4D3AOoBOADqASpBOED4QPgA6gE4gPhA94DqQSqBOEDqgTeA+ED4wOsBOcD' +
      'qwTnA6wE5AOsBOMD5APlA6wE5gOrBK0E5gPnA6sE6QMyA64ErwSyBOoDrQSvBOoDrQTqA+YD6wOwBDIDrgQyA7AE6wOxBLAE7APqA7IEsgS0BOwD6wM3A7EE' +
      'NwOzBLEEOAPsA7QENwM5A7UEswQ3A7UE7QO0BLYEtATtAzgDOQPuA7UE7wPtA7YE8AO4BO4D7wO3BD0DtgS3BO8DPQO5BD8DtwS5BD0DPwO6BEADuQS6BD8D' +
      '8APxA7sEuATwA7sEQAO6BPIDugS9BPID8QPzA7sEvATyA70E8wO+BLsE9AO8BL8E9QO+BPMD9gO/BMAEvwT2A/QD9QPBBL4E9wP2A8AE9QP4A8EEwgT3A8AE' +
      'wwTBBPgDwgT5A/cD+AP6A8MExAT7A/kDwwT6A8UExATGBPsDxgT8A/sD/QP8A8cE/APKBMcE/APGBMoE+gP+A8gExQT6A8gEyQTHBMoE/gPLBMgEUAPHBM0E' +
      'zATNBMcEzATHBMkE/gMABMsEUAPNBP8DzgTNBMwEzwTLBAAEzgTRBNAE/wPNBAEEAQTNBNIE0ATSBM0E0ATNBM4EAAQCBM8E0wTUBNEE0ATRBNQEAQTSBNUE' +
      '1ATSBNAEAgQDBNYEAgTWBM8E1wTTBJEF0wTYBNQE2ATZBNQE1ATZBNIE0gTZBNUEAwTaBNYE1wTbBNME2wTcBNME0wTcBNgE2ATcBN0E2ATdBNkE3QTeBNkE' +
      '2QTeBNUE1QTeBAQEAwTfBNoE4AThBOIE1wTiBOEE4QTbBNcE2wTjBNwE4wTkBNwE3ATkBN0E5ATlBN0E3QTlBN4E3gSXBQQEBASXBQUEBQSXBQYE4QQMBAkE' +
      '4AQMBOEE4QTmBNsE4QQJBOYE2wTmBOME4wTnBOQEBgToBAcEBgSXBegEAwQIBN8E3wQIBO0E6QSbBZ0F4ASbBekE4ATpBAwECgTmBAkECgTqBOYE4wTmBOoE' +
      '6gTrBOME4wTrBOcE6ATsBAcE7AQLBAcEDATpBPIE7gTyBOkE7gTpBJ0FCgQNBOoEDQTvBOoE6gTvBOsECwTwBA4ECwSlBfAE7ASlBQsEEAT1BAgE9QTtBAgE' +
      '7gTxBPIEDQQSBPMEDQTzBO8E8AT0BA4EEwQOBPQEEAQVBPUEFgTyBPYE8QT2BPIEEgQYBPcEEgT3BPMEEwT0BBkEFQQqBAIFFQQCBfUEFgT4BB8E9gT4BBYE' +
      'GAT5BPcE+gT7BPQE8ASlBfoE8AT6BPQEGgT8BBsEGgQhBPwEGwT9BBwEGwT8BP0EHQQcBP4E/QT+BBwEHQT/BCIEHQT+BP8EHgQnBAAFHgQBBSkEHgQABQEF' +
      'HwQDBSsEHwT4BAMFGAQtBAQF+QQYBAQF+gSlBcQFIQQ7BPwE/QT8BAUFBQUGBf0E/QQGBf4E/wQHBSIE/wQIBQcF/wQGBQgF/gQGBf8EIgQHBS8EeQMJBSQE' +
      'eQMxBAkFJAQJBTIEJwQ2BAoFJwQKBQAFKQQBBTcECgUBBQAFKgQ4BAsFKgQLBQIFKwQMBTkEAwUMBSsELQQ6BA0FDQU6BA4FBAUtBA0FGQT0BC4ELgT0BPsE' +
      'OwQPBfwE/AQPBQUFBQUQBQYFCAURBQcFCAUQBREFCAUGBRAFMAQSBTEEMQQSBRMFMQQTBQkFEwUUBQkFCQUUBTIEFAU9BDIENgRBBBUFNgQVBQoFNwQWBUME' +
      'FQUWBQoFCgUWBQEFAQUWBTcEOAREBBcFFwUYBQsFCwU4BBcFOQQZBUUEOQQMBRkFRQQZBUYERwQaBToERwTDBRoFGgUOBToEBwUmBS8EGwUUBRMFFAUcBT0E' +
      'HAUoBT0EQQQdBRUFHQUeBRUFFQUeBRYFSgRDBB8FQwQWBR8FRARLBBcFFwVLBCAFFwUgBRgFRgQZBSEFRgQhBcMFRwRGBMMFIgVUBPsEIgXEBSMF+gTEBSIF' +
      '+gQiBfsELgT7BFQEDwVNBCQFBQUPBSQFJAUlBQUFBQUlBRAFEQUmBQcFEQUQBckFTgQvBCYFMARXBBIFMARPBFcEEgVXBBsFEgUbBRMFJwUoBRwFGwUnBRQF' +
      'FAUnBRwFQQRQBB0FHQVQBCkFSgQqBVEEHwUqBUoEKgUrBVEEKgUfBSsFIAVLBFMEIAUsBccFVAQiBWMELQVjBCIFLQUiBSMFVgQkBU0EEQXJBS4FEQUuBSYF' +
      'GwVXBC8FJwUwBSgFLwUnBRsFWQQxBVAEMQUpBVAEUQQrBVsEWwQsBTIFKwUsBVsEXAQsBVMEXAQyBSwFIAVTBCwFVgRkBDMFVgQzBSQFMwU0BSQFJAU0BSUF' +
      'LgVmBCYFLgU1BWYELgU0BTUFLgXJBTQFVwQ2BS8FYAQ2BVcENwU4BTAFLwU2BTcFLwU3BScFJwU3BTAFWQRhBDkFWQQ5BTEFLQU6BWMEZAQ7BTMFOwU8BTMF' +
      'MwU8BTQFZQRmBDUFNQU0BTwFYARoBDYFPQU+BTgFPQU/BT4FNgVoBD0FaAQ/BT0FNgU9BTcFNwU9BTgFYQRpBEAFYQRABTkFYwQ6BWoEOgVBBWoEZARsBEIF' +
      'ZARCBTsFOwVCBUMFQgVEBUMFOwVDBTwFQwVuBDUFQwU1BTwFaARwBEUFaARFBT8FRQVGBT8FPwVGBT4FPgVGBXEEaQRyBEcFaQRHBUAFagROBXMEagRBBU4F' +
      'QgVsBEgFQwVEBUkFRAVKBUkFSQV2BG4ESQVuBEMFcAR4BEsFeAR3BEsFSwV3BEwFSwVMBUUFRQVwBEsFeQRxBE0FcQRGBU0FcgR6BFcFcgRXBUcFcwROBXsE' +
      'bAR8BE8FSAVsBE8FSQVKBVAFdgRQBX0ESQVQBXYEdwR+BFEFUQV+BFIFUQVSBVMFUQVTBUwFTAV3BFEFeQRUBYAETQXgBXkE4AVUBXkEVAXgBVUFegSBBFYF' +
      'VgVXBXoEggR7BFgFewROBVgFfASDBFkFfARZBU8FfQRaBYQEfQRQBVoFfgSFBFIFUgWFBFsFUgVbBVMFgARUBYYEVAVVBYYEXgWBBIgEXgVdBegFVgVeBegF' +
      'XgVWBYEEggRfBYkEggRYBV8FgwSKBGAFgwRgBVkFhARhBYsEhARaBWEFhQSMBGIFhQRiBVsFhgRVBY0EXAWUBI0EVQVcBY0ElARcBV0FjgReBYgEXgWOBF0F' +
      'iQRjBY8EiQRfBWMFZAVgBZAEkARgBYoEiwRhBZEEjASSBGUFjARlBWIFlARdBZUEjwRmBZgEYwVmBY8EZgVjBWcFkASaBGQFaAVkBZoEkQRpBZsEkQRhBWkF' +
      'ZQWSBJwEmARmBZ4EZgWkBJ4EZgVnBaQEpARnBWoFpARqBaUEaAWaBJ8EaAWfBKUEpQRqBWgFmwRpBaEEoQRpBfgFbAWcBKIEbAVrBfoFZQVsBfoFZQWcBGwF' +
      'oQRtBaYEoQT4BW0FbQX4BW4FbwVuBWsFpwRsBaIEpwSqBGwFbwVsBaoEbwVrBWwFpgRtBagEbQVuBakEqQSoBG0FqgSpBG8FqQRuBW8FrARxBasEqwRxBXAF' +
      '5QNyBawErARyBXEFrQRwBXMFrQSrBHAF5QN0BXIF5QPoA3QF6AN1BXQF6APpA3UF6QOuBHUFrwR2BbIEdgV3BbIEcwV2Ba8EcwWvBK0EsgR3BbQEdwV4BbQE' +
      'swS1BHkFtAR7BbYEtAR4BXsFtQTuA3oFtQR6BXkFuAR8Be4D7gN8BXoFewW3BLYEuQR9BboEuAS7BH4FfAW4BH4FugR/Bb0EfQV/BboEuwSABX4FvAS9BIEF' +
      'vQR/BYEFuwS+BIAFvASBBb8EvwSDBcAEvgTBBIIFvgSCBYAFwgTABIMFwQTDBIQFwQSEBYIFxAT5A8IEwwTFBIUFhAXDBIUFxASGBcYEhwXGBIYFiQWFBcUE' +
      'iAXKBMYEhwWIBcYExQTIBIkFyQTKBIoFyQSKBYsFiAWKBcoEywSNBcgEjQWJBcgEigWOBYsFyQSLBcwEzASLBYwFiwWOBYwFzASMBc4EzgSMBdEEywTPBI8F' +
      'ywSPBY0FjAWRBdEEkAWRBYwFkAWMBY4F0wTRBJEFzwTWBJIFjwXPBJIF1wSRBeIEkAWTBeIEkAXiBJEF1gTaBJQF1gSUBZIF2gTfBJkF2gSZBZQF4ATiBJMF' +
      '4ASTBZsFlgWbBZMFlgWTBZUF3gSYBZcF3gTlBJgFlgWaBZsF5ATnBJwF5AScBeUEnAWYBeUElwWYBegE3wTtBKEF3wShBZkFmgWdBZsF5wTrBJ8F5wSfBZwF' +
      '7AToBKAF6ASYBaAF7gSdBaIFmgWeBaIFmgWiBZ0F6wTvBKMF6wSjBZ8F7ASkBaUFoAWkBewE7QT1BKYFpgWhBe0E7gSnBfEEogWnBe4E8wSoBe8EqAWjBe8E' +
      'qQWmBfUE8QSqBfYE8QSnBaoF8wT3BK4F8wSuBagFqQX1BAIF9gSsBfgEqgWsBfYErQX3BPkErQWuBfcEpAWrBaUFqQUCBbEF+ASyBQMF+ASsBbIF+QQEBbMF' +
      'rQX5BLMFqwW0BaUFtAXEBaUFtQWwBbYFtQW2BbcFtQW3BbgFtQW4Ba8FrwWwBbUFsAW5BbYFsAWvBbkFsQVCBjcGAgULBbEFAwWyBQwFsgW6BQwFDQUOBbsF' +
      'DQW7BbMFswUEBQ0FtwW2BRYFtwUWBbwFtwW8Bb0FtwW9BbgFtgW+BRYFtgW5Bb4FvgW5BUEGvwWxBRgFsQW/BUIGsQULBRgFDAXABRkFDAW6BcAFGQXABcEF' +
      'wgXDBcEFwgUaBcMFGgXCBUQGGgVEBrsFGgW7BQ4FFgUeBbwFHgUdBbwFvAUdBcUFvAXFBcoFvAXKBb0FvgUfBRYFvgXGBR8FvgVBBsYFxgVBBscFxwVBBkIG' +
      'vwUYBSAFvwUgBccFxwVCBr8FGQXBBSEFwQXDBSEFtAUjBcQFJQXJBRAFHQUpBcUFxQUpBcoFHwXGBSsFxgXHBSwFLAUrBcYFLQUjBcgFtAXIBSMFKQUxBcsF' +
      'KQXLBcoFyAXMBS0FJQU0BckFMQU5Bc0FMQXNBcsFLQXOBToFzAXOBS0FOQVABc8FOQXPBc0FOgXQBUEFzgXQBToF0QXSBUIF0gXTBUIF0gXTBdEFRQXUBUYF' +
      '1AXVBUYF1AVFBdYF1AXWBdcF1AXXBdUFRgXVBdgF1QXXBdgF2QVABUcF2QXPBUAFQQXQBU4FQgVIBdoF0QVCBdoFRAXbBUoF2wXcBUoFQgXTBd0FQgXdBUQF' +
      '3QXbBUQF2wXdBdwFRQVMBd4F3gVMBd8F3gXfBdYF1gVFBd4FRgXgBU0FRgXYBeAF4AXYBeEF4wVHBVcF2QXjBeIF2QVHBeMFTgXQBeQFTwVZBeoFTwXqBeUF' +
      'TwXlBdoF2gVIBU8FSgXcBVAF3AXsBVAF3AXdBewFTAVTBeYF3wVMBeYF4AXhBVUFVQXhBecF4gXoBecFVgXjBVcFVgXoBeMF6AXiBeMFTgXpBVgF5AXpBU4F' +
      '6wXqBVkFUAXsBVoFUwVbBe0FUwXtBeYFVQXnBVwF5wXoBV0FXQVcBecFWAXuBV8F6QXuBVgF7wXrBWAF7wX0BWYG7wVmBuoF6gXrBe8FYAXrBVkFWgXwBWEF' +
      'WgXsBfAF8QVbBWIF8QXtBVsFXwXuBWMF7gXyBWMF9AXzBWoGYAVkBe8F7wVkBWgF9AXvBWgFYQXwBfUF9QXwBfYF8QViBWUFYwXyBWcF8gXzBWoF8gVqBWcF' +
      'aAVqBfQF8wX0BWoFYQX1BWkF9QX4BWkF9QX2BfgF+AX2BfkF9wX6BfkFZQX6BfEF+gX3BfEF+AX5BW4F+gVrBW4F+QX6BW4FcQX7BXAFcAX7Bf0FcQVyBfsF' +
      'cwX9BfwFcwVwBf0FrgT+BXUFdgX/BXcF/AX/BXYF/AV2BXMFrgSwBAAGrgQABv4FsASxBAAGdwUBBngFAQYDBngF/wUBBncFAAaxBAIGsQSzBAIGAgazBHkF' +
      'eAUEBnsFAwYEBngFegUFBnkFBgZ7BQQGegV8BQUGewUGBrcEfAUHBgUGtwQIBrkEBgYIBrcEuQQJBn0FCAYJBrkEfAV+BQcGfgULBgcGCQZ/BX0FfwUJBgoG' +
      'fgWABQsGfwUMBoEFfwUKBgwGvwSBBQ0GDQaBBQwGvwQPBoMFDQYPBr8EgAWCBQ4GCwaABQ4GwgSDBRAGEAaDBQ8GggWEBREGggURBg4GEQaEBRIGxATCBBMG' +
      'EwbCBBAGhAWFBRIGxAQTBoYFEgaFBRQGhwWGBRUGFQaGBRMGhQWJBYMGhQWDBhQGFgaIBYcFFgaHBRUGigWIBRcGFgYXBogFiQWNBRkGiQUZBoMGigUXBo4F' +
      'GAaOBRcGjQWPBRoGjQUaBhkGjgUcBpAFGAYbBhwGGAYcBo4FlQWTBRsGGwYfBpUFkAUcBpMFGwaTBRwGjwWSBR0GGgaPBR0GHQaSBR4GkgWUBR4GlAWZBSAG' +
      'lAUgBh4GlgWVBSEGHwYhBpUFlgUhBpoFIQYiBpoFIwaZBaEFIwYgBpkFmgUkBp4FmgUiBiQGnwUlBpwFnAUlBiYGnAUmBpgFmAUnBqAFJgYnBpgFngUsBqIF' +
      'ngUkBiwGnwWjBSgGJQafBSgGoAUpBqQFoAUnBikGoQWmBSsGKwYqBpIGIwYrBpIGIwahBSsGogUsBqcFowWoBaIGowWiBigGLgYtBpwGLgacBioGpgWpBSsG' +
      'LgYqBisGpwUvBqoFpwUsBi8GMAaoBa4FqAUwBqIGpAUpBqsFMwY0BjEGMwY1BjYGNgY1Bi0GNgYtBi4GKwapBTcGLgYrBjcGqgU4BqwFLwY4BqoFrQU5Bq4F' +
      'OQY6BjAGMAauBTkGKQY7BqsFPAavBT0GPAY9BqsGPAarBjIGMQY8BjIGPAYxBq8FNAY+Bq8FrwUxBjQGNAYzBj4GMwY2Bj4GLgY3BjYGqQWxBTcGrAU/BrIF' +
      'rAU4Bj8GrQWzBTkGOQazBbsFQAY5BrsFQAY6BjkGqwU7BrQFrwW4BT0GrwU+BrkFPgY2BkEGPgZBBrkFNgY3BkIGNgZCBkEGsgXABboFsgU/BsAFwAU/BkMG' +
      'QAa7BUQGuAW9BT0GPQa9BUUGPQZFBqsGwAVDBsEFQwZEBsIFwgXBBUMGvQXKBUUGtAVGBsgFOwZGBrQFRwZFBsoFRgZIBsgFygXLBUkGSQZHBsoFyAVKBswF' +
      'SAZKBsgFSQbLBc0FzAVLBs4FSgZLBswFTQZMBk4GTwZQBtcFUQZSBtcFUAZRBtcFUQZQBlIGVAbNBc8FVAZTBskGSQZUBskGSQbNBVQGzgVVBtAFzgVLBlUG' +
      'VgZNBtEFTAZNBlYG0QVXBtMFVwZYBtMF0QVNBlcGTQZOBlcGVwZfBlgGVwZOBl8G1gVZBtcFTwbXBVkG1wVSBtgF2AVSBloGUgbOBloGWgbOBlsGUwbiBVsG' +
      'zwXZBVQG2QXiBVQGUwZUBuIF0AVVBlwGXAZVBl0G0QXaBVYGVgbaBeUFVgblBV4G0wVYBt0FWAZfBt0F1gXfBWAG1gVgBlkG2AVaBuEF4QVbBucF4QVaBlsG' +
      '4gXnBVsG0AVcBuQFXAZhBuQFXAZdBmEGZgZeBuoFZgZiBl4GXgblBeoF3QVjBuwF3QVfBmMGZAbfBeYFZAZgBt8F5AVhBukFYQbTBmUGYgZlBtMGZQZiBmYG' +
      '7AVjBvAF8AVjBmcGZAbmBe0F6QVhBmkG6QVpBu4FYQZlBmoGYQZqBmkGZQZmBvQFZQb0BWoG8AVnBvYFZwY/B/YF7QXxBWQG8QX3BWQGaAZkBvcF7gVpBvIF' +
      'aQZqBvMF8wXyBWkG9gU/B/kF9wX5BWgGPwdoBvkF/AX9BWsG/QVsBmsG/QVtBmwG+wVtBv0F+wVuBm0G+wVyBW4GcgV0BW4GdAV1BW8GdAVvBm4GdQX+BW8G' +
      '/AVwBv8F/AVrBnAGAQZxBgMGcQYBBnAGcAYBBv8FcQZyBgMGAgZ5BXMGAwZ0BgQGAwZyBnQGeQUFBuEGeQXhBnMGBgYEBnUGBAZ0BnUG4QYFBnYGBQYHBnYG' +
      'BgZ3BggGdQZ3BgYGBwZ5BnYGCAZ4BgkGdwZ4BggGBwYLBnkGCQZ7BgoGCQZ4BnsGCwZ6BnkGCgZ7BgwGDQYMBn0GDAZ7Bn0GCwZ8BnoGDQZ+Bg8GDQZ9Bn4G' +
      'CwYOBnwGEAYPBoAGDwZ+BoAGDgYRBn8GDgZ/BnwGEQYSBn8GEwYQBoAGfwYSBoEGEwaABoIGEgYUBoEGFQYTBoIGgQYUBoMGFgYVBoQGhAYVBoIGgQaDBoUG' +
      'hgYXBhYGhgYWBoQGhQaDBhkGGAYXBoYGGAaGBogGhQYZBocGGAaIBhsGGQYaBocGiAaJBhsGGgaKBosGGgaLBocGGwaJBh8GGgYdBooGHwaJBowGHQYeBo0G' +
      'igYdBo0GjgYfBowGjQYeBiAGHwaOBiEGjwYBB/sGjQaPBvsGjQYgBo8GIQaQBiIGjgaQBiEGIAYjBo8GjwYjBpIGkgYBB48GIgaTBiQGIgaQBpMGJgYlBpUG' +
      'JQaUBpUGlQaUBpYGlQaWBpEGlQaRBiYGJgaXBicGJgaRBpcGkgabBgcHLAYkBpgGJAaTBpgGJQYoBpkGlAYlBpkGKQYnBpoGlwaaBicGmwaSBioGmwYqBpwG' +
      'mAadBiwGKAaiBp4GKAaeBpkGoAafBhMHoAYTB6EGnAYtBjUGoAacBjUGoAahBpwGmwacBqEGLAadBi8GnQalBi8GngaiBjAGngaoBhAHmgajBikGMgafBjEG' +
      'nwYyBqQGMwagBjUGMwYxBqAGMQafBqAGLwalBjgGngY6BqgGngYwBjoGKQajBjsGqQYyBqsGqQakBjIGOAalBj8GpQZDBj8GpQamBkMGQwanBkQGpganBkMG' +
      'QAaoBjoGQAZEBqgGpwaoBkQGqQasBqoGOwajBq0GrgYlB68GsAarBkUGqQawBqwGqQarBrAGsQazBq4GsQauBrIGsgauBq8GtAasBrAGOwa1BkYGOwatBrUG' +
      'sgavBrYGtgavBrcGtwavBi0HRQZHBrAGRga1BkgGSAa1BrgGugbEBrMGsQa6BrMGsQayBroGtga3BrsGsga2BroGtga7BroGtwYtB7wGvQbIBigHtAa9BigH' +
      'RwZJBrAGsAZJBskGsAbJBr0GvQa0BrAGSAa+BkoGSAa4Br4GvwbBBsAGwAbBBsIGwgbBBrkGwga5BswGugbDBsQGuwa3BsUGuwbFBsMGuga7BsMGtwbGBsUG' +
      'twa8BsYGxga8BscGxwa8BsgGxwbIBr0GSgbKBksGSga+BsoGvwbABkwGvwbLBjgHwAbCBk4GTAbABk4GwgbMBk4GTwbNBlAGzQbDBlAGxAbDBs0GUAbDBlIG' +
      'wwbFBlIGUgbFBs4GxQbGBs4GxwZbBs4GzgbGBscGxwbJBlMGUwZbBscGvQbJBscGSwbKBlUGygY2B88GzwY2B9AGTAZWBr8GVgZeBr8Gywa/Bl4GTgbRBl8G' +
      'TgbMBtEGTwZZBs0G0gbNBlkGygZdBlUGygbPBtMGygbTBl0GzwbQBtMG0wbQBmIGywZeBmIGYgbQBssGXwbRBtQG1AbRBtUG0gZZBmAGYQZdBtMGXwbUBmMG' +
      '1AZnBmMG1AbVBmcG1QY/B2cGYAZkBtIGZAZoBtIG1gbSBmgGaAY/B9YGawZsBtsG2wZsBtcGbAZtBtcG1wZtBtgGbgbYBm0GbgbZBtgGbwbZBm4G2gZwBtsG' +
      'awbbBnAGbwb+BdwGbwbcBtkGAAbcBv4FcAbdBnEGcAbaBt0G3AYABt4GAAYCBt4GcgbdBt8GcQbdBnIGAgZzBt4GdAZyBuAG4AZyBt8GdAbgBnUG4QZ2BuIG' +
      'dQbgBuMGdQbjBncG4gZ2BuUGdgZ5BuUGdwbkBngGdwbjBuQGeAbmBnsGeAbkBuYGeQbnBuUGeQZ6BucGegboBucGewbpBn0GewbmBukGfgZ9BuoG6gZ9BukG' +
      '6AZ6BuwGegZ8BuwG6gbrBn4GfgbrBoAG6wbuBoAG7AZ8Bu0GfAZ/Bu0G7QZ/BvAGgAbuBu8GfwaBBvAGgAbvBoIGgQZaB/AG8QaCBu8GgQaFBloHhAaCBvIG' +
      '8gaCBvEGhQZeB1oHhAbyBoYGhgbyBvMGhgb0BogG8wb0BoYGhQaHBvUGhQb1Bl4HiAb0BvYGiAb2BokG9QaHBosG9gb4BokG9waLBooG9QaLBvcGiQb6BowG' +
      '+Ab6BokG+QaKBo0G9waKBvkGjgaMBvoG+wZtB/kG+QaNBvsGjgb6BvwG/gb/BgAHAQdyB20H+wYBB20HjgYCB5AGjgb8BgIHBAf9BpEGBAeRBgMHBQcGB5EG' +
      'kQb9BgUH/Qb+BgUHBQf+BgYHBgf+BgkH/gYABwkHBwd3B3IHAQeSBgcHBwdyBwEHkAYIB5MGAgcIB5AGlAYDB5YGAweRBpYGkQYGB5cGCgcHB5sGBwcKB3cH' +
      'kwYLB5gGCAcLB5MGlAaZBgMHAweZBgwHlwYGB5oGBgcJB5oGDQebBqEGDQcKB5sGmAYLB50GnQYLBw4HEAcMB54GEAcPBwwHngYMB5kGmgYJBxEHEwefBhIH' +
      'EwcSB3wHEwd8Bw0HDQehBhMHDgelBp0GDgcUB6UGFAcOB38HFAd/B6cGDwcQB6gGDweoBqcGmgYRB6MGEgefBqQGEgekBqoGEgeqBhYHpQYUB6YGpgYUB6cG' +
      'FwcVBxgHGAcVBxkHFQeJBxkHGwcaB5MHGweTBxwHFgcfB5UHHwceB5UHpAapBqoGHwcWB6oGowYRByAHIAcRBykHFwcYByEHGAciByEHGAcZByIHIwcaByQH' +
      'JAcaByUHGgcbByUHHAcmByUHGwccByUHJgccBx0HHweqBqwGowYgB60GIgcnByEHIgcZBycHrgYkByUHJQcmB68GHQceBygHHwesBigHHgcfBygHJwcZBysH' +
      'IwckBywHIwecB5oHJAezBiwHJAeuBrMGHQctB68GrwYmBx0HHQcoBy0HtAYoB6wGrQYuB7UGrQYgBy4HLgcgBy8HIAcpBy8HMQchBzIHMAcqBzEHKgcXBzEH' +
      'FwchBzEHIQcnBzIHIwczB5wHIwcsBzMHtQYuB7gGLgcvBzQHNQc3BzAHMQcyB8EGNQcwBzEHMgcnB7kGMge5BsEGuQYnBysHMwcsB8QGMwefB5wHswbEBiwH' +
      'LQcoB8gGLQfIBrwGuAYuB74GLgc2B74GLgc0BzYHNgc0BzcHvwY4B8EGNQcxBzgHMQfBBjgHuQY5B8wGuQYrBzkHyga+BjYHNgc3B9AG0AY4B8sGNwc1B9AG' +
      'NQc4B9AGzAY5BzoHOgc5BzsHPQfEBs0GPAefBz0HMwc9B58HMwfEBj0HzAY6B9EGOgc7B9EG0QY7B9UG1QY7Bz4HPAfWBj8HPAc/Bz4H0gY9B80G0gbWBj0H' +
      'PAc9B9YG1QY+Bz8H1wZDB9sG1wZAB0MH2AZBB9cG1wZBB0AH2QZBB9gG2wZCB9oGQgfbBkMHQQfZBkQH2QZFB0QH2QbcBkUH3QZCB0gH2gZCB90G3AZGB0UH' +
      '3AbeBkYH3wbdBkcH3QZIB0cHRgfeBkkH3gZzBkkH4AbfBksH3wZHB0sHcwbhBkoHSQdzBkoH4QasB0oH4QbiBqwH4AZMB+MG4AZLB0wHrAfiBk0HTAdOB+MG' +
      '4gblBk0H4wZPB+QGTgdPB+MGTQflBlAH5AZPB+YGTwdRB+YG5QZSB1AH6QbmBlMHUQdTB+YG5QbnBlIH5wboBlIH6QZUB+oG6QZTB1QH6gZVB+sG6gZUB1UH' +
      '6AZWB1IH6AbsBlYH7gbrBlcHVQdXB+sG7AbtBlYH7QZYB1YH7gZZB+8G7gZXB1kH7QbwBlgHWQdcB+8GWAfwBloH8QZcB1sH7wZcB/EG8QZbB/IG8gZbB18H' +
      'XQdaB14H8gZfB/MG8wZfB2AH8wZhB/QG8wZgB2EHXQdeB/UG9AZiB/YGYQdiB/QG9gZiB2QHYwf1BvcGYwfKB8UHXQdjB8UHXQf1BmMH9gZkB/gG+AZlB/oG' +
      '+AZkB2UHYwdoB8oHYwf3BmgHaAf3BvkG+gZlB2kH1AdmB/8G1Af/BmoHZwdrB/8GZgdnB/8GawdnB2wHaAf5Bm0H+gZuB/wG+gZpB24HBAdqB/0GBAdvB2oH' +
      '/gZqB/8G/gb9BmoH/wZrBwAHawdsB3AHcQdtB3IHcwcCB/wG/AZuB3MHbwd0B98HAwdvBwQHAAd1BwkHAAdwB3UHawdwBwAHdwd9B3EHdwdxB3IHAgd4BwgH' +
      'AgdzB3gHAwcMB28HdAdvBwwHdQdwB3oHegdwB3sHcAd2B3sHdwcKBw0HdwcNB3wHfAd9B3cHCAd+BwsHCAd4B34Hfgd4B38Hfwd4B4AHfweAB4EHggeBB3kH' +
      'dAcMBw8Hggd0Bw8Hggd5B3QHegd7B4MHgwd7B4QHhAd7B4UHCwd+Bw4Hfgd/Bw4HggenBn8HfweBB4IHDwenBoIHCQd1BxEHdQd6BxEHhweEB4gHgweEB4cH' +
      'hAeFBxUHhAcVB4gHhQeJBxUHiQeFB4oHlQeNB4YHFgd8BxIHlQeGBxYHhgd8BxYHigeOB4kHjgeKB48HkgeRB+oHkgfqB5MHkwfqB4wHkweMB5QHiweUB4wH' +
      'jQeVB4sHEQd6BykHegeDBykHFQcXB4gHiQeOBxkHjgePB5YHlgePB5cHjweQB5cHlweQB5gHkAeRB5gHGgeaB5gHmAeRBxoHkQeSBxoHGgeSB5MHkweUBxwH' +
      'lAeLBx0HHQccB5QHiweVBx4HHgcdB4sHhweIByoHiAcXByoHmQeWB5cHGgcjB5oHKQeDB5sHhwcqB5sHgweHB5sHmAeaB5wHGQeOBysHlgeZBysHjgeWBysH' +
      'mQeXB50HmAecB50HnQeXB5gHKQebB54HKQeeBy8HKgcwB5sHmwcwB54HLweeBzcHLwc3BzQHMAc3B54HnQecB58HmQegBysHKwegBzkHmQedB6EHmQehB6AH' +
      'nQefB6EHOQegBzsHoAehBz4HoAc+BzsHPAehB58HoQc8Bz4HQweiB0IHQwdAB6IHogdAB6MHQAdBB6MHQQekB6MHQQdEB6QHQgelB0gHQgeiB6UHRAdFB6YH' +
      'RQdGB6YHSAenB0cHSAelB6cHRgdJB6gHSwdHB6kHRwenB6kHSgeqB6gHqAdJB0oHSwepB6sHSgesB6oHTAdLB60HSwerB60HrAdNB64HTAetB04HTgevB08H' +
      'TgetB68HrgewB/cHrgdNB7AHTQdQB7AHTwevB1EHsgewB1AHrwexB1EHswdQB1IHsgdQB7MHUQexB1MHUwe3B1QHtwdTB7QHUwexB7QHtQezB1IHVAe2B1UH' +
      'VAe3B7YHtQdSB7gHUgdWB7gHVQe5B1cHVQe2B7kHuAdWB7oHugdWB1gHVwe7B1kHVwe5B7sHugdYB7wHWQe9B1wHWQe+B70HWQe7B74HWAdaB8EHWAfBB7wH' +
      'XAe/B1sHvwdcB8AHXAe9B8AHwQcMCLwHWwfCB18HWwe/B8IHwQcXCAwIWgddB8EHXQfDB8EHXwfEB2AHXwfCB8QHwQfFBxcIwQfDB8UHYAfGB2EHYAfEB8YH' +
      'wwddB8UHYQfHB2IHYQfGB8cHYgfIB2QHYgfHB8gHygfQBxcIxQfKBxcIZAfIB8sHywfIB8wHzQfTByIIzQciCM4HzgciCMkHzgfJB88HZAfLB2UHywfMB9EH' +
      '1AfNB2YHzQfUB9MHzQfOB2cHZwdmB80HzgfPB2wHzgdsB2cHzwfVB2wHzwcoCNUH1gfKB2gH0AfKB9YHywfXB2UHZQfXB2kHywfYB9cHywfRB9gH2AfRB9kH' +
      'bwfTB2oH0gfTB28HagfTB9QHbAfVB9sH1gfgBy4I1gdoB20H1wfcB2kHaQfcB24H1wfdB9wH1wfYB90H3QfYB94H2AfZB94H2QfaB94H3gfaB98H3wfSB28H' +
      '2gfSB98HbAfbB3AH4AfWB3EHcQfWB20HbgfcB3MH3QfeB3kH3gffB3QH3gd0B3kHcAfbB3YH2wfhB3YH2wfVB+EH4QfVB+IHfQfjBzAIfQcwCOAH4AdxB30H' +
      '3AeAB3MHcweAB3gH3AfdB4EH3AeBB4AH3Qd5B4EHdgfhB3sH4QfiB4UH4QeFB3sHhgflB+MHfQd8B4YHhgfjB30H4gfkB4UH5gc0COcH6QfoB+UH6QflB40H' +
      'jQflB4YHhQfkB4oHMwiPB4oH5AczCIoH5geQB48HMwjmB48H5geRB5AHkQfmB+oH5gfnB+oH6gfoB4wH5wfoB+oHiweMB+kH6AfpB4wHjQeLB+kHogfrB6UH' +
      'ogfsB+sHogejB+wHowftB+wHowfuB+0HowekB+4HpAdEB+4HpgfuB0QHpQfvB6cHpQfrB+8H7gemB/AHpgdGB6gHpgeoB/AHqQenB/EHpwfvB/EHqAfyB/AH' +
      'qAeqB/IHqQfzB6sHqQfxB/MHqgf0B/IHqgesB/QHrQerB/UH8wf1B6sH9wesB64H9Af3B/YH9AesB/cH9wdFCPYHrQf4B68HrQf1B/gH9wewB7IH9weyB0UI' +
      'rwf4B7EHSQhFCLIH+Af5B7EHSQiyB7MHSQizB/oH+gezB/wHsQf9B7QHsQf5B/0H/Qf5B08I/AdUCPsH+wf6B/wHswe1B/wHtAf+B7cHtAf9B/4H/Ae1B/8H' +
      'tQe4B/8HtwcACLYHtwcBCAAItwf+BwEI/gcCCAEI/gf9BwII/Af/B1gItgcDCLkHtgcECAMItgcACAQIAAgBCAQI/we4B7oHuQcFCLsHuQcDCAUIAwgECAYI' +
      '/wcHCFgIBwi6B7wH/we6BwcIBQi+B7sHBQgDCAgIAwgGCAgIvgcKCL0HCgjAB70HvgcFCAoICggFCAsIBQgICAsICQgHCAwIBwi8BwwIwAcNCL8HwAcKCA0I' +
      'DQgKCA4IDggKCA8ICggLCA8IvwcQCMIHwgcQCMQHvwcRCBAIvwcNCBEIEQgNCBIIEggNCBMIDQgOCBMIDggPCBMIEwgPCBQIFAgPCF8IFggJCBcICQgMCBcI' +
      'xAcYCMYHxAcQCBgIEAgRCBkIGQgRCBoIEQgSCBoIEggTCBoIGggTCBsIGwgTCBQIFAhfCBwIHAhfCBUIxgcdCMcHxgceCB0IxgcYCB4IHggYCB8IGAgQCB8I' +
      'HwgQCCAIEAgZCCAIIAgZCCEIGQgaCCEIGwjJByIIIQgbCCIIIQgaCBsIGwgjCMkHGwgUCCMIIwgUCBwIFwjQBxYIHQgkCMcHxwckCMgHHQgeCCQIHggfCCUI' +
      'JQgfCCYIHwggCCYIJgggCCcIIAghCCcIIQgiCCcIyQcjCM8HIwgcCCgIIwgoCM8HHAgVCCkI0AcqCGYIFgjQB2YIyAckCMwHJAgrCMwHJAgeCCsIKwgeCCUI' +
      'JQgmCCwIJwjTBywILAgmCCcIIgjTBycIKAgcCC0IHAgpCC0IzAcrCNEHKwglCNoHLAjSB9oHJQgsCNoH0wfSBywIKAgtCNUHLghuCCoIKgjQBy4I0AfWBy4I' +
      '0QcrCNkH2gfZBysILggwCG4ILgjgBzAI1QctCDEILQgvCDEI1QcxCOIHMQjkB+IHMQgzCOQHMQgvCDMIMwgvCDQILwhwCDQINAhwCDUINQhwCHEINQhxCDYI' +
      'Mgg2CHEIMggwCOMHMgjjBzYINQjnBzQINQjoB+cHNQg2COgHNgjlB+gHNgjjB+UHMwg0COYH6wc3CO8H7Ac3COsH7Ac4CDcIOAjsB+0H7QfuBzkI7Qc5CDgI' +
      '8Ac5CO4H7wc6CPEH7wc3CDoINwg7CDoINwg4CDsIOQg8CDgIOQg9CDwIPQjwB/IHOQjwBz0I8Qc+CPMH8Qc6CD4IPQjyBz8I8gf0Bz8I8wdACPUH8wc+CEAI' +
      'QAg+CEEI9gdCCD8IPwj0B/YHQAhBCEMI9gdECEII9gdFCEQI9QdGCPgH9QdACEYIRghACEMIRghDCEgIRwhECEkIRAhFCEkIRgj5B/gHRghICPkHSwhHCEwI' +
      'RwhJCEwI+QdICE0ITQhICEoISQj6B0wITghLCPsHSwhMCPsH+gf7B0wI+QdNCE8ITQhKCE8ITwhKCFAISgh/CFAIUAh/CFEIUghOCFMITgj7B1MI+wdUCFMI' +
      'UghTCFUI/QdWCAII/QdPCFYITwhQCFYIVghQCIQIUAhRCIQIVQhTCFcIVwhTCFQI/AdYCFQIVAhYCFcIAQgCCAQIBAgCCFkIBAhZCAYIWQgCCFoIAghWCFoI' +
      'VgiECFoIVwhcCFsIVwhYCFwIWAgHCFwIXQgICAYIBghZCF0IWQhaCF4IXAhhCFsIBwgJCFwICAhdCAsIXQhfCAsIXQhZCGAIYAhZCF4IYQhcCGIIXAgJCGII' +
      'CwhfCA8IXwhdCGMIXQhgCGMIXwhjCBUIZQhhCGYIYQhiCGYICQgWCGIIYwhgCGcIZwhgCGQIaAiOCGUIFghmCGIIFQhjCGcIZQhmCCoIFQhnCCkIawiOCGgI' +
      'ZQgqCGgIZwhkCGwIbAhkCGkIaghrCG8IawhoCG0IaAgqCG4IaAhuCG0IKQhnCC8IKQgvCC0IZwhsCC8IaQhqCG8IbwhrCG0IbAhwCC8IbAhpCHAIaQhvCHEI' +
      'aQhxCHAIbwhtCDIIbwgyCHEIMAhtCG4IMAgyCG0IPAg7CDgIOghyCD4IOwhyCDoIOwhzCHIIOwg8CHMIPAh0CHMIPAg9CD8IPAg/CHQIcgh1CD4IdQhBCD4I' +
      'cgh2CHUIcghzCHYIdghzCHcIcwh0CHcIdAg/CHgIdAh4CHcIPwhCCHgIQQh1CEMIdQh2CHkIQwh1CHoIdQh5CHoIeQh2CHsIewh2CHwIdgh3CHwIfAh3CH0I' +
      'dwh4CH0IeAhCCEcIeAhHCH0IRAhHCEIIQwh6CEgIegh5CH4Ifgh5CHsIeghKCEgIegh+CH8Iegh/CEoIfgh7CIAIewh8CIAIgAh8CIEIfAh9CIEIfQhHCEsI' +
      'fQhLCIEIfwh+CIIIfgiACIIIgAiBCIMIgQhSCIMITgiBCEsIgQhOCFIIgghRCH8IggiACIMIggiDCFEIUQiDCIQIgwiFCIQIgwhSCIUIUghVCIUIhAiFCIcI' +
      'hAiHCIYIhQhVCIgIhQiICIcIVQhbCIgIVQhXCFsIhAiGCFoIhgheCFoIhgiHCIoIhgiKCIkIhwiICIsIhwiLCIoIiAhbCIsIWwhhCIsIXgiGCGAIhgiJCGAI' +
      'YAiJCIwIiQiKCIwIigiNCIwIigiLCI0IiwiOCI0IiwhhCGUIiwhlCI4IYAiMCGQIjAiNCGoIjAhpCGQIjAhqCGkIagiNCGsIjghrCI0I',false);
    const normals=[],eps=.0003;
    for(let i=0;i<positions.length;i+=3){
      const [x,y,z]=positions.slice(i,i+3);
      const dx=handField(x+eps,y,z)-handField(x-eps,y,z),dy=handField(x,y+eps,z)-handField(x,y-eps,z),dz=handField(x,y,z+eps)-handField(x,y,z-eps);
      const norm=Math.hypot(dx,dy,dz)||1;normals.push(dx/norm,dy/norm,dz/norm);
    }
    return {positions,normals,indices};
  }
  const sculpt=decodeHandMesh();
  function buildContinuousArm(){
    // Clip the hidden wrist cap, then grow the forearm directly from that
    // same ring of vertices. The hand and arm share the edge, not overlapping
    // surfaces. This prevents a visible collar/seam when sleeves are removed.
    const cut=.008,positions=[],normals=[],indices=[],vertices=new Map(),crossings=new Map(),seamSet=new Set();
    const source=sculpt.positions,sourceN=sculpt.normals;
    function put(x,y,z,nx,ny,nz){const i=positions.length/3;positions.push(x,y,z);normals.push(nx,ny,nz);return i;}
    function keep(i){if(vertices.has(i))return vertices.get(i);const p=i*3,q=put(source[p],source[p+1],source[p+2],sourceN[p],sourceN[p+1],sourceN[p+2]);vertices.set(i,q);return q;}
    function cross(a,b){
      const key=a<b?a+':'+b:b+':'+a;if(crossings.has(key))return crossings.get(key);
      const p=a*3,q=b*3,t=(cut-source[p+1])/(source[q+1]-source[p+1]);
      const nx=lerp(sourceN[p],sourceN[q],t),ny=lerp(sourceN[p+1],sourceN[q+1],t),nz=lerp(sourceN[p+2],sourceN[q+2],t),l=Math.hypot(nx,ny,nz)||1;
      const i=put(lerp(source[p],source[q],t),cut,lerp(source[p+2],source[q+2],t),nx/l,ny/l,nz/l);
      crossings.set(key,i);seamSet.add(i);return i;
    }
    for(let i=0;i<sculpt.indices.length;i+=3){
      const f=sculpt.indices.slice(i,i+3),poly=[];
      for(let j=0;j<3;j++){const a=f[j],b=f[(j+1)%3],inside=source[a*3+1]>=cut,next=source[b*3+1]>=cut;if(inside)poly.push(keep(a));if(inside!==next)poly.push(cross(a,b));}
      for(let j=1;j+1<poly.length;j++)indices.push(poly[0],poly[j],poly[j+1]);
    }
    const handCount=positions.length/3,seamIds=[...seamSet],count=seamIds.length;
    let cx=0,cz=0;for(const i of seamIds){cx+=positions[3*i];cz+=positions[3*i+2];}cx/=count;cz/=count;
    const angle=i=>Math.atan2(positions[3*i]-cx,positions[3*i+2]-cz);
    seamIds.sort((a,b)=>angle(a)-angle(b));
    const profile=[
      [.932,.025,.023,.270,.004],[.955,.028,.026,.268,.0038],[1.01,.031,.030,.255,.002],
      [1.07,.035,.032,.246,0],[1.13,.034,.035,.235,0],[1.19,.039,.037,.219,0],
      [1.27,.043,.039,.193,0],[1.34,.047,.044,.173,0],[1.362,.038,.037,.17,0],[1.382,.005,.005,.166,0]
    ];
    const ys=[.936,.941,.948,.958,.97,.985,1.01,1.04,1.07,1.10,1.13,1.16,1.19,1.23,1.27,1.305,1.34,1.351,1.362,1.370,1.377,1.382];
    let prior=seamIds;
    for(const y of ys){
      const [rx,rz,ox,oz]=smoothProfile(profile,y),u=clamp((y-.932)/.053,0,1),mixWeight=u*u*(3-2*u),row=[];
      const derivStep=.0005,lowY=Math.max(.932,y-derivStep),highY=Math.min(1.382,y+derivStep);
      const p0=smoothProfile(profile,lowY),p1=smoothProfile(profile,highY),deriv=p0.map((v,i)=>(p1[i]-v)/(highY-lowY||1));
      for(const seamId of seamIds){
        const k=seamId*3,a=angle(seamId),sx=Math.sin(a),sz=Math.cos(a),nx=normals[k],ny=normals[k+1],nz=normals[k+2],ng=Math.hypot(nx,nz)||1;
        // Follow the wrist's actual surface derivative, then ease into the
        // established forearm coordinates over the first few centimetres.
        const slope=clamp(ny/ng,-.6,.6),dy=y-.932;
        const x=lerp(positions[k]+slope*(nx/ng)*dy,ox-.27+rx*sx,mixWeight);
        const z=lerp(positions[k+2]+slope*(nz/ng)*dy,oz-.004+rz*sz,mixWeight);
        const ax=sx/rx,az=sz/rz,ay=ax*(deriv[2]+deriv[0]*sx)+az*(deriv[3]+deriv[1]*sz),al=Math.hypot(ax,ay,az)||1;
        const bx=lerp(nx,ax/al,mixWeight),by=lerp(ny,ay/al,mixWeight),bz=lerp(nz,az/al,mixWeight),bl=Math.hypot(bx,by,bz)||1;
        row.push(put(x,.94-y,z,bx/bl,by/bl,bz/bl));
      }
      for(let j=0;j<count;j++){const k=(j+1)%count,a=prior[j],b=prior[k],c=row[j],d=row[k];indices.push(a,c,b,b,c,d);}
      prior=row;
    }
    const tip=put(.166-.27,.94-1.383,0-.004,0,-1,0);
    for(let j=0;j<count;j++)indices.push(prior[j],tip,prior[(j+1)%count]);
    return {positions,normals,indices,handCount};
  }
  const fullArm=buildContinuousArm();
  function handGeometry(side){
    const pos=[],norm=[],index=fullArm.indices.slice();
    // Depth maps to -Y. Mirroring flips X and requires reversed triangle order
    // for the positive side; the CPU rasterizer uses the same outward winding.
    for(let i=0;i<fullArm.positions.length;i+=3){
      pos.push(side*(.27+fullArm.positions[i]),.94-fullArm.positions[i+1],.004+fullArm.positions[i+2]);
      norm.push(side*fullArm.normals[i],-fullArm.normals[i+1],fullArm.normals[i+2]);
    }
    if(side>0)for(let i=0;i<index.length;i+=3){const t=index[i+1];index[i+1]=index[i+2];index[i+2]=t;}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.setIndex(index);g.computeBoundingSphere();return g;
  }
  function addNail(side,d){
    // Thin natural nail plate follows the actual dorsal skin field. This keeps
    // it on the curved final phalanx rather than floating above a finger.
    const b=d.p.at(-1),a=d.p.at(-2),cx=lerp(a[0],b[0],.78),cy=lerp(a[1],b[1],.78);
    const tx=b[0]-a[0],ty=b[1]-a[1],l=Math.hypot(tx,ty),ux=tx/l,uy=ty/l;
    const rx=b[3]*.68,ry=b[3]*1.1;
    const pos=[],index=[],R=2,S=16;
    function point(k,r){
      const phi=k/S*Math.PI*2,x=cx+r*(Math.cos(phi)*rx*uy+Math.sin(phi)*ry*ux),y=cy+r*(-Math.cos(phi)*rx*ux+Math.sin(phi)*ry*uy);
      let lo=lerp(a[2],b[2],.78)-.002,hi=lo+.021;
      if(handField(x,y,lo)>=0){lo-=.006;}
      for(let i=0;i<14;i++){const mid=(lo+hi)/2;if(handField(x,y,mid)<0)lo=mid;else hi=mid;}
      return [side*(.27+x),.94-y,.004+hi+.00020];
    }
    pos.push(...point(0,0));
    for(let r=1;r<=R;r++)for(let k=0;k<S;k++)pos.push(...point(k,r/R));
    function tri(a,b,c){const p=a*3,q=b*3,r=c*3;const cross=(pos[q]-pos[p])*(pos[r+1]-pos[p+1])-(pos[q+1]-pos[p+1])*(pos[r]-pos[p]);if(cross>0)index.push(a,b,c);else index.push(a,c,b);}
    for(let k=0;k<S;k++)tri(0,1+k,1+(k+1)%S);
    for(let r=1;r<R;r++)for(let k=0;k<S;k++){
      const a0=1+(r-1)*S+k,b0=1+(r-1)*S+(k+1)%S,c0=a0+S,d0=b0+S;tri(a0,b0,c0);tri(b0,d0,c0);
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere();
    const q=mesh(g,nails,group,d.name+' natural nail');q.castShadow=false;
  }

  // Anatomically coherent continuous arms in a neutral relaxed A pose.
  for(const s of [-1,1]){
    mesh(handGeometry(s),skin,group,s>0?'Left sculpted hand and arm':'Right sculpted hand and arm');
    for(const d of digitPaths)addNail(s,d);
  }
  // Neck integrated with head and opaque collar.
  loft([[1.345,.043,.039,0,0],[1.377,.045,.040,0,0],[1.41,.039,.038,0,.001],[1.447,.038,.036,0,.004],[1.459,.018,.017,0,.004]],36,30,skin,group,'Neck');

  const headPivot=new T.Group();headPivot.name='Relaxed head tilt';headPivot.position.y=1.49;group.add(headPivot);
  const head=new T.Group();head.name='Expressive face';head.position.y=-1.49;headPivot.add(head);
  const headProfile=[
    [1.423,.005,.005,0,.023],[1.43,.026,.030,0,.022],[1.444,.048,.052,0,.014],
    [1.465,.074,.070,0,.005],[1.49,.092,.084,0,.001],[1.515,.105,.093,0,0],
    [1.54,.111,.096,0,0],[1.565,.113,.096,0,-.001],[1.59,.111,.094,0,-.003],
    [1.62,.106,.090,0,-.005],[1.65,.097,.083,0,-.007],[1.68,.079,.068,0,-.007],
    [1.702,.050,.047,0,-.007],[1.715,.021,.022,0,-.008],[1.719,.001,.001,0,-.008]
  ];
  const headMesh=loft(headProfile,96,126,skin,head,'Sculpted oval head');
  // A tiny smoothly blended nose tip/bridge is sculpted INTO the facial mesh.
  // It is not a separate pointed protrusion; no floating seams or angular wedge.
  function noseBump(x,y){
    return .0068*Math.exp(-((x/.0118)**2)-(((y-1.518)/.0115)**2))
      +.0025*Math.exp(-((x/.016)**2)-(((y-1.541)/.023)**2));
  }
  const hp=headMesh.geometry.getAttribute('position');
  for(let i=0;i<hp.count;i++){const x=hp.getX(i),y=hp.getY(i),z=hp.getZ(i);if(z>.04)hp.setZ(i,z+noseBump(x,y));}
  hp.needsUpdate=true;headMesh.geometry.computeVertexNormals();headMesh.geometry.computeBoundingSphere();
  function faceZ(x,y) {
    const [rx,rz,ox=0,oz=0]=smoothProfile(headProfile,y);return oz+rz*Math.sqrt(Math.max(.01,1-((x-ox)/rx)**2))+noseBump(x,y);
  }
  // Ears with inner folded cartilage, discreetly framed by the hair.
  for(const s of [-1,1]){
    const ear=ellipsoid(s*.112,1.534,-.003,.018,.030,.016,skin,head,'Outer ear');ear.rotation.z=-s*.10;
    ellipsoid(s*.118,1.534,.008,.010,.019,.0065,skinSoft,head,'Inner ear');
    tube([v(s*.117,1.549,.011),v(s*.123,1.538,.014),v(s*.115,1.524,.011)],.0027,skin,head,'Ear fold',12);
  }
  // Subtle nasal contours just under the blended tip. Keep the anime-style nose understated.
  for(const s of [-1,1]){
    const nx=s*.0059,ny=1.5118;
    const n=ellipsoid(nx,ny,faceZ(nx,ny)+.0009,.0018,.0008,.0006,skinSoft,head,'Fine nostril');
    n.rotation.z=s*.15;n.castShadow=false;
  }

  function contour(shape,segments=40) {
    // Shape receives a local 2D x/y domain.
    return shape.getPoints(segments);
  }
  function faceShape(points,cx,cy,parent,material,offset=.003,originX=cx,originY=cy,scale=1,zOverride=null,name='Face detail'){
    const centerZ=faceZ(originX,originY); const pos=[],idx=[];
    const px=points.reduce((a,p)=>a+p.x,0)/points.length,py=points.reduce((a,p)=>a+p.y,0)/points.length;
    const zfun=(x,y)=>zOverride==null?faceZ(x,y)+offset:zOverride;
    pos.push(cx+px*scale-originX,cy+py*scale-originY,zfun(cx+px*scale,cy+py*scale)-centerZ);
    // Remove duplicate final point so triangle fan normals are reliable.
    const pp=points.slice();if(pp[0].distanceTo(pp[pp.length-1])<1e-7)pp.pop();
    for(const p of pp){const x=cx+p.x*scale,y=cy+p.y*scale;pos.push(x-originX,y-originY,zfun(x,y)-centerZ);}
    // Front-facing winding based on shape area.
    const area=pp.reduce((a,p,i)=>{const n=pp[(i+1)%pp.length];return a+p.x*n.y-n.x*p.y},0);
    for(let i=0;i<pp.length;i++){const j=(i+1)%pp.length;idx.push(0,area>0?i+1:j+1,area>0?j+1:i+1)}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
    const q=mesh(geo,material,parent,name);q.castShadow=false;return q;
  }
  function oval(rx,ry,n=40){return Array.from({length:n},(_,i)=>new T.Vector2(rx*Math.cos(i/n*Math.PI*2),ry*Math.sin(i/n*Math.PI*2)))}
  function almond(s){
    const q=new T.Shape();
    // Outer corner is fractionally higher for a friendly, confident adult face.
    q.moveTo(-.028*s,.002);
    q.bezierCurveTo(-.015*s,.0185,.016*s,.019,.029*s,.005);
    q.bezierCurveTo(.014*s,-.014,-.013*s,-.0155,-.028*s,.002);q.closePath();
    return contour(q,28);
  }
  const eyes=[],brows=[];
  for(const s of [-1,1]){
    const ex=s*.048, ey=1.566;
    const eyeG=new T.Group();eyeG.name=s>0?'Left eye':'Right eye';eyeG.position.set(ex,ey,faceZ(ex,ey));head.add(eyeG);
    const outer=almond(s);
    faceShape(outer,ex,ey,eyeG,eyeLine,.0027,ex,ey,1,null,'Almond lash line');
    faceShape(outer,ex,ey-.0011,eyeG,white,.0038,ex,ey,.88,null,'Warm sclera');
    // Iris has dark limbal ring, jewel-tone iris, reflected light and pupil.
    const ix=ex-s*.0017,iy=ey+.0013;
    faceShape(oval(.0151,.0140),ix,iy,eyeG,irisDark,.0050,ex,ey,1,null,'Iris limbal ring');
    faceShape(oval(.0128,.0119),ix,iy,eyeG,iris,.0057,ex,ey,1,null,'Iris colour');
    faceShape(oval(.0066,.0082),ix,iy+.0006,eyeG,pupil,.0066,ex,ey,1,null,'Pupil');
    faceShape(oval(.0040,.0036),ix-.0045,iy+.0048,eyeG,eyeGlint,.0078,ex,ey,1,null,'Eye catchlight');
    faceShape(oval(.0019,.0017),ix+.0044,iy-.0036,eyeG,eyeGlint,.0080,ex,ey,1,null,'Eye reflection');
    eyes.push(eyeG);
    // Eyebrows with gently tapered ends. Their rotation is expression-driven.
    const bx=s*.049,by=1.597;
    const browG=new T.Group();browG.name=s>0?'Left brow':'Right brow';browG.position.set(bx,by,faceZ(bx,by));head.add(browG);
    const b=new T.Shape();
    b.moveTo(-.025*s,-.0016);b.bezierCurveTo(-.014*s,.0048,.007*s,.009,.024*s,.0018);
    b.bezierCurveTo(.027*s,-.001,.011*s,.0038,-.004*s,.001);
    b.bezierCurveTo(-.012*s,-.001,-.02*s,-.003,-.025*s,-.0016);b.closePath();
    faceShape(contour(b,20),bx,by,browG,hairShade,.0037,bx,by,1,null,'Tapered brow');
    brows.push({mesh:browG,sign:s,y:by,x:bx});
  }
  // A soft translucent blush patch is optional detail, never painted on a flat billboard.
  const blushMap=(()=>{
    if(typeof document==='undefined')return null;const c=document.createElement('canvas');c.width=c.height=64;
    const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'rgba(205,109,112,0.48)');g.addColorStop(.55,'rgba(218,133,130,0.20)');g.addColorStop(1,'rgba(218,133,130,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
    const out=new T.CanvasTexture(c);out.colorSpace=T.SRGBColorSpace;return out;
  })();
  if(blushMap){
    const blushMat=m('#ffffff',1,{transparent:true,depthWrite:false,map:blushMap,opacity:.6,side:T.DoubleSide});
    for(const s of [-1,1]){
      const cx=s*.072,cy=1.527,w=.034,h=.017;const positions=[],uv=[],indices=[];
      for(let i=0;i<=8;i++)for(let j=0;j<=12;j++){const x=cx+(j/12-.5)*w,y=cy+(i/8-.5)*h;positions.push(x,y,faceZ(x,y)+.002);uv.push(j/12,i/8)}
      for(let i=0;i<8;i++)for(let j=0;j<12;j++){const a=i*13+j,b=a+1,c=a+13,d=c+1;indices.push(a,b,c,b,d,c)}
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
      const q=mesh(geo,blushMat,head,'Soft cheek tone');q.castShadow=false;
    }
  }
  const mouth=new T.Group();head.add(mouth);
  const mouthGeo=new T.BufferGeometry(), mouthPos=new Float32Array(25*2*3), mouthIdx=[];
  for(let i=0;i<24;i++){const a=2*i;mouthIdx.push(a,a+2,a+1,a+1,a+2,a+3)}
  mouthGeo.setAttribute('position',new T.BufferAttribute(mouthPos,3).setUsage(T.DynamicDrawUsage));mouthGeo.setIndex(mouthIdx);
  const mouthMesh=mesh(mouthGeo,mouthDark,mouth,'Tapered expressive smile');mouthMesh.castShadow=false;mouthMesh.frustumCulled=false;
  let lastMouth=-10;
  function setMouth(expression){
    const xw=.021, baseY=1.484;
    for(let i=0;i<=24;i++){
      const u=i/24*2-1,x=u*xw,y=baseY+expression*.0043*(u*u-.50),width=.00148*Math.pow(Math.max(0,1-u*u),.56)+.00016;
      const k=i*6;mouthPos[k]=x;mouthPos[k+1]=y-width;mouthPos[k+2]=faceZ(x,y-width)+.0028;
      mouthPos[k+3]=x;mouthPos[k+4]=y+width;mouthPos[k+5]=faceZ(x,y+width)+.0028;
    }
    mouthGeo.getAttribute('position').needsUpdate=true;mouthGeo.computeVertexNormals();lastMouth=expression;
  }
  setMouth(.7);
  
  // Scalp follows the sculpted head, with asymmetric part line and long layers at the back.
  function hairSurfacePoint(a,t,offset=0,style="swept"){
      const wa=Math.atan2(Math.sin(a),Math.cos(a)),front=Math.max(0,Math.cos(a)),side=Math.abs(Math.sin(a));
      const sweep=-.024*Math.exp(-(((wa-.49)/.42)**2))+.016*Math.exp(-(((wa+.31)/.25)**2));
      const bang=.0035*Math.sin(wa*7-1.1)*Math.pow(front,1.35);
      let edge=1.477+.139*Math.pow(front,1.92)+.048*side+sweep*(front**.4)+bang;
      if(style==='curly')edge=1.449+.155*Math.pow(front,1.45)+.034*side+.010*Math.sin(wa*5+.4);
      if(style==='wavy')edge-=.013*(1-front)+.004*front-.005*Math.sin(wa*6+.5);
      const phi=t*Math.PI/2;
      const crown=style==='curly'?1.748:1.722;
      const yy=edge+(crown-edge)*Math.cos(phi)+.0015*Math.sin(a)*Math.sin(t*Math.PI);
      const y0=Math.min(1.7188,yy);
      let [rx,rz,,cz]=smoothProfile(headProfile,y0);
      // Quadratic crown profile avoids a flat ring/peg at the hair part.
      if(style==='curly'){
        const amount=1-clamp((t-.39)/.27,0,1);
        rx=lerp(rx,Math.max(rx,.145*Math.sin(phi)),amount);
        rz=lerp(rz,Math.max(rz,.129*Math.sin(phi)),amount);
      }else if(t<.36){
        const amount=1-Math.max(0,(t-.24)/.12);
        rx=lerp(rx,Math.max(rx,.105*Math.sin(phi)),amount);
        rz=lerp(rz,Math.max(rz,.090*Math.sin(phi)),amount);
      }
      let fluting=(.0024*Math.sin((a+.57*(1-t))*12)+.00070*Math.sin((a+.42*(1-t))*27))*Math.sin(t*Math.PI);
      if(style==='curly'){
        const lobes=Math.pow(.5+.5*Math.cos(a*11+3.5*t),1.7)*Math.pow(.5+.5*Math.cos(t*21+a*2),1.5);
        const smallLobes=Math.pow(.5+.5*Math.sin(a*17-t*13),2)*(.5+.5*Math.sin(t*17-a*3));
        fluting=(.0084*lobes+.0034*smallLobes-.0012)*Math.sin(t*Math.PI*.92);
      }
      if(style==='wavy')fluting=.0042*Math.sin(a*11+.76*Math.sin(t*5.7))*Math.sin(t*Math.PI)+.0013*Math.sin(a*21-t*8)*Math.sin(t*Math.PI);
      const crownFade=clamp(t/.085,0,1),volume=style==='curly'?.014:style==='wavy'?.0017:0;
      const bulge=(.005+(.0085+volume)*Math.sin(t*Math.PI*.90)+fluting)*crownFade+offset;
      return v((rx+bulge)*Math.sin(a),yy,(rz+bulge*.84)*Math.cos(a)+cz);
  }
  function hairCap(style,parent){
    const radial=104,rows=62,arr=[],idx=[];
    for(let r=0;r<=rows;r++)for(let j=0;j<=radial;j++){
      const p=hairSurfacePoint(j/radial*Math.PI*2,r/rows,0,style);
      arr.push(p.x,p.y,p.z)
    }
    for(let i=0;i<rows;i++)for(let j=0;j<radial;j++){
      const a=i*(radial+1)+j,b=a+1,c=a+radial+1,d=c+1;idx.push(a,c,b,b,c,d);
    }
    // Close the small crown ring. A tapered edge at the part must never expose the background.
    const crown=arr.length/3;arr.push(0,style==='curly'?1.748:1.722,-.008);
    for(let j=0;j<radial;j++)idx.push(crown,j,j+1);
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(arr,3));geo.setIndex(idx);geo.computeVertexNormals();
    return mesh(geo,hair,parent,'Layered scalp '+style);
  }
  const hairGroups={};
  hair.side=T.DoubleSide;hairShade.side=T.DoubleSide;hairLight.side=T.DoubleSide;
  for(const style of ['swept','curly','wavy']){
    const layer=new T.Group();layer.name='Hairstyle '+style;head.add(layer);hairGroups[style]=layer;layer.visible=style==='swept';
    hairCap(style,layer);
    if(style==='curly'){
      // Medium layered shag: elongated sculpted S-locks, inlaid directional
      // strands, mixed widths, and cascading side/nape fringe. Each solid
      // tapered lock has an embedded root in the continuous scalp.
      function shagLock(j,base,startA,endA,lengthPhase,width,thickness,front){
        const points=[],segments=34,sides=11;
        for(let k=0;k<=segments;k++){
          const u=k/segments;
          const t=startA+(endA-startA)*u;
          const phase=j*2.399+lengthPhase;
          const a=base+.35*Math.sin(7.5*u+phase)*Math.sin(Math.PI*u*.85)
                +.10*Math.sin(u*12+phase)*Math.sin(Math.PI*u*.9);
          const relief=-.006+.009*Math.sin(Math.PI*u)+.011*u*u;
          const p=hairSurfacePoint(a,Math.min(1,t),relief,'curly');
          // Tapering tips cascade below the foundation, away from the eyes.
          if(t>1){
            const extra=(t-1)/(Math.max(.01,endA-1));
            p.y-=(front>.65?.006:.026)*Math.sin(extra*Math.PI*.5);
            p.x+=Math.sin(a)*(.008*extra+.004*Math.sin(extra*3));
            p.z+=Math.cos(a)*(.008*extra+.004*Math.sin(extra*3));
          }
          points.push(p);
        }
        const vertices=[],indices=[];
        for(let i=0;i<=segments;i++){
          const u=i/segments,p=points[i],prev=points[Math.max(i-1,0)],next=points[Math.min(i+1,segments)];
          const tangent=next.clone().sub(prev).normalize();
          const outward=v(p.x,(p.y-1.573)*.90,p.z+.008).normalize();
          const across=tangent.clone().cross(outward).normalize();
          const normal=across.clone().cross(tangent).normalize();
          const taper=Math.pow(Math.sin(Math.PI*(.05+u*.95)),.65);
          const rw=Math.max(.0003,width*taper),rh=Math.max(.0003,thickness*taper);
          for(let k=0;k<=sides;k++){
            const angle=k/sides*Math.PI*2;
            const q=p.clone().addScaledVector(across,Math.cos(angle)*rw).addScaledVector(normal,Math.sin(angle)*rh);
            vertices.push(q.x,q.y,q.z);
          }
        }
        for(let i=0;i<segments;i++)for(let k=0;k<sides;k++){
          const a=i*(sides+1)+k,b=a+1,c=a+sides+1,d=c+1;indices.push(a,b,c,b,d,c);
        }
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();
        mesh(geo,j%6===0?hairShade:hair,layer,'Layered tapered shag curl');
      }
      for(let j=0;j<19;j++){
        const a=j/19*Math.PI*2,front=Math.max(0,Math.cos(a));
        const width=.018+.0049*Math.sin(j*1.91+.5);
        shagLock(j,a,.19+(j%4)*.043,1.04+(j%3)*.027,.4,width,.0068+(j%3)*.0014,front);
      }
      for(let j=0;j<17;j++){
        const a=(j+.5)/17*Math.PI*2,front=Math.max(0,Math.cos(a));
        if(front>.79&&j%2===1)continue;
        shagLock(j+21,a,.49+(j%4)*.042,1.07+(j%3)*.038,1.2,.014+.0045*Math.cos(j*1.87),.0055+(j%3)*.0012,front);
      }
    }else{
      // Inlaid directional strand lines, swept or flowing depending on style.
      const count=style==='wavy'?22:18;
      for(let i=0;i<count;i++){
        const base=i/count*2*Math.PI,pts=[];
        for(let j=0;j<=21;j++){
          const t=.17+j/21*(.91+(i%3)*.018-.17);
          const wave=style==='wavy'? .16*Math.sin(t*9.5+base*.8)-.07*Math.sin(t*16+base):.11*Math.sin(t*Math.PI);
          const a=base-(style==='wavy'?.26:.45)*(1-t)+wave;
          pts.push(hairSurfacePoint(a,t,.00066,style));
        }
        const q=tube(pts,i%4===0?.00090:.00063,i%4===0?hairLight:hairShade,layer,style==='wavy'?'Flowing wavy strand':'Fine sweeping strand',28);q.castShadow=false;
      }
    }
  }

  // Comfort response: a restrained visual heuristic, not an estimate of physical pressure.
  let expression=.7,blink=0,blinkAt=3.7,clock=0,prevState={};
  let sockDepression=0,cuffLast=-10,tightLast=-10;
  const col=new T.Color();
  function update(state,dt=1/60,time){
    dt=clamp(Number.isFinite(dt)?dt:1/60,0,.05);clock+=dt;
    const t=Number.isFinite(time)?time:clock;
    if(state.skin!==prevState.skin){skin.color.set(state.skin||'#efd1b8');skinSoft.color.copy(skin.color).lerp(new T.Color('#a65e65'),.24);nails.color.copy(skin.color).lerp(new T.Color('#e5abb7'),.22);prevState.skin=state.skin;}
    if(state.hair!==prevState.hair){hair.color.set(state.hair||'#423747');hairShade.color.copy(hair.color).lerp(new T.Color('#c4b1d5'),.04);hairLight.color.copy(hair.color).lerp(new T.Color('#d0b8db'),.08);prevState.hair=state.hair;}
    if(state.eye!==prevState.eye){iris.color.set(state.eye||'#655070');irisDark.color.copy(iris.color).lerp(new T.Color('#262133'),.36);prevState.eye=state.eye;}
    const chosenHair=Object.hasOwn(hairGroups,state.hairstyle)?state.hairstyle:'swept';
    if(chosenHair!==prevState.hairstyle){for(const [name,g] of Object.entries(hairGroups))g.visible=name===chosenHair;prevState.hairstyle=chosenHair;}
    const fit=Number.isFinite(+state.sockFit)?+state.sockFit:100;
    const discomfort=clamp((93-fit)/30,0,1);
    const target=.72-1.42*discomfort;
    expression+=(target-expression)*(1-Math.exp(-9*dt));
    if(Math.abs(expression-lastMouth)>.035)setMouth(expression);
    // A near-imperceptible, comfortably relaxed tilt. Suppressed with masks so their geometry remains aligned.
    const tilted=state.mask==='none'||state.mask==null ? -.026*(1-discomfort)+.004*Math.sin(t*.7) : 0;
    headPivot.rotation.z+=(tilted-headPivot.rotation.z)*(1-Math.exp(-7*dt));
    // Natural six-tenths-of-a-second blink, spaced without rapid or looping twitching.
    if(clock>=blinkAt){blink=clock-blinkAt;if(blink>.19){blinkAt=clock+3.35+Math.abs(Math.sin(t*.81))*2.15;blink=0}}
    const blinkClose=blink>0?Math.sin(Math.PI*clamp(blink/.19,0,1))**1.35:0;
    const eyeSquint=.13*discomfort;
    for(const q of eyes)q.scale.y=clamp((1-blinkClose*.97)*(1-eyeSquint),.055,1);
    for(const b of brows){b.mesh.rotation.z=b.sign*(-.035+discomfort*.15);b.mesh.position.y=b.y+(discomfort*.0026);b.mesh.position.z=faceZ(b.x,b.mesh.position.y)+.0004;}
    // Tiny pressure indentation immediately above the cuff. Wardrobe fabric is independent;
    // this only adjusts the nominal leg radius over a small, bounded span, never body mass.
    const len=Number.isFinite(+state.sockLength)?+state.sockLength:62, height=Number.isFinite(+state.height)?+state.height:172;
    const cuff=clamp(.118+(len/height)*1.72,.25,.902);
    const tight=.0027*discomfort;
    sockDepression+=(tight-sockDepression)*(1-Math.exp(-12*dt));
    if(Math.abs(cuff-cuffLast)>.0009||Math.abs(sockDepression-tightLast)>.00018){
      for(const {mesh:q,base,center} of legs){
        const attr=q.geometry.getAttribute('position');
        for(let i=0;i<attr.count;i++){
          const k=i*3, x=base[k],y=base[k+1],z=base[k+2], r=Math.hypot(x-center,z);
          const dent=sockDepression*Math.exp(-(((y-cuff)/.013)**2));
          const scale=r>.012?Math.max(.93,(r-dent)/r):1;
          attr.setXYZ(i,center+(x-center)*scale,y,z*scale);
        }
        attr.needsUpdate=true;q.geometry.computeVertexNormals();
      }
      cuffLast=cuff;tightLast=sockDepression;
    }
  }
  function dispose(){
    const geometries=new Set();group.traverse(o=>{if(o.geometry)geometries.add(o.geometry)});
    for(const x of geometries)x.dispose();for(const x of materials)x.dispose();blushMap?.dispose();
  }
  return {group,update,dispose,body:{head,eyes,brows,legs,targetHeight:1.72}};
}
