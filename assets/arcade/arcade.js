const games = {
  lumen: ['Lumen', '#77f7d2', 3, 'Apaga todas las luces. Cada casilla cambia también sus vecinas horizontales y verticales.', 'Switch off all lights. Each tile also toggles its horizontal and vertical neighbors.'],
  eco: ['Eco Prisma', '#d6a7ff', 4, 'Encuentra las seis parejas. Destapa dos símbolos por turno.', 'Find all six pairs. Reveal two symbols per turn.'],
  mosaico: ['Mosaico Solar', '#ffbe73', 3, 'Ordena los números del 1 al 8 y deja el hueco al final. Toca una pieza junto al hueco para deslizarla.', 'Order the numbers from 1 to 8 with the gap last. Tap a tile next to the gap to slide it.']
};
const requested = location.hash.slice(1);
const game = Object.hasOwn(games, requested) ? requested : 'lumen';
const [title, color, cols, es, en] = games[game];
const english = localStorage.getItem('y3st.lang') === 'en';
const tr = (a,b) => english ? b : a;
document.documentElement.lang = tr('es','en');
document.title = title + ' · Y3st Arcade';
document.querySelector('h1').textContent = title;
document.querySelector('#rules').textContent = tr(es,en);
document.body.style.setProperty('--ink', color);
document.body.style.setProperty('--cols', cols);
const board = document.querySelector('.board');
const status = document.querySelector('[role=status]');
const reset = document.querySelector('#reset');
reset.textContent = tr('Nueva partida','New game');
let values, found, flipped, moves, won, timer;
const pick = items => items[Math.floor(Math.random()*items.length)];
function neighbors(i) {
  return values.map((_,j)=>j).filter(j=>Math.abs(i%cols-j%cols)+Math.abs(Math.floor(i/cols)-Math.floor(j/cols))===1);
}
function toggle(i) {
  for (const j of [i,...neighbors(i)]) values[j]=1-values[j];
}
function slide(i) {
  const gap=values.indexOf(0);
  if (!neighbors(gap).includes(i)) return false;
  [values[i],values[gap]]=[values[gap],values[i]];
  return true;
}
function solved() {
  if(game==='eco') return found.size===values.length;
  if(game==='lumen') return values.every(v=>v===0);
  return values.every((v,i)=>v===(i+1)%9);
}
function start() {
  clearTimeout(timer);
  moves=0; won=false; flipped=[]; found=new Set();
  if(game==='lumen') {
    values=Array(9).fill(0);
    do { for(let n=0;n<5;n++) toggle(Math.floor(Math.random()*9)); } while(solved());
  } else if(game==='eco') {
    values=Array.from('◆✦☾●✚▲◆✦☾●✚▲');
    for(let i=values.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [values[i],values[j]]=[values[j],values[i]];
    }
  } else {
    values=[1,2,3,4,5,6,7,8,0];
    for(let n=0;n<35;n++) slide(pick(neighbors(values.indexOf(0))));
  }
  board.replaceChildren(...values.map((_,i)=>{
    const button=document.createElement('button');
    button.onclick=()=>play(i);
    return button;
  }));
  draw();
}
function play(i) {
  if(won) return;
  if(game==='lumen') toggle(i);
  if(game==='mosaico' && !slide(i)) return;
  if(game==='eco') {
    if(flipped.length===2 || flipped.includes(i) || found.has(i)) return;
    flipped.push(i);
    if(flipped.length===1) { draw(); return; }
    if(values[flipped[0]]===values[i]) {
      flipped.forEach(j=>found.add(j)); flipped=[];
    } else timer=setTimeout(()=>{flipped=[];draw();},850);
  }
  moves++; won=solved(); draw();
}
function draw() {
  values.forEach((v,i)=>{
    const b=board.children[i];
    const visible=game!=='eco'||found.has(i)||flipped.includes(i);
    b.textContent=game==='lumen'?(v?'✦':'·'):(visible?(v||''):'◇');
    b.className=(game==='lumen'&&v || game==='eco'&&visible)?'on':(game==='mosaico'&&!v?'blank':'');
    b.setAttribute('aria-label',(i+1)+' · '+(game==='lumen'?(v?tr('Encendida','On'):tr('Apagada','Off')):b.textContent||tr('Hueco','Gap')));
  });
  status.textContent=(won?tr('¡Resuelto! · ','Solved! · '):'')+tr('Movimientos','Moves')+' · '+moves;
}
reset.onclick=start;
start();
