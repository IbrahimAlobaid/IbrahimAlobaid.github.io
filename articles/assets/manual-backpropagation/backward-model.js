/* Small row-major tensors. All reverse rules below are explicit. */
const BackwardModel = (() => {
  const sum = a => a.reduce((s,x)=>s+x,0);
  const tr = a => a[0].map((_,j)=>a.map(row=>row[j]));
  const mat = (a,b) => a.map(row=>tr(b).map(col=>sum(row.map((x,i)=>x*col[i]))));
  const map = (a,fn) => a.map((row,i)=>row.map((val,j)=>fn(val,i,j)));
  const columns = a => tr(a).map(sum);
  const avgCols = a => columns(a).map(s=>s/a.length);
  const dense = (x,w,b) => map(mat(x,w),(v,i,j)=>v+b[j]);
  const rowwise = (a,fn) => a.map(row=>[fn(row)]);
  const keys = ["C","W1","b1","gamma","beta","W2","b2"];
  function forward(p,X,y,c) {
    const f={},B=X.length,m=B-c;
    f.emb=X.map(row=>row.map(id=>p.C[id]));
    f.flat=f.emb.map(row=>row.flat());
    f.z=dense(f.flat,p.W1,p.b1);f.mu=avgCols(f.z);
    f.center=map(f.z,(z,i,j)=>z-f.mu[j]);f.square=map(f.center,x=>x*x);
    f.var=columns(f.square).map(x=>x/m);f.inv=f.var.map(x=>1/Math.sqrt(x+1e-5));
    f.norm=map(f.center,(x,i,j)=>x*f.inv[j]);f.u=map(f.norm,(x,i,j)=>x*p.gamma[j]+p.beta[j]);
    f.h=map(f.u,Math.tanh);f.logits=dense(f.h,p.W2,p.b2);
    f.peak=rowwise(f.logits,row=>Math.max(...row));f.shift=map(f.logits,(x,i)=>x-f.peak[i][0]);
    f.counts=map(f.shift,Math.exp);f.total=rowwise(f.counts,sum);f.recip=f.total.map(([s])=>[1/s]);
    f.prob=map(f.counts,(x,i)=>x*f.recip[i][0]);f.logp=map(f.prob,Math.log);
    f.loss=-sum(y.map((target,i)=>f.logp[i][target]))/B;
    return f;
  }
  function backward(p,X,y,c,f) {
    const B=X.length,m=B-c,g={loss:1};
    g.logp=map(f.logp,(_,i,j)=>y[i]===j?-1/B:0);
    g.prob=map(g.logp,(d,i,j)=>d/f.prob[i][j]);
    g.recip=rowwise(map(g.prob,(d,i,j)=>d*f.counts[i][j]),sum);
    g.total=g.recip.map(([d],i)=>[-d*f.recip[i][0]**2]);
    g.counts=map(g.prob,(d,i)=>d*f.recip[i][0]+g.total[i][0]);
    g.shift=map(g.counts,(d,i,j)=>d*f.counts[i][j]);g.peak=rowwise(g.shift,row=>-sum(row));
    g.logits=map(g.shift,(d,i,j)=>d+(f.logits[i].indexOf(f.peak[i][0])===j?g.peak[i][0]:0));
    g.logitsFast=map(f.prob,(v,i,j)=>(v-Number(y[i]===j))/B);
    g.W2=mat(tr(f.h),g.logits);g.b2=columns(g.logits);g.h=mat(g.logits,tr(p.W2));
    g.u=map(g.h,(d,i,j)=>d*(1-f.h[i][j]**2));g.beta=columns(g.u);
    g.gamma=columns(map(g.u,(d,i,j)=>d*f.norm[i][j]));g.norm=map(g.u,(d,i,j)=>d*p.gamma[j]);
    g.inv=columns(map(g.norm,(d,i,j)=>d*f.center[i][j]));
    g.var=g.inv.map((d,j)=>-.5*d*f.inv[j]**3);
    g.square=map(f.square,(_,i,j)=>g.var[j]/m);
    g.center=map(g.norm,(d,i,j)=>d*f.inv[j]+2*f.center[i][j]*g.square[i][j]);
    g.mu=columns(g.center).map(s=>-s);g.z=map(g.center,(d,i,j)=>d+g.mu[j]/B);
    const meanQ=avgCols(g.norm),sumQNorm=columns(map(g.norm,(d,i,j)=>d*f.norm[i][j]));
    g.zFast=map(g.norm,(d,i,j)=>f.inv[j]*(d-meanQ[j]-f.norm[i][j]*sumQNorm[j]/m));
    g.W1=mat(tr(f.flat),g.z);g.b1=columns(g.z);g.flat=mat(g.z,tr(p.W1));
    const width=p.C[0].length;
    g.emb=X.map((row,i)=>row.map((_,k)=>g.flat[i].slice(k*width,(k+1)*width)));
    g.C=p.C.map(row=>row.map(()=>0));g.Coverwrite=p.C.map(row=>row.map(()=>0));
    X.forEach((row,i)=>row.forEach((id,k)=>g.emb[i][k].forEach((d,j)=>{
      g.C[id][j]+=d;g.Coverwrite[id][j]=d;
    })));
    return g;
  }
  function leaves(a){return Array.isArray(a)?a.flat(Infinity):[a];}
  function zip(a,b,fn){return Array.isArray(a)?a.map((v,i)=>zip(v,b[i],fn)):fn(a,b);}
  function update(p,g,rate){return Object.fromEntries(keys.map(k=>[k,zip(p[k],g[k],(w,d)=>w-rate*d)]));}
  return {forward,backward,keys,leaves,zip,update};
})();
