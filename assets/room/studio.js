/* Isometric studio, built in room units. Up is Y; the desk faces the window. */
function createStudio(scene) {
  const cube = new THREE.BoxGeometry();
  const materials = new Map();
  const palette = {
    ink: 0x20263b, navy: 0x333950, metal: 0x526177, trim: 0x79899a,
    wood: 0xb67853, edge: 0xd39968, mint: 0x72cabc, cyan: 0x72f2dc,
    amber: 0xffc179, cream: 0xeedbb9, plum: 0x645177, rose: 0xbc7689
  };
  const {ink, navy, metal, trim, wood, edge, mint, cyan, amber, cream, plum, rose} = palette;

  function material(color, lit = true) {
    const key = color + ':' + lit;
    if (!materials.has(key)) {
      const Type = lit ? THREE.MeshLambertMaterial : THREE.MeshBasicMaterial;
      materials.set(key, new Type({color}));
    }
    return materials.get(key);
  }
  function group(x, y, z, parent = scene) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    parent.add(pivot);
    return pivot;
  }
  function box(x, y, z, w, h, d, color, parent = scene, lit = true) {
    const mesh = new THREE.Mesh(cube, material(color, lit));
    mesh.castShadow = lit;
    mesh.receiveShadow = lit;
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    parent.add(mesh);
    return mesh;
  }
  function glow(x, y, z, w, h, d, color, parent) {
    return box(x, y, z, w, h, d, color, parent, false);
  }
  function pixelScreen(w, h, cols, rows, x, y, z) {
    const canvas = document.createElement('canvas');
    canvas.width = cols;
    canvas.height = rows;
    const texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    texture.encoding = THREE.sRGBEncoding;
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w,h), new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));
    panel.position.set(x,y,z);
    scene.add(panel);
    return {ctx:canvas.getContext('2d'), texture};
  }

  // Raised base, end grain and staggered boards. The wall cap stops at the corner joint.
  box(0,-.27,0,8.26,.24,6.26,ink);
  box(0,-.14,0,8.40,.18,6.40,metal);
  box(0,-.055,0,8.34,.13,6.34,wood);
  const boards = [0x8b726f,0x97796b,0xa38473,0x947969,0x89736f];
  for (let row=0; row<12; row++) {
    const joints = row%2 ? [-4,-2.9,-.9,1.1,3.1,4] : [-4,-2,0,2,4];
    for (let i=1; i<joints.length; i++) {
      const a=joints[i-1], b=joints[i];
      box((a+b)/2,.025,-2.75+row*.5,b-a-.017,.05,.489,boards[(row*3+i)%boards.length]);
    }
  }
  box(0,1.66,-3.09,8.40,3.38,.18,0x48556d);
  box(-4.09,1.66,.09,.18,3.38,6.18,0x465068);
  box(0,.19,-2.97,8.13,.27,.10,navy);
  box(-3.97,.19,.02,.10,.27,6.08,navy);
  box(0,3.35,-3.09,8.40,.16,.23,metal);
  box(-4.09,3.35,.11,.23,.16,6.17,metal);
  glow(.03,3.31,-2.965,8.15,.025,.018,0x80c8ce);
  glow(-3.963,3.31,.10,.018,.025,6.12,0xb79bca);

  // Recessed window. The city uses real relief layers, with a tram behind the mullions.
  box(-1.33,2.13,-2.96,4.66,1.92,.10,ink);
  box(-1.33,2.13,-2.89,4.48,1.74,.045,0x35395e);
  glow(-2.84,2.66,-2.855,.21,.20,.018,0xf2cf9c);
  for(let i=0;i<12;i++){
    const height=.51+(i*5%8)*.096;
    box(-3.38+i*.36,1.29+height/2,-2.846,.335,height,.020,0x505377);
  }
  for(let i=0;i<9;i++)glow(-3.28+i*.47,2.54+(i*5%4)*.089,-2.865,.024,.021,.01,0xc5cce3);
  for (let i=0;i<19;i++) {
    const x=-3.45+i*.232, h=.30+((i*7+1)%9)*.087;
    box(x,1.29+h/2,-2.81,.22,h,.06,i%3===0?0x4a4864:0x39435c);
    for(let j=0;j<Math.floor(h/.18);j++) {
      if((i+j)%4!==0) glow(x+.038,1.38+j*.17,-2.773,.040,.054,.012,(i+j)%3?0x95acb9:0xe4b981);
    }
  }
  box(-1.33,1.68,-2.747,4.43,.048,.034,metal);
  const tram = group(0,1.76,-2.716);
  box(0,0,0,.47,.115,.06,navy,tram);
  glow(0,.013,.036,.34,.039,.012,0xffdc9b,tram);
  for(const x of [-3.62,-1.89,.04,.96]) box(x,2.13,-2.66,.078,1.89,.10,metal);
  box(-1.33,1.22,-2.67,4.77,.11,.37,edge);
  box(-1.33,2.99,-2.67,4.70,.13,.17,navy);

  // Shelving with book spines, ceramic pots and an articulated trailing vine.
  for(const y of [1.70,2.52]) {
    box(2.62,y,-2.72,2.40,.11,.50,wood);
    for(const x of [1.68,3.48]) box(x,y-.14,-2.84,.08,.23,.19,metal);
  }
  for(let i=0;i<7;i++) {
    const x=1.61+i*.155, h=.27+(i*5%4)*.065;
    const color=[mint,plum,rose,ink,edge][i%5];
    box(x,1.755+h/2,-2.70,.122,h,.25,color);
    box(x,1.82,-2.566,.075,.027,.01,cream);
  }
  for(let i=0;i<3;i++)box(2.00,2.61+i*.073,-2.67,.56-i*.05,.065,.33,[navy,rose,cream][i]);
  box(3.28,2.71,-2.67,.38,.26,.37,0xab715a);
  box(3.28,2.86,-2.67,.43,.07,.42,edge);
  for (let i=0;i<7;i++){
    const angle=i*2.40;
    const leaf=box(3.28+.14*Math.cos(angle),2.99+(i%3)*.055,-2.65+.12*Math.sin(angle),.12,.30,.12,[0x578a78,0x78aa80,0x96b288][i%3]);
    leaf.rotation.z=.45*Math.cos(angle);
  }
  for(let i=0;i<5;i++)
    box(3.40+.06*Math.sin(i),2.82-i*.105,-2.44+i*.016,.11,.14,.09,i%2?0x719b73:0x528776);

  // Broad leaves and staggered branches give the reading corner a distinct silhouette.
  box(3.23,.24,-.83,.67,.37,.65,0x9b685e);
  box(3.23,.46,-.83,.73,.095,.71,0xca9476);
  box(3.23,.51,-.83,.62,.035,.61,0x443a43);
  box(3.23,.88,-.83,.125,.76,.13,wood);
  for(const [x,y,z,tilt,color] of [
    [3.02,.90,-.77,.72,0x49907e],[3.44,1.03,-.79,-.72,0x5b9b7e],
    [3.08,1.20,-.94,.62,0x70a887],[3.38,1.35,-.93,-.57,0x7bb393],
    [3.21,1.48,-.84,.12,0x9aba87]
  ]) {
    const leaf=group(x,y,z);
    leaf.rotation.z=tilt;
    box(0,0,0,.22,.34,.115,color,leaf);
    box(0,.20,0,.13,.13,.09,color,leaf);
    box(.045,-.038,.064,.025,.25,.015,0x99b68a,leaf);
  }
  // Mounted moon print, layered daybed and a folded runner at the foot of the mattress.
  box(-3.92,2.10,.95,.10,1.18,1.46,edge);
  box(-3.855,2.10,.95,.032,1.05,1.33,0x343652);
  ['01110','11100','11000','11100','01111'].forEach((row,j)=>{
    [...row].forEach((v,i)=>{if(v==='1')box(-3.827,2.37-j*.12,.69+i*.12,.025,.12,.12,amber);});
  });
  box(-2.85,.30,.84,1.66,.34,3.39,wood);
  for(const x of [-3.50,-2.2])for(const z of [-.66,2.34])box(x,.14,z,.15,.23,.15,navy);
  box(-2.85,.55,.84,1.67,.18,3.42,0x927e82);
  box(-2.85,.69,.84,1.64,.17,3.38,cream);
  box(-2.85,.76,-.92,1.78,.85,.12,wood);
  box(-2.85,.835,-.35,1.07,.12,.56,0xf2dcc2);
  box(-2.85,.905,-.34,.92,.055,.46,0xffdfc3);
  // The foot blanket unfolds over the sleeper. Each strip has a fixed hem at the foot.
  const quilt=new THREE.InstancedMesh(cube,material(0xffffff),7*16);
  quilt.castShadow=quilt.receiveShadow=true;
  quilt.frustumCulled=false;
  scene.add(quilt);
  const quiltTile=new THREE.Object3D();
  const yarn=[0x46727f,0x527d83,0x719593,0xc6b896].map(c=>new THREE.Color(c));
  let previousFold=-1;
  function unfoldBlanket(amount) {
    if(Math.abs(amount-previousFold)<.006)return;
    previousFold=amount;
    const length=1.08+amount*1.15;
    for(let row=0;row<16;row++)for(let col=0;col<7;col++){
      const across=(col-3)/3, along=(row+.5)/16;
      const z=2.50-length*along;
      const fullness=(1-THREE.MathUtils.smoothstep(Math.abs(across),.28,.98))*THREE.MathUtils.smoothstep(along,.16,.42);
      const top=.867+.39*amount*fullness;
      quiltTile.position.set(-2.85+across*.714,(.779+top)/2,z);
      quiltTile.scale.set(.238,top-.779,length/16);
      quiltTile.updateMatrix();
      const index=row*7+col;
      quilt.setMatrixAt(index,quiltTile.matrix);
      const hem=[1,2,13,15].includes(row);
      quilt.setColorAt(index,yarn[hem?(row%2?2:3):((col+row)%5===0?1:0)]);
    }
    quilt.instanceMatrix.needsUpdate=true;
    quilt.instanceColor.needsUpdate=true;
  }
  // Woven rug with a border, a stepped diamond and fringe.
  box(.56,.064,1.53,3.07,.021,1.85,0x65596d);
  box(.56,.080,1.53,2.88,.014,1.68,0x49485e);
  for (let i=-3;i<=3;i++) {
    const z=(3-Math.abs(i))*.115;
    for(const sign of (z===0?[1]:[-1,1]))box(.56+i*.23,.091,1.53+sign*z,.24,.006,.067,0xba937e);
  }
  for(const x of [-1.02,2.14])for(let i=0;i<16;i++)box(x,.062,.71+i*.107,.10,.015,.037,0xb39c8e);

  // Desk, drawers, monitor arm, mechanical keyboard and mouse on a felt mat.
  box(.22,1.015,-1.89,3.86,.14,1.40,edge);
  box(.22,.934,-1.89,3.73,.039,1.30,wood);
  for(const z of [-2.38,-1.36]) box(-1.50,.48,z,.105,.88,.105,metal);
  box(1.66,.51,-1.90,.78,.85,1.04,navy);
  for(const y of [.36,.70]) {
    box(1.66,y,-1.36,.71,.30,.045,metal);
    box(1.66,y+.05,-1.325,.25,.038,.035,trim);
  }
  box(-.18,1.096,-1.67,1.74,.018,.72,0x384654);
  box(.05,1.137,-2.26,.52,.09,.30,metal);
  box(.05,1.41,-2.27,.12,.49,.13,metal);
  box(.04,1.77,-2.21,1.73,.94,.13,ink);
  box(.04,1.316,-2.137,1.65,.054,.02,metal);
  const monitor=pixelScreen(1.60,.805,112,56,.04,1.79,-2.132);
  glow(.80,1.32,-2.12,.025,.018,.01,cyan);
  box(-.23,1.12,-1.54,.91,.06,.34,navy);
  for(let row=0;row<3;row++)
    for(let col=0;col<10;col++)box(-.62+col*.086,1.163,-1.64+row*.085,.068,.032,.060,(col+row)%7?trim:mint);
  box(.30,1.138,-1.48,.16,.105,.245,trim);
  box(.30,1.192,-1.52,.026,.023,.057,ink);
  box(1.57,1.48,-2.20,.55,.79,.67,ink);
  box(1.57,1.48,-1.852,.46,.69,.024,metal);
  const fans=[];
  for(const y of [1.34,1.62]){
    const fan=group(1.57,y,-1.826);
    box(0,0,-.015,.235,.232,.029,navy,fan);
    const rotor=group(0,0,.009,fan);
    box(0,0,0,.17,.04,.014,mint,rotor);
    box(0,0,.003,.04,.17,.015,mint,rotor);
    fans.push(rotor);
  }
  // A mug with an open handle, a saucer and a half-full dark surface.
  box(.97,1.101,-1.49,.31,.03,.30,0x697981);
  box(.97,1.206,-1.49,.188,.19,.188,0xe3b088);
  box(.97,1.307,-1.49,.135,.012,.135,0x59413e);
  for(const y of [1.16,1.25])box(1.096,y,-1.49,.073,.031,.05,0xe3b088);
  box(1.143,1.204,-1.49,.032,.119,.05,0xe3b088);
  // Desk lamp: base, two metal links, enamel shade and warm local light.
  box(-1.34,1.12,-2.20,.36,.07,.31,metal);
  box(-1.40,1.39,-2.21,.06,.54,.06,metal).rotation.z=.22;
  box(-1.29,1.74,-2.21,.06,.40,.06,edge).rotation.z=-.78;
  box(-1.10,1.86,-2.19,.38,.12,.31,0x9b7960);
  glow(-1.10,1.79,-2.19,.31,.022,.25,0xffdda1);
  const lamp=new THREE.PointLight(0xffc27b,.86,4.2);
  lamp.position.set(-1.1,1.70,-2.04);scene.add(lamp);

  // Broad, soft contact shadows keep the furniture grounded without shadow maps.
  const shadowCanvas=document.createElement('canvas');
  shadowCanvas.width=shadowCanvas.height=64;
  const brush=shadowCanvas.getContext('2d');
  const shade=brush.createRadialGradient(32,32,1,32,32,31);
  shade.addColorStop(0,'rgba(19,17,29,.61)');
  shade.addColorStop(.58,'rgba(19,17,29,.37)');
  shade.addColorStop(1,'rgba(19,17,29,0)');
  brush.fillStyle=shade;brush.fillRect(0,0,64,64);
  const shadowMat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false});
  function contact(x,y,z,w,d){
    const patch=new THREE.Mesh(new THREE.PlaneGeometry(w,d),shadowMat);
    patch.rotation.x=-Math.PI/2;patch.position.set(x,y,z);scene.add(patch);return patch;
  }
  contact(-2.85,.055,.85,2.16,4.10);
  contact(.22,.056,-1.86,4.7,2.10);
  const chairShadow=contact(-.17,.057,-.84,1.38,1.4);
  const footShadow=contact(0,.058,0,.95,.79);

  // Low-backed swivel chair. The back and armrests leave the hands and head in view.
  const chair=group(-.17,0,-.84);
  box(0,.35,0,.115,.46,.115,trim,chair);
  for(let i=0;i<5;i++){
    const spoke=group(0,.18,0,chair);spoke.rotation.y=i*Math.PI*2/5;
    box(0,0,.19,.075,.06,.39,metal,spoke);
    box(0,-.06,.34,.105,.11,.10,ink,spoke);
  }
  box(0,.604,0,.70,.12,.60,ink,chair);
  box(0,.685,0,.66,.078,.56,0x686782,chair);
  box(0,.86,.30,.09,.34,.08,metal,chair);
  box(0,1.02,.318,.62,.36,.10,navy,chair);
  box(0,1.035,.38,.51,.23,.027,metal,chair);

  const actor=group(0,0,0),torso=group(0,.03,0,actor),head=group(0,.59,0,torso);
  actor.rotation.order='YXZ';
  const skin=0xd49b7c, hair=0x42323c, jacket=0x498d90, cuff=0x345d66, pants=0x405169;
  box(0,.065,0,.40,.17,.30,pants,actor);
  box(0,.29,0,.49,.46,.32,jacket,torso);
  box(0,.10,0,.48,.095,.33,cuff,torso);
  box(0,.232,.166,.37,.052,.021,0x6ca5a0,torso);
  box(.134,.293,.173,.079,.06,.022,edge,torso);
  box(0,.46,.143,.36,.18,.13,0x6faba1,torso);
  box(0,.39,-.171,.022,.34,.015,cream,torso);
  box(.16,.40,-.175,.07,.08,.013,amber,torso);
  box(0,.56,0,.22,.14,.20,skin,torso);
  box(0,.19,0,.42,.40,.36,skin,head);
  box(0,.405,.016,.47,.115,.40,hair,head);
  box(.11,.447,.08,.19,.092,.20,hair,head);
  box(-.124,.409,.11,.20,.104,.16,0x503948,head);
  box(0,.255,.16,.45,.22,.085,hair,head);
  box(-.135,.33,-.15,.17,.11,.095,hair,head);
  box(.105,.365,-.15,.18,.065,.086,hair,head);
  box(0,.168,-.192,.076,.07,.052,0xd49474,head);
  const eyes=[-.102,.102].map(x=>box(x,.234,-.185,.045,.041,.013,ink,head));
  box(0,.478,.015,.45,.05,.094,metal,head);
  for(const side of [-1,1]){
    box(side*.221,.36,.015,.039,.208,.085,metal,head);
    box(side*.237,.243,.01,.075,.165,.143,ink,head);
    box(side*.28,.246,.01,.021,.103,.096,mint,head);
  }

  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const down=V(0,-1,0);
  // Two-link IK places a wrist or ankle at its target; the pole sets the elbow/knee direction.
  function limb(parent, origin, upperLength, lowerLength, width, upperColor, lowerColor) {
    const upper=group(origin.x,origin.y,origin.z,parent);
    const lower=group(0,0,0,parent);
    box(0,-upperLength/2,0,width,upperLength,width,upperColor,upper);
    box(0,-lowerLength/2,0,width*.83,lowerLength,width*.83,lowerColor,lower);
    const tip=group(0,0,0,parent);
    const axis=new THREE.Vector3(), bend=new THREE.Vector3(), elbow=new THREE.Vector3(), end=new THREE.Vector3();
    function aim(target,pole) {
      axis.subVectors(target,origin);
      const distance=THREE.MathUtils.clamp(axis.length(),Math.abs(upperLength-lowerLength)+.001,upperLength+lowerLength-.001);
      axis.normalize();
      const along=(upperLength**2-lowerLength**2+distance**2)/(2*distance);
      bend.copy(pole).addScaledVector(axis,-pole.dot(axis)).normalize();
      elbow.copy(origin).addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,upperLength**2-along**2)));
      end.copy(origin).addScaledVector(axis,distance);
      lower.position.copy(elbow);
      tip.position.copy(end);
      upper.quaternion.setFromUnitVectors(down,bend.subVectors(elbow,origin).normalize());
      lower.quaternion.setFromUnitVectors(down,bend.subVectors(end,elbow).normalize());
    }
    return {aim,tip};
  }
  const arms=[],legs=[];
  for(const side of [-1,1]){
    const arm=limb(torso,V(side*.268,.474,0),.305,.31,.162,jacket,skin);
    box(0,0,-.030,.122,.078,.128,skin,arm.tip);arms.push(arm);
    const leg=limb(actor,V(side*.122,0,0),.36,.37,.185,pants,0x39475d);
    box(0,-.018,-.046,.177,.125,.267,ink,leg.tip);
    box(0,-.076,-.049,.181,.029,.272,0xa8a7a5,leg.tip);legs.push(leg);
  }
  const controller=group(0,0,0);
  box(0,0,0,.34,.088,.15,ink,controller);
  for(const side of [-1,1])box(side*.135,-.02,.055,.082,.087,.125,navy,controller);
  box(-.09,.051,-.01,.059,.018,.032,trim,controller);
  glow(.10,.051,-.012,.025,.016,.024,cyan,controller);

  const sky=new THREE.HemisphereLight(0xc2d7f7,0x927688,.85);
  scene.add(sky);
  const key=new THREE.DirectionalLight(0xffddbb,.73);
  key.position.set(2.8,7,3.4);
  key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-5.8,right:5.8,top:5.4,bottom:-5.4,near:.5,far:17});
  key.shadow.camera.updateProjectionMatrix();
  const shadowSize=quality.tier==='low'?512:1024;
  key.shadow.mapSize.set(shadowSize,shadowSize);
  key.shadow.bias=-.00035;
  key.shadow.normalBias=.014;
  scene.add(key);
  const rim=new THREE.DirectionalLight(0x9aafff,.42);
  rim.position.set(-3,4,-3);scene.add(rim);

  // Share one instanced draw per lighting model, even across different wall or book colors.
  const batches=[[],[]];
  for(const obj of [...scene.children]) {
    if(obj.isMesh && !obj.isInstancedMesh && obj.geometry===cube)
      batches[obj.material.isMeshBasicMaterial?0:1].push(obj);
  }
  batches.forEach((items,i)=>{
    const lit=i===1;
    const batch=new THREE.InstancedMesh(cube,material(0xffffff,lit),items.length);
    batch.castShadow=batch.receiveShadow=lit;
    items.forEach((obj,index)=>{
      obj.updateMatrix();
      batch.setMatrixAt(index,obj.matrix);
      batch.setColorAt(index,obj.material.color);
      scene.remove(obj);
    });
    scene.add(batch);
  });

  const mix=THREE.MathUtils.lerp;
  function ease(start,end,time) {return THREE.MathUtils.smoothstep(time,start,end);}
  function drawMonitor(t,writing,gaming,sleep) {
    const ctx=monitor.ctx;
    ctx.fillStyle='#152637';ctx.fillRect(0,0,112,56);
    if(sleep>.75){
      ctx.fillStyle='#36576a';ctx.fillRect(49,27,14,1);
    } else if(gaming>.5) {
      ctx.fillStyle='#645889';ctx.fillRect(0,0,112,38);
      ctx.fillStyle='#ffc884';ctx.fillRect(73,9,10,9);
      ctx.fillStyle='#383b63';
      for(let i=0;i<13;i++){const h=5+(i*7)%16;ctx.fillRect(i*10,38-h,10,h);}
      ctx.fillStyle='#61ccbd';ctx.fillRect(0,38,112,2);
      for(let i=0;i<7;i++)ctx.fillRect((i*21+112-Math.floor(t*13)%112)%112,47,6,1);
      ctx.fillStyle='#f2b77b';ctx.fillRect(22,31-Math.round(4*Math.sin(t*3)),8,5);
    } else {
      ctx.fillStyle='#2d4459';ctx.fillRect(0,0,112,5);ctx.fillRect(0,6,19,50);
      for(let i=0;i<7;i++){ctx.fillStyle=i%2?'#60798c':'#8199a2';ctx.fillRect(3,10+i*5,7+i%4,2);}
      for(let i=0;i<7;i++){
        const width=i===6&&writing>.5?3+Math.floor(t*10)%41:14+i*13%46;
        ctx.fillStyle=['#9edaca','#bfadcf','#dcbd92'][i%3];
        ctx.fillRect(26+(i%3)*4,11+i*5,width,2);
      }
      const cx=writing>.5?59:70+Math.round(9*Math.sin(t*1.25));
      ctx.fillStyle='#fff1cf';ctx.fillRect(cx,40,2,5);
    }
    monitor.texture.needsUpdate=true;
  }

  // The return journey retraces the same collision-free aisle at floor level.
  const positions=[
    [0,-.17,.777,-.84,0], [19,-.17,.777,-.84,0],
    [20,-.17,.777,-.40,0], [21,-.25,.833,-.55,.72],
    [22,-.61,.846,-.45,1.94], [24.5,-1.62,.846,.42,2.13],
    [25.35,-1.75,.846,.57,3.42], [26.25,-2.10,.885,.66,4.71],
    [27.15,-2.38,.95,.68,4.55], [28.65,-2.83,.995,.66,Math.PI]
  ];
  function poseAt(q) {
    const end=positions.findIndex(p=>p[0]>=q);
    if(end<=0)return positions[end===0?0:positions.length-1].slice(1);
    const a=positions[end-1], b=positions[end];
    const f=ease(a[0],b[0],q);
    return a.slice(1).map((value,i)=>mix(value,b[i+1],f));
  }
  const worldHand=V(0,0,0), localHand=V(0,0,0), ankle=V(0,0,0);
  const restingPad=V(-.14,1.15,-1.295), heldPad=V(-.17,1.145,-1.24);
  const armPoles=[V(-.40,-.95,.55),V(.40,-.95,.55)];
  const kneePole=V(0,0,-1), bedAnkle=V(0,0,0);
  let lastScreen=-1;
  function frame(t){
    const phase=t%43, returning=phase>33;
    const q=returning?Math.max(19,62-phase):phase;
    const [x,y,z,yaw]=poseAt(q);
    const stand=ease(19.7,21.1,q)*(1-ease(25.3,26.65,q));
    const walk=ease(20.8,21.6,q)*(1-ease(25.45,26.15,q));
    const sleep=ease(26.75,28.65,q);
    const type=ease(5.7,6.5,phase)*(1-ease(12.4,13.2,phase));
    const play=ease(13.45,14.5,phase)*(1-ease(17.6,18.85,phase));
    const bed=ease(25.45,26.65,q);
    const home=1-ease(19,20.2,q);
    const stride=Math.sin((phase-21)*5.4);
    const breath=Math.sin(t*(sleep>.8?1.6:2.4));
    chair.position.z=-.84+.44*ease(19,20,q)+.26*ease(20,21.1,q);
    chairShadow.position.z=chair.position.z;
    actor.position.set(x,y+walk*.022*Math.abs(stride),z);
    actor.rotation.y=yaw-(returning?Math.PI*walk:0);
    actor.rotation.x=sleep*Math.PI/2;
    torso.rotation.x=-.06*home-.10*type-.27*bed*(1-sleep)+breath*.012;
    torso.position.y=.03+.009*breath;
    const glance=ease(2.1,3.1,phase)*(1-ease(3.6,4.6,phase));
    head.rotation.set(-.08*type+.09*play+.025*breath,-.20*home+.15*Math.sin(t*.83)*home-.58*glance-.63*sleep,.08*sleep);
    const blink=Math.min(t%3.9,3.9-t%3.9)<.10;
    eyes.forEach(eye=>eye.scale.y=(blink||sleep>.88)?.009:.041);
    const grip=ease(12.85,13.45,phase)*(1-ease(18.85,19.0,phase));
    controller.position.lerpVectors(restingPad,heldPad,play);
    controller.position.y+=.07*Math.sin(play*Math.PI);
    controller.rotation.z=play*.055*Math.sin(t*3.4);
    actor.updateMatrixWorld(true);
    for(const [i,side] of [-1,1].entries()){
      const step=stride*side;
      const ankleY=mix(.145-actor.position.y,-.72,sleep);
      ankle.set(side*.122,ankleY+walk*.076*Math.max(0,step)+bed*(1-sleep)*.30,
        -.32*(1-stand)*(1-bed)+walk*.22*step-.15*bed*(1-sleep));
      // Feet first clear the rail vertically, then swing across the top of the mattress.
      const lift=ease(26.15,27.18,q), across=ease(27.18,28.45,q);
      const transfer=ease(25.45,26.15,q)*(1-ease(28.15,28.65,q));
      if(transfer>0){
        bedAnkle.set(mix(-1.81,-2.83+side*.12,across),
          .165+.89*lift,.67+side*.13*(1-across)+.70*across);
        ankle.lerp(actor.worldToLocal(bedAnkle),transfer);
      }
      legs[i].aim(ankle,kneePole);
      legs[i].tip.rotation.x=-actor.rotation.x*(1-sleep);
      const handSwing=walk*step*.17;
      localHand.set(side*.29,.015+bed*.055,-.10+handSwing);
      if(sleep>0)localHand.lerp(V(side*.19,.27,-.25),sleep);
      if(home>0){
        if(i===0)worldHand.set(-.49,1.205+.017*type*Math.sin(t*12),-1.445);
        else worldHand.set(mix(.29,-.04,type),1.204+.014*type*Math.sin(t*12+2),mix(-1.415,-1.45,type));
        worldHand.lerp(V(controller.position.x+side*.145,controller.position.y+.045,controller.position.z+.04),grip);
        torso.worldToLocal(worldHand);
        localHand.lerp(worldHand,home);
      }
      arms[i].aim(localHand,armPoles[i]);
    }
    unfoldBlanket(ease(27.85,29.0,q));
    footShadow.position.set(x,.058,z);footShadow.visible=bed<.45;
    tram.position.x=-1.34+1.90*Math.sin(t*.17-.7);
    for(const fan of fans)fan.rotation.z=t*3.2;
    lamp.intensity=.88-.65*sleep;
    key.intensity=.73-.19*sleep;
    const tick=Math.floor(t*9);
    if(tick!==lastScreen){lastScreen=tick;drawMonitor(t,type,play,sleep);}
  }
  return frame;
}
