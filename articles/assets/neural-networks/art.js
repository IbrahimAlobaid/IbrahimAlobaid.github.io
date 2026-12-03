function uiText(arabic, english) {
  return document.documentElement.lang === "ar" ? arabic : english;
}

/* The same drawing describes the overview and the editable layer model. */
const Art = (() => {
  const svg = (width, height, body, label = "") =>
    `<svg viewBox="0 0 ${width} ${height}" ${label ? 'role="img" aria-label="'+label+'"' : 'aria-hidden="true"'}>${body}</svg>`;
  const path = (d, attrs = "") => `<path d="${d}" fill="none" ${attrs}/>`;
  const circle = (x, y, r, attrs = "") => `<circle cx="${x}" cy="${y}" r="${r}" ${attrs}/>`;
  const line = (x1,y1,x2,y2,attrs="") => path(`M${x1} ${y1} L${x2} ${y2}`, attrs);
  const label = (x,y,txt,attrs="") => `<text x="${x}" y="${y}" text-anchor="middle" ${attrs}>${txt}</text>`;
  const curve = (fn, a, b, X, Y, n=90) => Array.from({length:n+1},(_,i) => {
    const t=a+(b-a)*i/n;
    return (i?"L":"M")+X(t).toFixed(2)+" "+Y(fn(t)).toFixed(2);
  }).join(" ");
  function network(widths, compact=false) {
    const width=560, height=274;
    const xs=[67,215,358,497];
    const cols=widths.map((count,k)=>Array.from({length:count},(_,i)=>({
      x:xs[k], y:126+(i-(count-1)/2)*Math.min(63,208/Math.max(1,count-1))
    })));
    let drawing=`<defs><radialGradient id="metal"><stop offset="0" stop-color="#ffe3a2"/><stop offset=".36" stop-color="#c6a260"/><stop offset="1" stop-color="#866331"/></radialGradient></defs>`;
    drawing+=path("M33 126H530",'class="construction" stroke-dasharray="3 7"');
    cols.forEach((col,k)=>{
      drawing+=line(xs[k],15,xs[k],240,'class="construction" stroke-dasharray="2 6"');
      if(k===0) return;
      cols[k-1].forEach((a,i)=>col.forEach((b,j)=>{
        const active=(k===1&&i===1&&j===1)||(k===2&&i===1&&j===2)||(k===3&&i===2&&j===0);
        const mid=(a.x+b.x)/2;
        const d=`M${a.x} ${a.y} C${mid} ${a.y},${mid} ${b.y},${b.x} ${b.y}`;
        drawing+=path(d,`class="wire w${k} ${active?"principal":""}" style="--alpha:${.25+((i*3+j+k)%4)*.09}"`);
        if(active&&!compact) drawing+=path(d,`class="pulse pulse-${k}" pathLength="100"`);
      }));
    });
    cols.forEach((col,k)=>col.forEach(({x,y},i)=>{
      const r=k===3?13:k===0?8:9;
      drawing+=`<g class="net-node level-${k}">`;
      if(k===3) {
        drawing+=circle(x,y,31,'class="orbit" stroke-dasharray="1 5"')+circle(x,y,24,'class="orbit"');
      }
      drawing+=circle(x,y,r+5,'class="node-rim"')+circle(x,y,r,'class="node-shell"')+circle(x,y,r*.47,'fill="url(#metal)"')+circle(x-1.4,y-1.5,1.4,'fill="#fae7b7"');
      if(k===0) drawing+=label(x-31,y+4,['x₁','x₂','x₃'][i],'class="math-label"');
      if(k===3) drawing+=label(x+40,y+4,'ŷ','class="math-label"');
      drawing+='</g>';
    }));
    [uiText("المدخلات","Inputs"),uiText("طبقة مخفية","Hidden layer"),uiText("طبقة مخفية","Hidden layer"),uiText("المخرج","Output")].forEach((t,k)=>{
      drawing+=label(xs[k],265,t,'class="layer-label"');
    });
    return svg(width,height,drawing);
  }
  return {svg, path, circle, line, label, curve, network};
})();
