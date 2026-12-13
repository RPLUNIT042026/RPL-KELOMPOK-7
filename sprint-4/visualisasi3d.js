/* Kosku Space — visualisasi kompleks dua gedung, dua lantai, fasilitas luar, dan tur kamar */
(() => {
  let renderer, scene, camera, frame, pointerDown=false, moved=false, lastX=0,lastY=0;
  let yaw=Math.PI/4,pitch=.55,radius=25,activeMode='campus',selectedRoom=null,raycaster,pointer,clickable=[];
  let hoverObj=null,selFac=null,camAnim=null,pendingFac=null,tgt={x:0,y:1.4,z:0},lastHover=0;
  let currentLevel='all';
  const THREE_URL='https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.0/three.min.js';
  function ensureThree(done){if(window.THREE)return done();if(window.__koskuThreeLoading){const w=setInterval(()=>{if(window.THREE){clearInterval(w);done();}},100);setTimeout(()=>clearInterval(w),12000);return;}window.__koskuThreeLoading=true;const s=document.createElement('script');s.src=THREE_URL;s.onload=done;s.onerror=()=>{const h=document.getElementById('kosku-3d-stage');if(h)h.innerHTML='<div class="h-full flex items-center justify-center p-8 text-center">Visualisasi 3D tidak dapat dimuat. Periksa koneksi internet.</div>';};document.head.appendChild(s);}
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const parseTgl=v=>{if(!v)return null;v=String(v).trim();let m=v.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return new Date(+m[1],+m[2]-1,+m[3]);m=v.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/);return m?new Date(+m[3],+m[2]-1,+m[1]):null;};
  const fmtTgl=v=>{const d=parseTgl(v);return d?d.toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'}):'-';};
  const sisaHari=v=>{const d=parseTgl(v);if(!d)return null;const n=new Date();return Math.round((d-new Date(n.getFullYear(),n.getMonth(),n.getDate()))/86400000);};
  const tenantOf=room=>{const L=(typeof store!=='undefined'&&store.tenants)||[];return room&&room.status==='Terisi'?(L.find(t=>String(t.kamar)===String(room.no))||null):null;};
  function occInfo(room){const t=tenantOf(room);if(!t)return null;const n=sisaHari(t.tglKeluar);return {t,n,over:n!==null&&n<0,soon:n!==null&&n<=7,first:String(t.nama||'').split(' ')[0],masuk:fmtTgl(t.tglMasuk),keluar:t.tglKeluar?fmtTgl(t.tglKeluar):''};}
  const occNum=o=>o.soon?0xD6455D:0x7B3FE4, occStr=o=>o.soon?'#D6455D':'#7B3FE4';
  const keluarTeks=o=>!o.keluar?'Belum ditentukan':o.n<0?`${o.keluar} · lewat ${-o.n} hari`:o.n===0?`${o.keluar} · hari ini`:`${o.keluar} · ${o.n} hari lagi`;
  const hashStr=v=>{let h=0;for(const ch of String(v))h=(h*31+ch.charCodeAt(0))>>>0;return h;};
  const BTN_ON='px-4 py-2.5 rounded-xl bg-sim-accent text-white text-xs font-bold';
  const BTN_OFF='px-4 py-2.5 rounded-xl bg-white border border-purple-200 text-sim-textDark text-xs font-bold';
  const LEVEL_TEXT={all:'Seluruh bangunan dengan atap. Pilih Lantai 1 atau Lantai 2 untuk melihat denah dari atas.',l1:'Lantai 1 dari atas · Kiri: 6 kamar Standar · Kanan: dapur umum dan tempat makan · Belakang: kamar mandi umum dan gudang · Depan: taman kecil, gerbang, dan area parkir. Warna kamar: hijau kosong, ungu terisi (ada penghuni di dalam, jendela menyala), merah terisi tapi segera keluar (≤ 7 hari), kuning perbaikan.',l2:'Lantai 2 dari atas · Kiri: 6 kamar Superior · Kanan: 6 kamar Deluxe · Belakang dan depan: tempat santai. Warna kamar: hijau kosong, ungu terisi (ada penghuni di dalam, jendela menyala), merah terisi tapi segera keluar (≤ 7 hari), kuning perbaikan.'};
  const LEVEL_CAP={all:'Kosku Space · Bangunan courtyard 2 lantai',l1:'Denah Lantai 1 · tampak atas',l2:'Denah Lantai 2 · tampak atas'};
  function paintLevelButtons(){['all','l1','l2'].forEach(k=>{const b=document.getElementById('kosku-lvl-'+k);if(b)b.className=k===currentLevel?BTN_ON:BTN_OFF;});}
  function topView(){yaw=0;pitch=1.48;radius=currentLevel==='all'?40:32;}
  function renderVisualisasi3D(el){const TO={Standar:0,Superior:1,Deluxe:2},tk=r=>String(r.tipe||'').toLowerCase().includes('deluxe')?2:String(r.tipe||'').toLowerCase().includes('superior')?1:0;const rooms=[...((typeof store!=='undefined'&&store.rooms)||[])].sort((a,b)=>(tk(a)-tk(b))||String(a.no).localeCompare(String(b.no),undefined,{numeric:true}));const first=rooms[0]||{no:'S01',tipe:'Standar',status:'Kosong'};selectedRoom=rooms.find(r=>String(r.no)===String(selectedRoom?.no))||first;
    if(!['all','l1','l2'].includes(currentLevel))currentLevel='all';selFac=null;hoverObj=null;camAnim=null;tgt=defTarget();
    const occRows=rooms.map(r=>({r,o:occInfo(r)})).filter(x=>x.o).sort((a,b)=>((a.o.n===null)-(b.o.n===null))||((a.o.n||0)-(b.o.n||0)));
    const cT=rooms.filter(r=>r.status==='Terisi').length,cK=rooms.filter(r=>r.status==='Kosong').length,cP=rooms.filter(r=>r.status==='Perbaikan').length;
    const dot=c=>`<span class="inline-block w-2.5 h-2.5 rounded-full mr-1.5 align-middle" style="background:${c}"></span>`;
    const occHtml=`<section class="white-soft-card rounded-[22px] p-4 space-y-3"><div class="flex flex-wrap items-center justify-between gap-2"><div><b class="text-sm text-sim-textDark">Status hunian kamar</b><p class="text-[11px] text-sim-textMuted">Klik nama penghuni untuk melihat kamarnya di tur 3D.</p></div><div class="flex flex-wrap gap-3 text-[11px] font-bold text-sim-textDark"><span>${dot('#7B3FE4')}Terisi ${cT}</span><span>${dot('#D6455D')}Segera keluar (≤ 7 hari)</span><span>${dot('#3E9B5B')}Kosong ${cK}</span><span>${dot('#D49A2A')}Perbaikan ${cP}</span></div></div>${occRows.length?`<div class="overflow-x-auto"><table class="w-full text-left text-xs"><thead><tr class="text-sim-textMuted border-b-2 border-purple-100"><th class="p-2">Kamar · Penghuni</th><th class="p-2">Masuk</th><th class="p-2">Keluar</th></tr></thead><tbody>${occRows.map(({r,o})=>`<tr class="border-b border-purple-50"><td class="p-2"><button class="kosku-occ-row font-bold text-left hover:underline" data-no="${esc(r.no)}">${dot(occStr(o))}${esc(r.no)} · ${esc(o.t.nama)}</button></td><td class="p-2 whitespace-nowrap">${esc(o.masuk)}</td><td class="p-2 whitespace-nowrap font-bold" style="color:${o.soon?'#B3261E':o.keluar?'#2E7D4F':'#6B5885'}">${esc(keluarTeks(o))}</td></tr>`).join('')}</tbody></table></div>`:'<p class="text-xs text-sim-textMuted">Belum ada kamar terisi.</p>'}</section>`;
    el.innerHTML=`<div class="anim-enter space-y-4">
      <section class="white-soft-card rounded-[22px] p-5"><div class="flex flex-wrap items-start justify-between gap-3"><div><div class="text-xl font-extrabold text-sim-textDark">Visualisasi Kompleks Kosku Space</div><p class="text-xs text-sim-textMuted mt-1">Bangunan courtyard 2 lantai mengelilingi halaman tengah. Setiap lantai bisa dilihat dari atas.</p></div><span class="rounded-full bg-[#E5DDF8] text-[#563B91] px-3 py-1.5 text-xs font-extrabold">3D · Courtyard · 2 Lantai · 18 Kamar</span></div>
      <div class="flex flex-wrap gap-2 mt-4"><button id="kosku-mode-campus" class="${BTN_ON}">Bangunan</button><button id="kosku-mode-tour" class="${BTN_OFF}">Tur kamar</button><span class="w-px bg-purple-200 mx-1"></span><button id="kosku-lvl-all" class="${BTN_OFF}">Seluruh bangunan</button><button id="kosku-lvl-l1" class="${BTN_OFF}">Lantai 1 dari atas</button><button id="kosku-lvl-l2" class="${BTN_OFF}">Lantai 2 dari atas</button><select id="kosku-room-select" class="px-3 py-2.5 rounded-xl border border-purple-200 bg-white text-xs font-bold">${rooms.length?rooms.map(r=>`<option value="${esc(r.no)}" ${String(r.no)===String(selectedRoom.no)?'selected':''}>Kamar ${esc(r.no)} · ${esc(r.tipe||'Kamar')}</option>`).join(''):'<option value="S01">Contoh kamar · Standar</option>'}</select></div></section>
      <section class="white-soft-card rounded-[22px] p-3 sm:p-4 space-y-3"><div class="relative rounded-2xl overflow-hidden bg-gradient-to-b from-[#B9D9EA] via-[#DDE8D4] to-[#8BAE79]" style="height:min(70vh,650px);min-height:390px"><div id="kosku-3d-stage" class="w-full h-full"></div><div id="kosku-3d-tenant" class="hidden absolute left-3 top-14 max-w-[230px] rounded-xl bg-white/92 backdrop-blur px-3 py-2 text-[11px] leading-5 text-[#34465A] shadow-sm pointer-events-none"></div><div id="kosku-3d-caption" class="absolute left-3 top-3 rounded-xl bg-white/90 backdrop-blur px-3 py-2 text-[11px] font-bold text-[#34465A] shadow-sm pointer-events-none">Kosku Space · Tampak 3D</div><div id="kosku-3d-fac" class="hidden absolute left-3 top-14 w-[230px] max-w-[70%] rounded-xl bg-white/95 backdrop-blur p-2.5 text-[11px] leading-5 text-[#34465A] shadow-lg"></div><div id="kosku-3d-tip" class="hidden absolute z-10 pointer-events-none px-2.5 py-1.5 rounded-lg bg-[#2E1A47] text-white text-[11px] font-bold shadow whitespace-nowrap"></div><div class="absolute right-3 top-3 flex flex-col gap-2"><button id="kosku-zoom-in" class="w-9 h-9 rounded-xl bg-white/90 shadow text-lg font-bold">+</button><button id="kosku-zoom-out" class="w-9 h-9 rounded-xl bg-white/90 shadow text-lg font-bold">−</button><button id="kosku-reset" class="w-9 h-9 rounded-xl bg-white/90 shadow text-sm font-bold">↻</button></div><div class="absolute bottom-3 left-3 rounded-lg bg-white/90 backdrop-blur px-3 py-2 text-[10px] text-[#34465A] pointer-events-none">Geser untuk putar · Scroll untuk zoom · Klik kamar untuk tur interior · Klik fasilitas untuk detail</div></div>
      <div class="flex flex-wrap items-center justify-between gap-2 px-1"><p id="kosku-3d-description" class="text-xs text-sim-textMuted">${LEVEL_TEXT[currentLevel]}</p><div class="flex flex-wrap gap-2"><button id="kosku-view-front" class="px-3 py-2 rounded-lg border border-purple-200 bg-white text-[11px] font-bold">Tampak depan</button><button id="kosku-view-top" class="px-3 py-2 rounded-lg border border-purple-200 bg-white text-[11px] font-bold">Tampak atas</button></div></div>
      <div class="flex flex-wrap items-center gap-2 px-1"><span class="text-[11px] font-bold text-sim-textMuted">Fasilitas bersama · klik untuk menuju:</span>${facChips()}</div></section>
      ${occHtml}<div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-3"><button type="button" class="kosku-card-act text-left white-soft-card rounded-2xl p-4 hover:ring-2 hover:ring-purple-300 transition" data-act="l1"><b class="text-sm text-sim-textDark">Lantai 1</b><p class="text-[11px] text-sim-textMuted mt-1">Kiri: 6 kamar Standar (kasur single, lemari, meja belajar, kipas angin; mandi di KM umum). Kanan: dapur umum dan tempat makan. Belakang: kamar mandi umum dan gudang. Depan: taman kecil.</p><span class="block mt-2 text-[11px] font-bold text-sim-accent">Klik untuk melihat →</span></button><button type="button" class="kosku-card-act text-left white-soft-card rounded-2xl p-4 hover:ring-2 hover:ring-purple-300 transition" data-act="l2"><b class="text-sm text-sim-textDark">Lantai 2</b><p class="text-[11px] text-sim-textMuted mt-1">Kiri: 6 kamar Superior (kasur queen, AC, KM dalam). Kanan: 6 kamar Deluxe (kasur king, AC, KM dalam, Smart TV, meja kerja, mini fridge). Belakang dan depan: tempat santai.</p><span class="block mt-2 text-[11px] font-bold text-sim-accent">Klik untuk melihat →</span></button><button type="button" class="kosku-card-act text-left white-soft-card rounded-2xl p-4 hover:ring-2 hover:ring-purple-300 transition" data-act="halaman"><b class="text-sm text-sim-textDark">Halaman tengah</b><p class="text-[11px] text-sim-textMuted mt-1">Ruang terbuka dengan dua tangga ke lantai 2</p><span class="block mt-2 text-[11px] font-bold text-sim-accent">Klik untuk melihat →</span></button><button type="button" class="kosku-card-act text-left white-soft-card rounded-2xl p-4 hover:ring-2 hover:ring-purple-300 transition" data-act="parkir"><b class="text-sm text-sim-textDark">Area depan</b><p class="text-[11px] text-sim-textMuted mt-1">Gerbang, jalan masuk, dan parkiran</p><span class="block mt-2 text-[11px] font-bold text-sim-accent">Klik untuk melihat →</span></button></div></div>`;
    el.querySelectorAll('.kosku-occ-row').forEach(b=>{b.onclick=()=>{selectedRoom=rooms.find(r=>String(r.no)===b.dataset.no)||first;const sel=document.getElementById('kosku-room-select');if(sel)sel.value=String(selectedRoom.no);switchMode('tour');document.getElementById('kosku-3d-stage')?.scrollIntoView({behavior:'smooth',block:'center'});};});
    paintLevelButtons();
    ensureThree(()=>{initScene();paintChips();if(pendingFac){const id=pendingFac;pendingFac=null;focusFacility(id);document.getElementById('kosku-3d-stage')?.scrollIntoView({behavior:'smooth',block:'center'});}});
    const scrollStage=()=>document.getElementById('kosku-3d-stage')?.scrollIntoView({behavior:'smooth',block:'center'});
    const setLevel=k=>{clearFocus();currentLevel=k;paintLevelButtons();switchMode('campus');};
    document.getElementById('kosku-mode-campus').onclick=()=>{clearFocus();switchMode('campus');};document.getElementById('kosku-mode-tour').onclick=()=>switchMode('tour');
    ['all','l1','l2'].forEach(k=>{document.getElementById('kosku-lvl-'+k).onclick=()=>setLevel(k);});
    el.querySelectorAll('.kosku-fac-chip').forEach(b=>{b.onclick=()=>{focusFacility(b.dataset.fac);scrollStage();};});
    el.querySelectorAll('.kosku-card-act').forEach(b=>{b.onclick=()=>{const a=b.dataset.act;if(a==='l1'||a==='l2')setLevel(a);else focusFacility(a);scrollStage();};});
    document.getElementById('kosku-room-select').onchange=e=>{selectedRoom=rooms.find(r=>String(r.no)===e.target.value)||first;switchMode('tour');};
    document.getElementById('kosku-zoom-in').onclick=()=>{radius=Math.max(7,radius*.86);updateCamera();};document.getElementById('kosku-zoom-out').onclick=()=>{radius=Math.min(60,radius*1.16);updateCamera();};
    document.getElementById('kosku-reset').onclick=()=>{if(activeMode==='campus'){clearFocus();if(currentLevel==='all'){yaw=.72;pitch=.6;radius=40;}else topView();}else{yaw=.7;pitch=.43;radius=5.7;}updateCamera();};
    document.getElementById('kosku-view-front').onclick=()=>{clearFocus();yaw=0;pitch=.22;updateCamera();};document.getElementById('kosku-view-top').onclick=()=>{clearFocus();topView();updateCamera();};
  }
  function material(color,roughness=.78,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness});}
  function block(parent,x,y,z,sx,sy,sz,color,opts={}){const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),material(color,opts.roughness??.8,opts.metalness??0));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;if(opts.label)m.userData.label=opts.label;parent.add(m);return m;}
  function cylinder(parent,x,y,z,rt,rb,h,color,segments=20){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,segments),material(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
  function sphere(parent,x,y,z,sx,sy,sz,color){const m=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),material(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;parent.add(m);return m;}
  function glow(parent,x,y,z,sx,sy,sz,color,em,inten){const m=block(parent,x,y,z,sx,sy,sz,color,{roughness:.3});m.material.emissive=new THREE.Color(em||color);m.material.emissiveIntensity=inten||.9;m.castShadow=false;return m;}
  function tagLabel(l1,l2,x,y,z,col,meta){const c=document.createElement('canvas');c.width=360;c.height=132;const t=c.getContext('2d');t.fillStyle='rgba(255,255,255,.96)';t.beginPath();if(t.roundRect)t.roundRect(6,6,348,120,20);else t.rect(6,6,348,120);t.fill();t.lineWidth=8;t.strokeStyle=col;t.stroke();t.textAlign='center';t.textBaseline='middle';
    const fit=(txt,fs,y0,color)=>{t.font='bold '+fs+'px sans-serif';while(t.measureText(txt).width>322&&fs>16){fs-=2;t.font='bold '+fs+'px sans-serif';}t.fillStyle=color;t.fillText(txt,180,y0);};
    fit(l1,48,44,'#34274f');fit(l2,32,93,col);
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false,transparent:true}));sp.position.set(x,y,z);const w=5.2;sp.scale.set(w,w*132/360,1);sp.renderOrder=10;if(meta){sp.userData=Object.assign({},meta);clickable.push(sp);}scene.add(sp);}
  const SHIRTS=[0xE57373,0x4FC3F7,0xFFB74D,0x81C784,0xBA68C8,0x4DB6AC,0xF06292,0x7986CB],PANTS=[0x37474F,0x3E4A63,0x5D4037,0x455A64],HAIRS=[0x1F1A17,0x3B2A20,0x5A3B26,0x111111],SKINS=[0xF1C9A0,0xE0AC7E,0xC68A5E,0xA9714A];
  function person(parent,x,y,z,rot,seed){const h=hashStr(seed),sh=SHIRTS[h%8],pn=PANTS[(h>>3)%4],hr=HAIRS[(h>>5)%4],sk=SKINS[(h>>7)%4];
    const p=new THREE.Group();p.position.set(x,y,z);p.rotation.y=rot;parent.add(p);
    block(p,-.09,.36,0,.14,.72,.15,pn);block(p,.09,.36,0,.14,.72,.15,pn);block(p,-.09,.04,.05,.15,.08,.26,0x2B2B2B);block(p,.09,.04,.05,.15,.08,.26,0x2B2B2B);
    block(p,0,.98,0,.38,.56,.22,sh);block(p,-.25,.96,0,.1,.5,.12,sh);block(p,.25,.96,0,.1,.5,.12,sh);block(p,-.25,.67,0,.09,.1,.1,sk);block(p,.25,.67,0,.09,.1,.1,sk);
    cylinder(p,0,1.3,0,.06,.06,.08,sk,10);sphere(p,0,1.48,0,.15,.17,.15,sk);sphere(p,0,1.55,-.025,.16,.12,.16,hr);block(p,-.055,1.5,.14,.035,.035,.02,0x222222);block(p,.055,1.5,.14,.035,.035,.02,0x222222);
    return p;}
  function paintTenantCard(room){const el=document.getElementById('kosku-3d-tenant');if(!el)return;if(!room){el.classList.add('hidden');return;}
    const o=occInfo(room),st=room.status||'Kosong',dc=o?occStr(o):st==='Perbaikan'?'#D49A2A':'#3E9B5B';let body;
    if(o)body=`<div class="text-[13px] font-extrabold text-[#2E1A47]">${esc(o.t.nama)}</div><div>Sewa: <b>${o.t.jenisSewa==='fleksibel'?'Kos Fleksibel':'Kos Bulanan'}</b></div><div>Masuk: <b>${esc(o.masuk)}</b></div><div>Keluar: <b style="color:${o.soon?'#B3261E':'#2E1A47'}">${esc(keluarTeks(o))}</b></div>`;
    else body=`<div class="font-bold">${st==='Perbaikan'?'Sedang diperbaiki':'Kamar kosong · siap disewa'}</div>`;
    el.innerHTML=`<div class="flex items-center gap-1.5 font-extrabold text-[11px] mb-0.5"><span class="inline-block w-2.5 h-2.5 rounded-full" style="background:${dc}"></span>Kamar ${esc(room.no)} · ${esc(st)}</div>${body}`;el.classList.remove('hidden');}
  // isi kamar yang sedang dihuni (tampak atas per lantai): penghuni, selimut berantakan, laptop menyala, sepatu, tas
  function occupantItems(g,type,room,occ){
    const L={Standar:{p:[.2,1.0],lump:[-.95,.72,-.35,.3,.09,.5],desk:[-1.2,.9,-1],bag:[-.12,.22,-.3]},Superior:{p:[.3,1.3],lump:[.55,.72,-.4,.6,.09,.5],desk:[1.2,.5,1],bag:[-.55,.22,-.4]},Deluxe:{p:[.2,1.3],lump:[-.2,.72,-1.0,.7,.09,.55],desk:[1.2,.55,1],bag:[.75,.22,-.95]}}[type];if(!L)return;
    const [dx,dz,sd]=L.desk;
    sphere(g,L.lump[0],L.lump[1],L.lump[2],L.lump[3],L.lump[4],L.lump[5],0xA78BDB);
    block(g,dx,.81,dz,.26,.025,.34,0x2F3438);block(g,dx+sd*.12,.95,dz,.02,.26,.34,0x1D1F22);glow(g,dx+sd*.12-sd*.012,.95,dz,.012,.21,.29,0x9AD7FF,0x5BB8FF,.9);cylinder(g,dx-sd*.05,.84,dz+.3,.045,.045,.09,0xE57373,12);
    block(g,.5,.06,1.72,.12,.1,.26,0x394867);block(g,.7,.06,1.72,.12,.1,.26,0x394867);
    block(g,L.bag[0],L.bag[1],L.bag[2],.3,.42,.2,0x5E6AD2);block(g,L.bag[0],L.bag[1]-.06,L.bag[2]+.11,.2,.18,.04,0x4A55B0);
    cylinder(g,L.p[0],.05,L.p[1],.34,.34,.02,occNum(occ),24);person(g,L.p[0],.06,L.p[1],Math.PI,room.no+(occ.t.nama||''));}
  function clearScene(){if(!scene)return;[...scene.children].forEach(o=>{if(o.isLight)return;scene.remove(o);o.traverse?.(n=>{n.geometry?.dispose();if(n.material){if(Array.isArray(n.material))n.material.forEach(m=>m.dispose());else n.material.dispose();}});});clickable=[];}
  function initScene(){const host=document.getElementById('kosku-3d-stage');if(!host||!window.THREE)return;if(renderer){renderer.dispose();host.innerHTML='';}scene=new THREE.Scene();scene.background=new THREE.Color(0xC9DFEA);scene.fog=new THREE.Fog(0xC9DFEA,42,92);camera=new THREE.PerspectiveCamera(42,host.clientWidth/host.clientHeight,.1,150);renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(host.clientWidth,host.clientHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;host.appendChild(renderer.domElement);scene.add(new THREE.HemisphereLight(0xf4f7ff,0x59634c,1.75));const sun=new THREE.DirectionalLight(0xffedcf,2.65);sun.position.set(-14,32,18);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:120});sun.shadow.bias=-.0004;scene.add(sun);raycaster=new THREE.Raycaster();pointer=new THREE.Vector2();buildCampus();updateCamera();
    const resize=()=>{if(!renderer||!host.isConnected)return;camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight);};window.addEventListener('resize',resize);
    renderer.domElement.addEventListener('pointerdown',e=>{camAnim=null;pointerDown=true;moved=false;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture?.(e.pointerId);});renderer.domElement.addEventListener('pointermove',e=>{if(!pointerDown)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;if(Math.abs(dx)+Math.abs(dy)>2)moved=true;lastX=e.clientX;lastY=e.clientY;yaw-=dx*.006;pitch=Math.max(.08,Math.min(1.52,pitch+dy*.005));updateCamera();});renderer.domElement.addEventListener('pointerup',()=>pointerDown=false);renderer.domElement.addEventListener('pointercancel',()=>pointerDown=false);renderer.domElement.addEventListener('wheel',e=>{e.preventDefault();camAnim=null;radius=Math.max(6,Math.min(70,radius+e.deltaY*.018));updateCamera();},{passive:false});renderer.domElement.addEventListener('click',e=>{if(moved||activeMode!=='campus')return;const hit=pickAt(e);if(!hit)return;const u=hit.object.userData;hideTip();
      if(u.roomNo){const rooms=(typeof store!=='undefined'&&store.rooms)||[];selectedRoom=rooms.find(x=>String(x.no)===u.roomNo)||{no:u.roomNo,tipe:u.roomType,status:'Kosong'};const sel=document.getElementById('kosku-room-select');if(sel&&[...sel.options].some(o=>o.value===String(selectedRoom.no)))sel.value=String(selectedRoom.no);switchMode('tour');}
      else if(u.facId)focusFacility(u.facId);});
    renderer.domElement.addEventListener('pointermove',e=>{if(pointerDown||activeMode!=='campus')return;const now=performance.now();if(now-lastHover<35)return;lastHover=now;const h=pickAt(e),o=h?h.object:null;if(o!==hoverObj){hoverObj=o;paintHits();}renderer.domElement.style.cursor=o?'pointer':'grab';if(o)showTip(e,tipText(o.userData));else hideTip();});
    renderer.domElement.addEventListener('pointerleave',()=>{hoverObj=null;paintHits();hideTip();});
    if(frame)cancelAnimationFrame(frame);const animate=()=>{frame=requestAnimationFrame(animate);
      if(camAnim){const k=Math.min(1,(performance.now()-camAnim.t0)/camAnim.dur),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,a=camAnim.from,b=camAnim.to,L=(p,q)=>p+(q-p)*e;yaw=L(a.yaw,b.yaw);pitch=L(a.pitch,b.pitch);radius=L(a.radius,b.radius);tgt={x:L(a.x,b.x),y:L(a.y,b.y),z:L(a.z,b.z)};updateCamera();if(k>=1)camAnim=null;}
      if(selFac&&activeMode==='campus')paintHits();
      renderer.render(scene,camera);};animate();
  }
  function updateCamera(){if(!camera)return;const target=activeMode==='tour'?new THREE.Vector3(0,.6,0):new THREE.Vector3(tgt.x,tgt.y,tgt.z);camera.position.set(target.x+radius*Math.sin(yaw)*Math.cos(pitch),target.y+radius*Math.sin(pitch),target.z+radius*Math.cos(yaw)*Math.cos(pitch));camera.lookAt(target);}
  function tree(x,z,size=1){cylinder(scene,x,.38,z,.34*size,.42*size,.7*size,0x795338);for(let i=0;i<3;i++)sphere(scene,x+(i-1)*.28*size,.95*size,z+(i%2)*.22*size,.55*size,.65*size,.52*size,[0x3c8b54,0x4f9c5b,0x2f7548][i]);}
  function windowPanel(x,y,z,w=1.15){block(scene,x,y,z,w,.82,.055,0x75B7D2,{metalness:.12});block(scene,x,y,z-.045,.055,.9,.07,0xF5F1E8);block(scene,x,y,z-.045,w,.055,.07,0xF5F1E8);}
  // ===== Bangunan courtyard 2 lantai: kiri-kanan = sayap kamar, depan-belakang = penghubung =====
  const WH=3.2, FH=3.4, WALL=0xF3F0E9, DARK=0x3E3E42, GLASS=0x9CC3CF, PFX={Standar:'S',Superior:'U',Deluxe:'D'};
  // ===== Fasilitas bersama yang bisa diklik di 3D (id sama dengan menu Fasilitas Umum) =====
  // box = [x, y tengah, z, lebar, tinggi, dalam]; cam = tujuan kamera saat fokus
  const FAC3D={
    dapur:{name:'Dapur Umum',level:'l1',img:'dapur-umum',boxes:[[11,1.6,-4.5,4.2,3.2,8.8]],cam:{x:11,y:.8,z:-4.5,r:15,p:1.05,yaw:-.55}},
    makan:{name:'Tempat Makan',level:'l1',img:'tempat-makan',boxes:[[11,1.6,4.5,4.2,3.2,8.8]],cam:{x:11,y:.8,z:4.5,r:15,p:1.05,yaw:-.55}},
    santai:{name:'Tempat Santai',level:'l2',img:'tempat-santai',boxes:[[0,FH+1.6,-6.25,15,3.2,5.5],[-4.75,FH+1.6,6.25,5.5,3.2,5.5],[4.75,FH+1.6,6.25,5.5,3.2,5.5]],cam:{x:0,y:FH+.8,z:0,r:26,p:1.15,yaw:0}},
    taman:{name:'Taman Kecil',level:'l1',img:'taman-kecil',boxes:[[-4.75,1.2,6.25,5.5,2.4,5.5],[4.75,1.2,6.25,5.5,2.4,5.5]],cam:{x:0,y:.5,z:6.25,r:20,p:1.1,yaw:0}},
    'km-umum':{name:'Kamar Mandi Umum',level:'l1',img:'km-umum',boxes:[[-3.75,1.6,-7,7.5,3.2,4]],cam:{x:-3.75,y:.8,z:-7,r:14,p:1.1,yaw:.2}},
    gudang:{name:'Gudang',level:'l1',img:'gudang',boxes:[[3.75,1.6,-7,7.5,3.2,4]],cam:{x:3.75,y:.8,z:-7,r:14,p:1.1,yaw:-.2}},
    halaman:{name:'Halaman Tengah',level:'l1',img:'halaman-tengah',boxes:[[0,1.7,0,15,3.4,7]],cam:{x:0,y:.8,z:0,r:20,p:1.1,yaw:.4}},
    parkir:{name:'Gerbang & Area Parkir',level:'l1',img:'parkir',boxes:[[0,1,16.5,40,2,7],[0,1.2,11.5,6,2.4,4.5]],cam:{x:0,y:.5,z:14.5,r:28,p:.95,yaw:.3}}
  };
  const LV_NAME={l1:'Lantai 1',l2:'Lantai 2'};
  const defTarget=()=>({x:0,y:currentLevel==='l2'?3.4:1.4,z:0});
  // kotak transparan penangkap klik; menyala saat disorot/dipilih
  function addHit(x,y,z,sx,sy,sz,meta,parent){
    const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),new THREE.MeshBasicMaterial({color:0x7B3FE4,transparent:true,opacity:0,depthWrite:false}));
    m.position.set(x,y,z);m.userData=Object.assign({},meta);
    const ed=new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry),new THREE.LineBasicMaterial({color:0x7B3FE4,transparent:true,opacity:0,depthTest:false}));
    ed.renderOrder=9;m.add(ed);m.userData.edge=ed;(parent||scene).add(m);clickable.push(m);return m;}
  function addFacilityHits(lv){Object.entries(FAC3D).forEach(([id,d])=>{if(d.level==='l2'&&lv==='l1')return;d.boxes.forEach(b=>addHit(b[0],b[1],b[2],b[3],b[4],b[5],{facId:id}));});}
  function paintHits(){const hu=(hoverObj&&hoverObj.userData)||{};const pulse=.2+.1*Math.sin(performance.now()/260);
    clickable.forEach(m=>{const u=m.userData,ed=u.edge;if(!ed)return;const sel=!!(u.facId&&u.facId===selFac),hov=!!((u.facId&&u.facId===hu.facId)||(u.roomNo&&u.roomNo===hu.roomNo));m.material.opacity=sel?pulse:hov?.2:0;ed.material.opacity=(sel||hov)?1:0;});}
  function paintChips(){document.querySelectorAll('.kosku-fac-chip').forEach(b=>{const on=b.dataset.fac===selFac;b.className='kosku-fac-chip px-3 py-1.5 rounded-full border text-[11px] font-bold transition '+(on?'bg-sim-accent text-white border-sim-accent':'bg-purple-50 text-sim-textDark border-purple-200 hover:bg-purple-100');});}
  function facChips(){return Object.entries(FAC3D).map(([id,d])=>`<button type="button" class="kosku-fac-chip px-3 py-1.5 rounded-full border text-[11px] font-bold bg-purple-50 text-sim-textDark border-purple-200" data-fac="${id}">${esc(d.name)}</button>`).join('');}
  function facData(id){const L=(typeof store!=='undefined'&&store.facilities)||[];const f=L.find(x=>x.id===id)||{},d=FAC3D[id]||{};return {id,name:f.name||d.name||id,lokasi:f.lokasi||'',hours:f.hours||'',isi:f.isi||[],image:f.image||('assets/'+(d.img||'dapur-umum')+'.svg'),description:f.description||''};}
  function hideFacCard(){document.getElementById('kosku-3d-fac')?.classList.add('hidden');}
  function deselect(){selFac=null;hideFacCard();paintHits();paintChips();}
  function clearFocus(){camAnim=null;tgt=defTarget();deselect();}
  function paintFacCard(id){const el=document.getElementById('kosku-3d-fac');if(!el)return;const f=facData(id);
    el.innerHTML=`<div class="relative"><img src="${esc(f.image)}" alt="${esc(f.name)}" class="w-full h-24 object-cover rounded-lg bg-purple-50" onerror="this.style.display='none'"><button type="button" id="kosku-fac-close" class="absolute top-1 right-1 w-6 h-6 rounded-full bg-white/90 text-xs font-bold shadow" aria-label="Tutup">✕</button></div><div class="text-[13px] font-extrabold text-[#2E1A47] mt-2">${esc(f.name)}</div>${f.lokasi?`<div class="font-bold text-[#7B3FE4]">📍 ${esc(f.lokasi)}</div>`:''}${f.hours?`<div>Jam: <b>${esc(f.hours)}</b></div>`:''}${f.isi.length?`<div class="flex flex-wrap gap-1 mt-1">${f.isi.slice(0,4).map(x=>`<span class="px-1.5 py-0.5 rounded-md bg-purple-50 text-[10px] font-bold">${esc(x)}</span>`).join('')}</div>`:''}<button type="button" id="kosku-fac-detail" class="mt-2 w-full px-3 py-2 rounded-lg bg-sim-accent text-white text-[11px] font-bold">Detail &amp; tata tertib</button>`;
    el.classList.remove('hidden');
    document.getElementById('kosku-fac-close').onclick=deselect;
    document.getElementById('kosku-fac-detail').onclick=()=>{window.__fasScrollTo=id;if(typeof setPage==='function')setPage('fasilitas');};}
  // terbang ke fasilitas: pindah lantai bila perlu, sorot, tampilkan kartu info
  function focusFacility(id){const d=FAC3D[id];if(!d)return false;
    if(!scene||!window.THREE){pendingFac=id;return true;}
    const wasCampus=activeMode==='campus',from={yaw,pitch,radius,x:tgt.x,y:tgt.y,z:tgt.z};
    selFac=id;
    if(!wasCampus||currentLevel!==d.level){currentLevel=d.level;paintLevelButtons();switchMode('campus');}
    if(wasCampus){yaw=from.yaw;pitch=from.pitch;radius=from.radius;tgt={x:from.x,y:from.y,z:from.z};}
    const wrap=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;};
    camAnim={t0:performance.now(),dur:950,from:{yaw,pitch,radius,x:tgt.x,y:tgt.y,z:tgt.z},to:{yaw:yaw+wrap(d.cam.yaw-yaw),pitch:d.cam.p,radius:d.cam.r,x:d.cam.x,y:d.cam.y,z:d.cam.z}};
    updateCamera();paintHits();paintChips();paintFacCard(id);
    const f=facData(id),cap=document.getElementById('kosku-3d-caption');if(cap)cap.textContent=`${f.name} · ${LV_NAME[d.level]} · tampak dari atas`;
    const ds=document.getElementById('kosku-3d-description');if(ds)ds.textContent=f.description||LEVEL_TEXT[d.level];
    return true;}
  function showTip(e,text){const tip=document.getElementById('kosku-3d-tip'),host=document.getElementById('kosku-3d-stage');if(!tip||!host)return;const r=host.getBoundingClientRect();tip.textContent=text;tip.classList.remove('hidden');tip.style.left=Math.min(Math.max(8,e.clientX-r.left+14),Math.max(8,r.width-tip.offsetWidth-8))+'px';tip.style.top=Math.max(8,e.clientY-r.top+14)+'px';}
  function hideTip(){document.getElementById('kosku-3d-tip')?.classList.add('hidden');}
  function pickAt(e){if(!renderer||!clickable.length)return null;const r=renderer.domElement.getBoundingClientRect();pointer.x=((e.clientX-r.left)/r.width)*2-1;pointer.y=-((e.clientY-r.top)/r.height)*2+1;raycaster.setFromCamera(pointer,camera);const h=raycaster.intersectObjects(clickable,false).find(x=>x.object.userData.roomNo||x.object.userData.facId);return h||null;}
  function tipText(u){if(u.facId)return (FAC3D[u.facId]?.name||'Fasilitas')+' · klik untuk fokus';const rooms=(typeof store!=='undefined'&&store.rooms)||[];const r=rooms.find(x=>String(x.no)===u.roomNo);const o=r?occInfo(r):null;return `Kamar ${u.roomNo} · ${r?.status||'Kosong'}${o?' · '+o.first:''} · klik untuk tur`;}

  function label(text,x,y,z,col,meta){const s0=String(text);const c=document.createElement('canvas');c.width=320;c.height=96;const t=c.getContext('2d');t.fillStyle='rgba(255,255,255,.93)';t.beginPath();if(t.roundRect)t.roundRect(6,10,308,76,18);else t.rect(6,10,308,76);t.fill();t.lineWidth=6;t.strokeStyle=col;t.stroke();let fs=42;t.font='bold '+fs+'px sans-serif';while(t.measureText(s0).width>284&&fs>20){fs-=2;t.font='bold '+fs+'px sans-serif';}t.fillStyle='#34274f';t.textAlign='center';t.textBaseline='middle';t.fillText(s0,160,49);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false,transparent:true}));s.position.set(x,y,z);const w=s0.length>5?3.4:2.2;s.scale.set(w,w*96/320,1);s.renderOrder=10;if(meta){s.userData=Object.assign({},meta);clickable.push(s);}scene.add(s);}
  function hipRoof(cx,cz,L,W,axis,y,h,color){
    const k=Math.max(0,L/2-W/2);const a=[-L/2,0,-W/2],b=[L/2,0,-W/2],c=[L/2,0,W/2],d=[-L/2,0,W/2],r1=[-k,h,0],r2=[k,h,0];
    const tris=[d,c,r2, d,r2,r1, b,a,r1, b,r1,r2, a,d,r1, c,b,r2];
    const pos=new Float32Array(tris.length*3);tris.forEach((v,i)=>pos.set(v,i*3));
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.computeVertexNormals();
    const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color,roughness:.62,side:THREE.DoubleSide}));
    m.position.set(cx,y,cz);m.rotation.y=axis==='z'?Math.PI/2:0;m.castShadow=true;m.receiveShadow=true;scene.add(m);
    block(scene,cx,y-.06,cz,axis==='z'?W:L,.12,axis==='z'?L:W,0xE8E4DC);
  }
  function car(x,z,paint,rot=0){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;scene.add(g);
    block(g,0,.48,0,1.72,.48,3.25,paint,{roughness:.34,metalness:.18});block(g,0,.82,-.02,1.42,.62,1.72,paint,{roughness:.32,metalness:.16});block(g,0,.91,-.02,1.30,.48,1.48,0x8DB9C8,{roughness:.16,metalness:.12});
    for(const wx of [-.91,.91])for(const wz of [-.98,.98]){const w=cylinder(g,wx,.27,wz,.25,.25,.16,0x202326,20);w.rotation.z=Math.PI/2;}
    for(const wx of [-.55,.55]){block(g,wx,.54,-1.62,.22,.18,.08,0xF6E7B8);block(g,wx,.54,1.62,.22,.16,.08,0xB94D42);}}
  // tangga dari halaman tengah ke lantai 2 (sepanjang sisi dalam sayap kiri/kanan)
  function stairs(sx){for(let i=0;i<17;i++){const top=(i+1)*.2;block(scene,sx*6.8,top/2,3.0-i*.4,1.1,top,.4,0xCFC8BA);}}
  function railing(by,x,z,len,axis){block(scene,x,by+.55,z,axis==='x'?len:.04,.9,axis==='x'?.04:len,GLASS,{roughness:.2,metalness:.1});block(scene,x,by+1.02,z,axis==='x'?len:.08,.06,axis==='x'?.08:len,0x6B4A35);}
  function sofa(x,y,z,len,rot,color){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=rot;scene.add(g);block(g,0,.25,0,len,.5,.9,color);block(g,0,.65,-.38,len,.5,.18,color);block(g,-len/2+.1,.45,0,.2,.35,.9,color);block(g,len/2-.1,.45,0,.2,.35,.9,color);for(let i=0;i<Math.floor(len/.8);i++)block(g,-len/2+.5+i*.8,.55,.05,.6,.12,.5,0xF3EFE7);}
  function bean(x,y,z,col){sphere(scene,x,y+.3,z,.45,.32,.45,col);}
  function plant(x,y,z){cylinder(scene,x,y+.25,z,.25,.2,.5,0xA87650,14);sphere(scene,x,y+.8,z,.38,.42,.38,0x4F8B58);}
  function table(x,y,z,w,d,h=.42){block(scene,x,y+h,z,w,.07,d,0xB88D65);for(const dx of [-1,1])for(const dz of [-1,1])block(scene,x+dx*(w/2-.08),y+h/2,z+dz*(d/2-.08),.07,h,.07,0x79563E);}
  function buildRoom(d,by,furnish,room,type){
    const std=type==='Standar',sup=type==='Superior',dlx=type==='Deluxe';
    const g=new THREE.Group();g.position.set(d.x,by,d.z);g.rotation.y=d.theta;scene.add(g);
    const occ=occInfo(room);
    const stat=occ?(occ.soon?0xE8B4BC:0xC9BBE3):room.status==='Perbaikan'?0xE6C27E:0xC49A6C;
    block(g,0,.02,0,2.9,.04,3.9,stat);
    block(g,-1.5,WH/2,0,.12,WH,4.12,WALL);block(g,1.5,WH/2,0,.12,WH,4.12,WALL);
    block(g,0,WH/2,-2,3.12,WH,.14,WALL);
    block(g,-.625,WH/2,2,1.75,WH,.12,WALL);block(g,1.325,WH/2,2,.35,WH,.12,WALL);block(g,.7,2.7,2,.9,1.0,.12,WALL);
    {const wm=block(g,.2,1.8,-2.09,1.5,1.2,.04,occ?0xFFE9B0:0x7FB9D4,{roughness:.15,metalness:.1});if(occ){wm.material.emissive=new THREE.Color(0xFFC857);wm.material.emissiveIntensity=.85;block(g,-.48,1.8,-2.04,.34,1.25,.05,0xB79AE8);block(g,.88,1.8,-2.04,.34,1.25,.05,0xB79AE8);}}
    block(g,.2,2.43,-2.11,1.62,.06,.05,DARK);block(g,.2,1.17,-2.11,1.62,.06,.05,DARK);block(g,-.62,1.8,-2.11,.06,1.32,.05,DARK);block(g,1.02,1.8,-2.11,.06,1.32,.05,DARK);
    block(g,-1.05,WH/2,-2.1,.35,WH,.05,0x5B5A5F);
    block(g,.2,.95,-2.28,1.55,.24,.32,DARK);block(g,.2,1.12,-2.28,1.45,.14,.26,0x5C9A57);
    if(sup||dlx){block(g,-.4,.45,-2.3,.7,.7,.4,0xD9DCDD);block(g,-.4,.8,-2.3,.5,.02,.3,0x9AA3A8);}  // outdoor unit AC di fasad
    const dg=new THREE.Group();dg.position.set(1.15,0,2);dg.rotation.y=-1.45;block(dg,-.45,1.05,0,.9,2.1,.04,0x6B4A35);g.add(dg);
    // kamar mandi dalam hanya untuk Superior dan Deluxe (Standar memakai KM umum)
    if(!std){block(g,-.825,.045,1.15,1.3,.04,1.7,0xCFE0E2);block(g,-.15,1.3,1.15,.1,2.6,1.7,0xE6E8E3);block(g,-1.2,1.3,.3,.6,2.6,.1,0xE6E8E3);}
    // papan status di dinding sisi pintu: ungu terisi, merah segera keluar, hijau kosong, kuning perbaikan
    block(g,-.4,1.75,2.09,.55,.22,.03,occ?occNum(occ):room.status==='Perbaikan'?0xD49A2A:0x3E9B5B,{roughness:.5});
    if(occ)glow(g,-.4,2.1,2.1,.14,.14,.06,0xFFE9B0,0xFFC857,1);
    if(furnish){
      const router=(x,y,z)=>{block(g,x,y,z,.3,.05,.2,0xF4F4F4);block(g,x-.1,y+.15,z,.02,.25,.02,0x333333);block(g,x+.1,y+.15,z,.02,.25,.02,0x333333);};
      const ac=(x)=>{block(g,x,2.55,-1.88,1.0,.3,.18,0xF5F7F8);block(g,x,2.42,-1.78,.8,.03,.04,0x7FB3E0);};
      const chair=(x,z)=>{block(g,x,.45,z,.4,.06,.4,0x2F3438);block(g,x,.75,z+.18,.4,.55,.05,0x2F3438);};
      if(std){
        // kasur single, lemari, meja belajar, kipas angin, WiFi
        block(g,-.95,.25,-1.0,.9,.35,2.0,0x76543F);block(g,-.95,.5,-.95,.84,.18,1.9,0xF3EFE7);block(g,-.95,.62,-.5,.86,.08,1.0,0xC5D0D4);block(g,-.95,.9,-1.95,.92,.9,.08,0x805A43);block(g,-.95,.65,-1.7,.55,.12,.35,0xFFFDF7);
        block(g,-.35,.3,-1.75,.4,.5,.4,0xA77B55);
        block(g,1.15,1,-1.4,.6,2.0,1.2,0xA77B55);router(1.15,2.05,-1.4);
        block(g,-1.2,.75,.9,.55,.06,1.1,0xB88D65);block(g,-1.2,.38,.9,.5,.7,.06,0x79563E);block(g,-1.2,.82,.5,.3,.03,.22,0x2F3438);chair(-.65,.9);
        cylinder(g,.85,.04,.2,.22,.22,.08,0x4A4F55,20);cylinder(g,.85,.7,.2,.035,.035,1.3,0x9AA3A8,10);const fh=cylinder(g,.85,1.4,.2,.3,.3,.07,0xD9E2E6,24);fh.rotation.x=Math.PI/2;
      }else{
        // kamar mandi dalam
        block(g,-1.15,.25,1.7,.4,.45,.55,0xF8F7F2);block(g,-1.15,.55,1.9,.4,.45,.18,0xF1F1EC);
        cylinder(g,-.55,.07,1.55,.34,.34,.06,0xF2F4F2,20);cylinder(g,-.55,2.1,1.85,.04,.04,.5,0xAAB5B7,10);
        block(g,-1.3,.8,.6,.45,.1,.35,0xA88A70);cylinder(g,-1.3,.9,.6,.15,.15,.08,0xFFFFFF,16);
      }
      if(sup){
        // kasur queen, AC, lemari, meja belajar, WiFi
        block(g,.55,.25,-1.0,1.6,.35,2.0,0x76543F);block(g,.55,.5,-.95,1.52,.18,1.9,0xF3EFE7);block(g,.55,.62,-.5,1.54,.08,1.0,0x9FB1C2);block(g,.55,.9,-1.95,1.6,.9,.08,0x805A43);
        block(g,.2,.65,-1.7,.55,.12,.35,0xFFFDF7);block(g,.9,.65,-1.7,.55,.12,.35,0xFFFDF7);block(g,-.6,.3,-1.75,.4,.5,.4,0xA77B55);
        ac(.55);block(g,-1.15,1,-.45,.6,2.0,1.1,0xA77B55);router(-1.15,2.05,-.45);
        block(g,1.2,.75,.5,.55,.06,.9,0xB88D65);block(g,1.2,.38,.5,.5,.7,.06,0x79563E);block(g,1.2,.82,.2,.3,.03,.22,0x2F3438);chair(.7,.5);
      }
      if(dlx){
        // kasur king (kepala di dinding kiri), AC, Smart TV, lemari, meja kerja, mini fridge, WiFi
        block(g,-.45,.25,-1.0,2.0,.35,1.8,0x76543F);block(g,-.45,.5,-1.0,1.92,.18,1.72,0xF3EFE7);block(g,0,.62,-1.0,1.0,.08,1.74,0x9EADA1);block(g,-1.4,.9,-1.0,.08,.9,1.8,0x805A43);
        block(g,-1.15,.65,-1.55,.35,.12,.55,0xFFFDF7);block(g,-1.15,.65,-.45,.35,.12,.55,0xFFFDF7);block(g,-1.2,.3,.05,.3,.5,.3,0xA77B55);
        ac(-.4);block(g,1.05,1,-1.7,.9,2.0,.6,0xA77B55);router(1.05,2.05,-1.7);
        block(g,1.3,.28,-.7,.4,.56,1.0,0xA77B55);block(g,1.45,1.25,-.7,.05,.7,1.2,0x1D1F22);
        block(g,1.2,.75,.55,.6,.06,1.0,0xB88D65);block(g,1.45,.38,.55,.06,.7,.9,0x79563E);block(g,1.2,.82,.4,.3,.03,.22,0x2F3438);chair(.65,.55);block(g,1.15,.3,.2,.45,.6,.45,0xE9EDEE);
      }
    }
    if(furnish&&occ)occupantItems(g,type,room,occ);
    addHit(0,WH/2,0,3,3.2,4,{roomNo:String(room.no),roomType:type},g);
  }
  function placeRooms(by,furnish,rooms,counters,type,x,theta){
    for(let i=0;i<6;i++){const z=-7.5+3*i;const arr=rooms.filter(r=>String(r.tipe||'').toLowerCase().includes(type.toLowerCase())).sort((a,b)=>String(a.no).localeCompare(String(b.no),undefined,{numeric:true}));const n=counters[type]=(counters[type]??-1)+1;
      const room=arr[n]||{no:`${PFX[type]}${String(n+1).padStart(2,'0')}`,tipe:type,status:'Kosong'};
      buildRoom({x,z,theta},by,furnish,room,type);
      if(furnish){const oc=occInfo(room);if(oc)tagLabel(`${room.no} · ${oc.first}`,oc.keluar?`Keluar ${oc.keluar}`:'Keluar: -',x,by+WH+.5,z,occStr(oc),{roomNo:String(room.no),roomType:type});else label(room.no,x,by+WH+.5,z,room.status==='Perbaikan'?'#D49A2A':'#3E9B5B',{roomNo:String(room.no),roomType:type});}}
  }
  // Lantai 1 belakang: kamar mandi umum dan gudang (4 modul)
  function buildUtility(by,furnish){
    block(scene,0,by+WH/2,-9,15,WH,.14,WALL);
    [-7.5,-3.75,0,3.75,7.5].forEach(x=>block(scene,x,by+WH/2,-7,.12,WH,4.12,WALL));
    const mods=[['KM Umum',-5.625],['KM Umum',-1.875],['Gudang',1.875],['Gudang',5.625]];
    mods.forEach(([nm,cx])=>{const km=nm==='KM Umum';
      block(scene,cx,by+.02,-7,3.6,.04,3.9,km?0xCFE0E2:0xB9B3A8);
      block(scene,cx,by+1.9,-9.09,1.4,.9,.04,0x7FB9D4,{roughness:.15});
      block(scene,cx-1.1625,by+WH/2,-5,1.425,WH,.12,WALL);block(scene,cx+1.1625,by+WH/2,-5,1.425,WH,.12,WALL);block(scene,cx,by+2.7,-5,.9,1.0,.12,WALL);
      const dg=new THREE.Group();dg.position.set(cx+.45,by,-5);dg.rotation.y=-1.45;block(dg,-.45,1.05,0,.9,2.1,.04,0x6B4A35);scene.add(dg);
      if(furnish){
        if(km){block(scene,cx,by+1.0,-8.2,.06,2.0,1.6,0xE6E8E3);for(const dx of [-.9,.9]){block(scene,cx+dx,by+.25,-8.55,.4,.45,.55,0xF8F7F2);block(scene,cx+dx,by+.55,-8.8,.4,.45,.18,0xF1F1EC);block(scene,cx+dx*1.5,by+.8,-5.6,.5,.1,.4,0xA88A70);cylinder(scene,cx+dx*1.5,by+.9,-5.6,.15,.15,.08,0xFFFFFF,16);}}
        else{block(scene,cx,by+1.0,-8.7,3.4,2.0,.5,0x8D949A);for(let i=0;i<4;i++)block(scene,cx-1.2+i*.8,by+.3,-6.8+(i%2)*.9,.6,.5,.6,0xB48A5E);cylinder(scene,cx+1.2,by+.45,-5.9,.3,.3,.9,0x3C6EA5,16);}
        label(nm,cx,by+WH+.5,-7,km?'#3E8FB0':'#8A6A4A',{facId:km?'km-umum':'gudang'});
      }
    });
  }
  // Lantai 1 kanan: dapur umum dan tempat makan (satu ruang terbuka)
  function buildHall(by,furnish){
    block(scene,13,by+WH/2,0,.14,WH,18.1,WALL);
    for(const z of [-9,9])block(scene,11,by+WH/2,z,4.1,WH,.14,WALL);
    [-7.5,-4.5,-1.5,1.5,4.5,7.5].forEach(z=>block(scene,13.09,by+1.9,z,.04,1.0,1.6,0x7FB9D4,{roughness:.15}));
    [[-7.2,3.6],[0,7.2],[7.2,3.6]].forEach(([z,len])=>{const m=block(scene,9,by+WH/2,z,.06,WH,len,GLASS,{roughness:.1});m.material.transparent=true;m.material.opacity=.3;m.material.depthWrite=false;m.castShadow=false;});
    block(scene,11,by+.02,-4.5,4,.04,8.8,0xDCD6CC);block(scene,11,by+.02,4.5,4,.04,8.8,0xC9A57A);
    if(furnish){
      block(scene,12.5,by+.45,-3.9,.7,.9,7.4,0xC6A982);block(scene,12.5,by+.93,-3.9,.76,.06,7.4,0x4C5559);
      block(scene,12.5,by+.97,-6.6,.5,.04,.7,0xB9C0C2);block(scene,12.5,by+.97,-2.6,.6,.04,.7,0x222222);cylinder(scene,12.5,by+1.0,-2.9,.12,.12,.03,0x555555,14);cylinder(scene,12.5,by+1.0,-2.3,.12,.12,.03,0x555555,14);
      block(scene,12.35,by+.95,-8.4,.7,1.9,.7,0xE9EDEE);block(scene,12.75,by+2.0,-3.9,.35,.7,7.4,0xA77B55);
      block(scene,10.4,by+.45,-4.5,1.1,.9,3.0,0xC6A982);block(scene,10.4,by+.93,-4.5,1.2,.06,3.1,0x4C5559);
      for(const z of [-5.5,-4.5,-3.5])cylinder(scene,9.6,by+.35,z,.18,.18,.7,0x76543A,14);
      for(const tz of [2.2,6.8]){table(11,by,tz,1.0,2.6,.72);for(const dz of [-.8,0,.8])for(const cx of [10.0,12.0])block(scene,cx,by+.25,tz+dz,.4,.5,.4,0x76543A);}
      label('Dapur Umum',11,by+WH+.5,-4.5,'#C0782E',{facId:'dapur'});label('Tempat Makan',11,by+WH+.5,4.5,'#3E9B5B',{facId:'makan'});
    }
  }
  // Lantai 2: tempat santai (belakang dan depan)
  function buildLounge(by,furnish,cx,cz,w,d,back){
    block(scene,cx,by+.02,cz,w-.1,.04,d-.1,0xB89570);
    if(!furnish)return;
    if(back){
      block(scene,0,by+.3,-8.6,2.6,.6,.5,0xA77B55);block(scene,0,by+1.05,-8.6,1.9,1.0,.06,0x1D1F22);
      block(scene,0,by+.05,-6.8,7,.02,3.2,0xE8DDCB);
      sofa(0,by,-6.2,3.0,Math.PI,0x83988D);sofa(-4.8,by,-6.8,2.4,Math.PI/2,0x9FB1C2);sofa(4.8,by,-6.8,2.4,-Math.PI/2,0x9FB1C2);
      table(0,by,-7.4,1.4,.8);bean(-2.9,by,-4.9,0xE0A96D);bean(2.9,by,-4.9,0xC98AA0);bean(-3.2,by,-8.2,0x8FB5A0);
      plant(-7,by,-8.5);plant(7,by,-8.5);plant(-6.9,by,-4.4);plant(6.9,by,-4.4);
      label('Tempat Santai',0,by+WH+.5,-6.2,'#8E596F',{facId:'santai'});
    }else{
      block(scene,cx,by+.05,cz,3.4,.02,3.4,0xE8DDCB);
      sofa(cx,by,8.0,3.0,Math.PI,0x83988D);table(cx,by,6.3,1.2,.8);
      bean(cx-1.8,by,5.0,0xE0A96D);bean(cx+1.8,by,5.0,0xC98AA0);bean(cx+(cx<0?-1:1)*1.9,by,7.0,0x8FB5A0);
      plant(cx-2.3,by,8.5);plant(cx+2.3,by,8.5);
      label('Tempat Santai',cx,by+WH+.5,cz,'#8E596F',{facId:'santai'});
    }
  }
  function buildFloor(level,by,furnish,rooms,counters){
    const L1=level==='l1';
    const slabs=[[-10.25,0,5.5,18],[10.25,0,5.5,18],[0,-6.25,15,5.5]];
    if(!L1)slabs.push([-4.75,6.25,5.5,5.5],[4.75,6.25,5.5,5.5]);
    slabs.forEach(s=>block(scene,s[0],by-.1,s[1],s[2],.2,s[3],0xBDB6AA));
    [[-8.25,0,1.5,18],[8.25,0,1.5,18],[0,-4.25,15,1.5]].forEach(s=>block(scene,s[0],by+.015,s[1],s[2],.03,s[3],0xD9D4C8));
    const cols=[];
    [-7.5,-5,-2.5,0,2.5,5,7.5].forEach(x=>cols.push([x,-3.55]));
    [-1.75,0,1.75].forEach(z=>{cols.push([-7.55,z]);cols.push([7.55,z]);});
    [-7.5,-4.75,-2,2,4.75,7.5].forEach(x=>{cols.push([x,3.55]);cols.push([x,8.95]);});
    if(!L1)[-7.5,-3.75,0,3.75,7.5].forEach(x=>cols.push([x,-8.95]));
    cols.forEach(c=>block(scene,c[0],by+WH/2,c[1],.18,WH,.18,0xE8E4DC));
    if(!L1){
      railing(by,0,-3.5,12.4,'x');railing(by,0,-9,15,'x');
      railing(by,-7.55,0,7,'z');railing(by,7.55,0,7,'z');
      for(const x of [-8.25,8.25])for(const z of [-9,9])railing(by,x,z,1.5,'x');
      for(const x of [-4.75,4.75]){railing(by,x,3.5,5.5,'x');railing(by,x,9,5.5,'x');}
      railing(by,-2,6.25,5.5,'z');railing(by,2,6.25,5.5,'z');
    }
    if(L1){
      placeRooms(by,furnish,rooms,counters,'Standar',-11,Math.PI/2);
      buildHall(by,furnish);buildUtility(by,furnish);
    }else{
      placeRooms(by,furnish,rooms,counters,'Superior',-11,Math.PI/2);
      placeRooms(by,furnish,rooms,counters,'Deluxe',11,-Math.PI/2);
      buildLounge(by,furnish,0,-6.25,15,5.5,true);buildLounge(by,furnish,-4.75,6.25,5.5,5.5,false);buildLounge(by,furnish,4.75,6.25,5.5,5.5,false);
    }
  }
  // Lantai 1 depan: taman kecil (di bawah tempat santai lantai 2)
  function buildGarden(furnish){
    [-4.75,4.75].forEach((cx,k)=>{const sg=k?1:-1;
      block(scene,cx,-.03,6.25,5.5,.05,5.5,0x7DB35F);
      for(let i=0;i<5;i++)block(scene,cx-sg*1.6+sg*i*.8,.0,4.4+i*.85,.55,.04,.45,0xCFC8BA);
      block(scene,cx,.12,8.6,5,.24,.5,0x8A6A4A);
      for(let i=0;i<9;i++)sphere(scene,cx-2.1+i*.52,.32,8.6,.16,.14,.16,[0xF0C55B,0xE58C9A,0xF4E8B2,0xC7A6F0][i%4]);
      cylinder(scene,cx+sg*1.6,.02,6.6,.95,.95,.05,0xCFC8BA,24);cylinder(scene,cx+sg*1.6,.045,6.6,.78,.78,.05,0x45B4D8,24);
      for(const [dx,dz] of [[-2.2,4.0],[2.2,4.0],[-sg*2.2,5.6]])sphere(scene,cx+dx,.3,dz,.45,.32,.45,0x3F8F4F);
      tree(cx-sg*1.9,5.4,.8);
      block(scene,cx-sg*.2,.4,5.0,1.4,.1,.45,0x936747);for(const dx of [-.55,.55])block(scene,cx-sg*.2+dx,.18,5.0,.1,.36,.1,0x51473D);
      block(scene,cx,.3,9,5.5,.6,.08,0xE8E4DC);
      if(furnish)label('Taman Kecil',cx,WH+.5,6.25,'#3E9B5B',{facId:'taman'});
    });
  }
  function buildCampus(){clearScene();activeMode='campus';scene.background=new THREE.Color(0xC9DFEA);scene.fog=new THREE.Fog(0xC9DFEA,70,150);
    const rooms=(typeof store!=='undefined'&&store.rooms)||[];const lv=currentLevel;const showRoofs=lv==='all';
    block(scene,0,-.3,2,70,.5,64,0x75A85D);
    block(scene,0,-.015,0,15,.05,7,0xD9CDB5);block(scene,0,-.01,6.25,4,.05,5.5,0xCFC6B3);
    block(scene,0,-.02,12.5,4,.05,7,0x6E7378);block(scene,0,-.02,16.5,40,.05,7,0x777D83);
    for(const x of [-15,-12,-9,9,12,15])block(scene,x,.01,16.5,.08,.02,4.4,0xE9E6D9);
    const counters={};
    buildFloor('l1',0,lv==='l1',rooms,counters);
    if(lv!=='l1')buildFloor('l2',FH,lv==='l2',rooms,counters);
    buildGarden(lv==='l1');
    if(lv==='l1'){label('Halaman Tengah',0,3.7,0,'#3E7B8F',{facId:'halaman'});label('Area Parkir',0,3.3,16.5,'#6B7280',{facId:'parkir'});}
    if(showRoofs){const ry=FH+WH,rc=0x474B53;hipRoof(-10.25,0,19.4,7,'z',ry,2,rc);hipRoof(10.25,0,19.4,7,'z',ry,2,rc);hipRoof(0,-6.25,17,7,'x',ry,2,rc);hipRoof(-4.75,6.25,6.4,6.4,'x',ry,1.9,rc);hipRoof(4.75,6.25,6.4,6.4,'x',ry,1.9,rc);}
    stairs(-1);stairs(1);
    // halaman tengah: pot tanaman dan bangku (tanpa pohon kelapa)
    for(const x of [-3.2,3.2]){block(scene,x,.25,-1.6,1.6,.5,.7,0x8A6A4A);for(let i=0;i<3;i++)sphere(scene,x-.5+i*.5,.7,-1.6,.32,.3,.32,0x4F8B58);block(scene,x,.4,1.6,1.6,.1,.45,0x936747);for(const dx of [-.6,.6])block(scene,x+dx,.18,1.6,.1,.36,.1,0x51473D);}
    // gerbang, pagar tanaman, pohon, mobil
    for(const x of [-2.4,2.4])block(scene,x,.9,9.6,.5,1.8,.5,0xD8D3CA);block(scene,0,1.85,9.6,5.3,.2,.4,0xD8D3CA);
    for(const x of [-8,8])block(scene,x,.4,10.3,10,.8,.6,0x3E7A45);
    [[-18,-14],[-14,-15],[-9,-16],[-3,-15],[3,-16],[9,-15],[14,-16],[18,-13],[-19,-7],[-20,0],[-19,7],[19,-7],[20,0],[19,7],[-19,12],[19,12],[-16,22],[16,22],[-22,-4],[22,-4],[-22,5],[22,5]].forEach(p=>tree(p[0],p[1],1.5+((p[0]*7+p[1]*3)%5)*.12));
    [[-13.5,16.2,0x376F9D,0],[-10.5,16.7,0xD9DDE0,Math.PI],[-7.5,16.2,0x2B2E33,0],[7.5,16.7,0x6B7F5E,Math.PI],[10.5,16.2,0xA94F43,0],[13.5,16.7,0xE8E6E0,Math.PI]].forEach(c=>car(c[0],c[1],c[2],c[3]));
    addFacilityHits(lv);tgt=defTarget();hoverObj=null;paintHits();
    if(lv==='all'){radius=40;yaw=.72;pitch=.6;}else{radius=32;yaw=0;pitch=1.48;}
    paintTenantCard(null);const cap=document.getElementById('kosku-3d-caption');if(cap)cap.textContent=LEVEL_CAP[lv];
    const desc=document.getElementById('kosku-3d-description');if(desc)desc.textContent=LEVEL_TEXT[lv];
  }
  function buildTour(room){
    clearScene();activeMode='tour';scene.background=new THREE.Color(0xC9E0EA);scene.fog=null;
    const type=String(room?.tipe||'Standar').toLowerCase();const occ=occInfo(room);
    const deluxe=type.includes('deluxe'), superior=type.includes('superior');const standar=!(deluxe||superior);const bw=standar?.55:superior?.8:1;
    // Lantai kayu dengan pola papan, lis tepi dan karpet utama.
    block(scene,0,-.14,0,6.25,.28,5.25,0xB89570);
    for(let row=0;row<9;row++)for(let col=0;col<6;col++){
      const x=-2.5+col*.99+(row%2)*.12,z=-2.25+row*.55;
      block(scene,x,-.001,z,.94,.018,.51,(row+col)%3===0?0xC9A77E:0xB78E64,{roughness:.92});
    }
    // Dinding belakang dan sisi; sisi depan sengaja terbuka untuk sudut pandang maket.
    block(scene,0,2,-2.53,6.2,4.05,.16,0xE9E1D5);
    block(scene,-3.03,2,-.02,.16,4,5.05,0xE9E1D5);
    block(scene,3.03,2,-.02,.16,4,5.05,0xE9E1D5);
    block(scene,0,3.83,-2.43,6.15,.12,.32,0xA98A6B);
    // Lis bawah dinding dan panel dekoratif.
    block(scene,-1.25,.18,-2.42,3.35,.22,.08,0x9B7658);block(scene,-2.92,.18,-.1,.08,.22,4.7,0x9B7658);block(scene,2.92,.18,-.1,.08,.22,4.7,0x9B7658);
    // Jendela lebar dengan kusen dan pembagi kaca.
    block(scene,-1.05,2.45,-2.425,2.15,1.28,.045,0x83BBD0,{roughness:.24,metalness:.1});
    block(scene,-1.05,2.45,-2.385,2.28,.09,.07,0xF7F1E7);block(scene,-1.05,2.45,-2.385,.09,1.42,.07,0xF7F1E7);block(scene,-1.05,2.45,-2.385,2.28,.09,.07,0xF7F1E7);block(scene,-1.05,2.45,-2.37,.055,1.25,.06,0xF7F1E7);
    // Area tidur di sisi kiri, dengan ranjang, headboard, kasur, duvet dan bantal.
    block(scene,-1.55,.55,.05,2.25*bw,.85,2.45,0x76513B);
    block(scene,-1.55,1.02,.05,2.2*bw,.22,2.38,0xF4F0E8);
    block(scene,-1.55,1.15,.48,2.12*bw,.18,1.45,deluxe?0xB7C9C1:superior?0xB5C4D6:0xD8D0C4);
    block(scene,-1.55,1.28,-.67,2.18*bw,1.25,.16,0x8B6047);
    for(const x of (standar?[-1.55]:[-1.55-.62*bw,-1.55+.62*bw])){block(scene,x,1.31,-.55,.72,.15,.46,0xFFFDF7);block(scene,x,1.4,-.55,.64,.035,.38,0xE5DED3);}
    // Selimut lipat dan runner di kaki ranjang.
    block(scene,-1.55,1.27,.91,2.13*bw,.10,.56,deluxe?0x788F83:0x8C9FA8);
    // Nakas berpasangan dan lampu meja.
    for(const x of (standar?[-1.55+1.125*bw+.12]:[-1.55-1.125*bw-.12,-1.55+1.125*bw+.12])){block(scene,x,.52,-.68,.48,.9,.5,0x9A704F);block(scene,x,.99,-.68,.52,.07,.54,0xC9A77D);cylinder(scene,x,1.22,-.68,.045,.045,.42,0x8B765F);cylinder(scene,x,1.47,-.68,.22,.12,.28,0xF0D9A6);}
    // Lemari pakaian dekat sisi depan kiri, dengan pintu dan handle.
    block(scene,-2.48,1.35,1.68,.82,2.55,.72,0xA77A55);
    block(scene,-2.48,1.38,1.29,.74,2.36,.055,0xC69A70);
    block(scene,-2.67,1.38,1.245,.035,2.12,.045,0xE5D2B8);block(scene,-2.29,1.38,1.245,.035,2.12,.045,0xE5D2B8);
    cylinder(scene,-2.48,1.4,1.2,.035,.035,.08,0xB9BFC0,12);
    // Meja kerja / rias di sisi kanan depan dengan kursi dan lampu.
    block(scene,.55,.82,1.82,1.65,.12,.72,0xB68A61);for(const x of [-.12,1.22])block(scene,x,.42,1.82,.09,.8,.1,0x79563E);
    block(scene,.55,1.08,1.48,.72,.045,.035,0x2F3438);block(scene,.55,.67,2.48,.62,.72,.58,0xD7D1C8);block(scene,.55,1.05,2.48,.68,.12,.62,0x9B7658);
    block(scene,1.18,1.2,1.82,.22,.32,.18,0xF1EDE4);cylinder(scene,1.18,1.4,1.82,.11,.11,.18,0xE8D5A8);
    // Kamar mandi dalam hanya untuk Superior dan Deluxe (Standar memakai KM umum).
    if(!standar){
    block(scene,1.72,1.55,-1.15,2.42,3.1,.12,0xE8E5DF);
    block(scene,.48,1.55,-.42,.12,3.1,1.45,0xE8E5DF);
    block(scene,2.9,1.55,-1.15,.12,3.1,2.55,0xE8E5DF);
    block(scene,1.7,.08,-1.12,2.25,.16,2.45,0xD6E3E5);
    for(let i=0;i<4;i++)for(let j=0;j<4;j++)block(scene,.72+i*.62,.17,-2.12+j*.62,.59,.018,.59,(i+j)%2?0xE8ECEB:0xCBD9D9);
    // Shower corner, glass screen, shower head and mixer.
    block(scene,.72,1.25,-1.42,.045,2.35,.95,0xA9D2D9,{roughness:.18,metalness:.08});
    cylinder(scene,.78,2.65,-2.05,.045,.045,.75,0xAAB5B7,16);cylinder(scene,.78,2.28,-1.7,.28,.28,.055,0xAAB5B7,20);
    // Toilet and vanity basin.
    block(scene,2.32,.28,-1.75,.62,.48,.82,0xF7F7F2);block(scene,2.32,.57,-1.48,.58,.18,.52,0xFFFFFF);cylinder(scene,2.32,.72,-1.48,.2,.2,.12,0xE8E9E5,20);
    block(scene,1.12,.58,-.35,.82,.12,.48,0x9D7658);block(scene,1.12,.85,-.35,.62,.36,.4,0xF4F4EF);cylinder(scene,1.12,1.08,-.35,.23,.23,.08,0xFFFFFF,24);cylinder(scene,1.12,1.25,-.48,.035,.035,.28,0xAAB6B7,14);
    // Rak handuk, cermin, gantungan dan aksesori kamar mandi.
    block(scene,2.82,1.9,-.4,.035,1.0,.62,0x9BC4CC,{roughness:.18});block(scene,2.65,1.55,-.4,.04,.055,.5,0xAEB9B9,{metalness:.6});
    block(scene,1.12,1.95,-.39,.68,.88,.035,0x9EC5D2,{roughness:.18,metalness:.15});
    }
    // Karpet area tidur, tanaman indoor, lukisan, dan lampu plafon.
    block(scene,-1.45,.035,1.45,2.35,.035,1.0,0xD9C8AE);
    block(scene,-1.45,.06,1.45,2.1,.018,.78,0xE8DDCB);
    block(scene,.0,2.85,-2.34,.85,.72,.035,0xB78A65);block(scene,.0,2.85,-2.30,.68,.55,.025,0xD7C9B7);
    cylinder(scene,.0,3.52,-.15,.06,.06,.3,0x6F675C);sphere(scene,.0,3.34,-.15,.24,.13,.24,0xF6E2AD);
    cylinder(scene,2.55,.3,2.15,.22,.22,.48,0xA87650);for(let i=0;i<5;i++)sphere(scene,2.55+Math.sin(i*1.25)*.22,.95+Math.cos(i*1.7)*.16,2.15+Math.cos(i*1.25)*.18,.14,.35,.14,0x4F8B58);
    // Kamar Superior/Deluxe mendapat sentuhan tambahan berupa sofa kecil dan meja kopi.
    if(superior||deluxe){block(scene,1.95,.38,1.0,1.45,.55,.62,0x83988D);block(scene,1.95,.72,.72,1.45,.16,.18,0xA9B9AE);block(scene,1.95,.72,1.28,1.45,.16,.18,0xA9B9AE);block(scene,1.95,.72,1.0,.16,.16,.62,0xA9B9AE);block(scene,1.95,.18,2.0,.8,.12,.55,0xA77B52);}
    if(deluxe){block(scene,.5,.42,-.15,.75,.65,.62,0xA77A55);block(scene,.5,.78,-.15,.82,.1,.68,0xD1B28B);}
    // WiFi router di atas lemari (semua tipe)
    block(scene,-2.48,2.66,1.68,.4,.05,.28,0xF4F4F4);block(scene,-2.58,2.82,1.68,.02,.26,.02,0x333333);block(scene,-2.38,2.82,1.68,.02,.26,.02,0x333333);
    // Standar: kipas angin berdiri
    if(standar){cylinder(scene,1.6,.05,1.0,.3,.3,.1,0x4A4F55,20);cylinder(scene,1.6,.85,1.0,.04,.04,1.6,0x9AA3A8,10);const fh=cylinder(scene,1.6,1.7,1.0,.42,.42,.08,0xD9E2E6,24);fh.rotation.x=Math.PI/2;}
    // Superior dan Deluxe: AC split di dinding kiri
    if(superior||deluxe){block(scene,-2.84,3.1,.05,.28,.4,1.5,0xF5F7F8);block(scene,-2.7,2.92,.05,.04,.04,1.3,0x7FB3E0);}
    // Deluxe: Smart TV di dinding kanan dan mini fridge
    if(deluxe){block(scene,2.9,2.0,.95,.06,.95,1.7,0x1D1F22);block(scene,1.95,.45,2.15,.6,.9,.6,0xE9EDEE);block(scene,1.95,.62,1.84,.04,.35,.02,0x9AA3A8);}
    // Kamar terisi: penghuni, selimut berantakan, laptop menyala, cangkir, tas, sepatu, jaket
    if(occ){
      sphere(scene,-1.55,1.34,.35,.75*bw,.16,.62,0xA78BDB);
      block(scene,.55,.91,1.86,.6,.025,.38,0x2F3438);block(scene,.55,1.08,1.66,.6,.34,.02,0x1D1F22);glow(scene,.55,1.08,1.676,.54,.29,.012,0x9AD7FF,0x5BB8FF,.9);
      cylinder(scene,1.12,.97,1.95,.08,.08,.18,0xE57373,14);
      block(scene,1.55,.35,2.2,.5,.7,.32,0x5E6AD2);block(scene,1.55,.22,2.4,.34,.3,.06,0x4A55B0);
      block(scene,-.3,.07,2.2,.2,.14,.45,0x394867);block(scene,0,.07,2.2,.2,.14,.45,0x394867);
      block(scene,-2.9,2.2,-.9,.05,.9,.5,0x6F7FB5);
      const pp=person(scene,.2,0,.75,.6,room.no+(occ.t.nama||''));pp.scale.set(1/.48,1/.6,1/.76);
    }
    // Skala maket interior disesuaikan ke tapak kamar sekitar 3 x 4 meter.
    const tourGroup=new THREE.Group();for(const child of [...scene.children]){if(!child.isLight){scene.remove(child);tourGroup.add(child);}}tourGroup.scale.set(.48,.6,.76);scene.add(tourGroup);
    radius=5.7;yaw=.7;pitch=.43;
    paintTenantCard(room);const cap=document.getElementById('kosku-3d-caption');if(cap)cap.textContent=`Tur interior · Kamar ${room?.no||'S01'} · ${room?.tipe||'Standar'}`;
    const desc=document.getElementById('kosku-3d-description');if(desc)desc.textContent=`Kamar ${room?.no||'S01'} · ${room?.tipe||'Standar'} · ${standar?'kasur single, lemari, meja belajar, kipas angin, WiFi (mandi di KM umum).':superior?'kasur queen, AC, kamar mandi dalam, lemari, meja belajar, WiFi.':'kasur king, AC, kamar mandi dalam, Smart TV, lemari, meja kerja, mini fridge, WiFi.'}`;
  }
  function switchMode(mode){activeMode=mode;if(mode==='tour'){selFac=null;hideFacCard();hideTip();}const a=document.getElementById('kosku-mode-campus'),b=document.getElementById('kosku-mode-tour');if(a&&b){a.className=mode==='campus'?'px-4 py-2.5 rounded-xl bg-sim-accent text-white text-xs font-bold':'px-4 py-2.5 rounded-xl bg-white border border-purple-200 text-sim-textDark text-xs font-bold';b.className=mode==='tour'?'px-4 py-2.5 rounded-xl bg-sim-accent text-white text-xs font-bold':'px-4 py-2.5 rounded-xl bg-white border border-purple-200 text-sim-textDark text-xs font-bold';}if(mode==='campus')buildCampus();else buildTour(selectedRoom);updateCamera();}
  window.lihatFasilitas3D=function(id){const d=FAC3D[id];if(d){pendingFac=id;currentLevel=d.level;}if(typeof setPage==='function')setPage('visualisasi3d');};
  window.renderVisualisasi3D=renderVisualisasi3D;
})();
