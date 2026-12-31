// Guilloché · Hopf fibres. All angles in radians; time in visible seconds.
(() => {
  const canvas = document.querySelector('.hopf');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const region = canvas.parentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const {sin, cos, PI} = Math;
  const tau = 2*PI;
  const period = 76; // approximate time in seconds for one wandering orbit
  let width, height, scale, portrait, frame = 0, last = 0, elapsed = 0;
  let targetX = 0, targetY = 0, x = 0, y = 0, inside = false;
  let paused = reduced.matches, visible = true, releaseTimer;

  // The unit complex pair (a exp(i phi), b) represents the entire circle
  // obtained by multiplying both coordinates by exp(i t). Keep it on S³
  // until after the moving 4D rotation, then project into ordinary space.
  function bundle(b, count, strength) {
    const a = Math.sqrt(1-b*b);
    return Array.from({length: count}, (_, i) => {
      const phi = 4.6 + tau*.55*i/count;
      const tint = .5 + .5*sin(phi+.25);
      const color = 'rgba(229,' + Math.round(154+42*tint) + ',' +
        Math.round(124+33*tint) + ',' + strength*(.53+.17*tint) + ')';
      return {u: a*cos(phi), v: a*sin(phi), b, color};
    });
  }
  const fibres = [...bundle(.66,66,1), ...bundle(.46,56,.90), ...bundle(.25,42,.84)];
  const phase = Array.from({length:156}, (_,j) => [cos(tau*j/156),sin(tau*j/156)]);

  function paint() {
    if (!width) return;
    // A changing SU(2) rotation [[c,q],[-conj(q),c]] mixes the two
    // complex coordinates without breaking any of the linked circles.
    const s = elapsed*tau/period;
    const p = s + .24*sin(.83*s) - .11*sin(1.73*s);
    const qr = .21*sin(p), qi = .155*(cos(p)-cos(.41*p));
    const c = Math.sqrt(1-qr*qr-qi*qi);
    const tilt = (portrait ? .91 : 1.30) + .37*y + .08*x;
    const twist = (portrait ? 1.57 : -.105) + .27*x - .08*y;
    const yaw = .74*x + .28*sin(.67*p);
    const ct=cos(tilt), st=sin(tilt), cr=cos(yaw), sr=sin(yaw);
    const zoom = scale*(1+.075*x-.04*y);
    ctx.clearRect(0,0,width,height);
    ctx.save();
    ctx.translate(width/2,height/2);
    ctx.rotate(twist);
    ctx.lineWidth=portrait ? .76 : .99;
    ctx.lineJoin='round';
    for(const {u,v,b,color} of fibres) {
      const ur=c*u+qr*b, vi=c*v+qi*b;
      const z=c*b-qr*u-qi*v, w=qi*u-qr*v;
      const a=ur*cr-vi*sr, h=ur*sr+vi*cr;
      // Combine stereographic projection and the perspective camera.
      const yc=h*ct-z*st, ys=a*ct+w*st;
      const dc=w+.115*(h*st+z*ct), ds=z+.115*(a*st-w*ct);
      ctx.beginPath();
      for(let j=0;j<phase.length;j++){
        const co=phase[j][0], si=phase[j][1];
        const k=zoom/(1-dc*co-ds*si);
        ctx.lineTo(k*(a*co-h*si), k*(yc*co+ys*si));
      }
      ctx.closePath();
      ctx.strokeStyle=color;
      ctx.stroke();
    }
    ctx.restore();
  }

  function size(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if (!w || !h || (width===w && height===h)) return;
    width=w; height=h;
    const ratio=Math.min(devicePixelRatio || 1, 2, 3000/Math.max(w,h));
    canvas.width=Math.round(w*ratio);
    canvas.height=Math.round(h*ratio);
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    portrait=w<740;
    scale=portrait ? Math.max(h*.262,w*.31) : Math.max(w*.249,245);
    paint();
  }
  function step(now) {
    frame=requestAnimationFrame(step);
    const delta=now-last;
    const steering=Math.abs(x-targetX)+Math.abs(y-targetY)>.001;
    // Render the slow drift at 30 fps, with quicker updates while steering.
    if (delta < (steering ? 15 : 32)) return;
    const dt=Math.min(90,delta);
    elapsed+=dt/1000;
    last=now;
    const ease=1-Math.exp(-dt/(inside?145:320));
    x+=(targetX-x)*ease;
    y+=(targetY-y)*ease;
    paint();
  }
  function sync(){
    cancelAnimationFrame(frame);
    frame=0;
    if (paused || !visible || document.hidden) return;
    last=performance.now();
    frame=requestAnimationFrame(step);
  }
  function track(e){
    if(paused || !e.isPrimary) return;
    clearTimeout(releaseTimer);
    inside=true;
    const rect=canvas.getBoundingClientRect();
    targetX=2*(e.clientX-rect.left)/rect.width-1;
    targetY=2*(e.clientY-rect.top)/rect.height-1;
  }
  function rest(){
    clearTimeout(releaseTimer);
    inside=false;
    targetX=targetY=0;
  }
  function release(e){
    if (e.pointerType==='mouse') { if(e.type==='pointerleave')rest(); return; }
    clearTimeout(releaseTimer);
    releaseTimer=setTimeout(rest,380);
  }
  region.addEventListener('pointermove',track,{passive:true});
  region.addEventListener('pointerdown',track,{passive:true});
  region.addEventListener('pointerup',release);
  region.addEventListener('pointerleave',release);
  region.addEventListener('pointercancel',rest);
  window.addEventListener('blur',rest);
  document.addEventListener('visibilitychange',sync);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      sync();
    }).observe(canvas);
  }
  const toggle=document.createElement('button');
  toggle.type='button';
  toggle.className='motion-toggle';
  toggle.style.cssText='position:absolute;right:max(12px,calc((100% - 1210px)/2));bottom:4px;width:44px;height:44px;display:grid;place-items:center;color:var(--copper);opacity:.83';
  region.append(toggle);
  function setPaused(value){
    paused=value;
    rest();
    const label=paused?'Play animation':'Pause animation';
    toggle.title=label;
    toggle.setAttribute('aria-label',label);
    toggle.innerHTML='<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="10.5" opacity=".55"/>'+
      (paused?'<path d="M10 8l6 4-6 4z" fill="currentColor"/>':'<path d="M10 8v8m4-8v8" stroke-width="1.4"/>')+'</svg>';
    sync();
  }
  toggle.addEventListener('click',()=>setPaused(!paused));
  reduced.addEventListener('change',()=>setPaused(reduced.matches));
  size();
  setPaused(paused);
  if ('ResizeObserver' in window) new ResizeObserver(size).observe(region);
  else window.addEventListener('resize',size);
})();

