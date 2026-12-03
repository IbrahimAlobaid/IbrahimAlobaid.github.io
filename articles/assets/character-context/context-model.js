/* Forward and backward passes share the layout of the exported PyTorch tensors. */
const ContextModel = (() => {
  const alphabet = ".abcdefghijklmnopqrstuvwxyz";
  const id = char => alphabet.indexOf(char);
  const size = alphabet.length;
  function windows(word, k) {
    let context = ".".repeat(k);
    return [...word, "."].map(target => {
      const example = [context, target];
      context = (context + target).slice(-k);
      return example;
    });
  }
  function probabilities(scores, temperature=1) {
    const peak = Math.max(...scores);
    const exp = scores.map(v => Math.exp((v - peak) / temperature));
    const total = exp.reduce((a,b) => a+b);
    return exp.map(v => v/total);
  }
  function nll(scores, target) {
    const peak = Math.max(...scores);
    return (peak - scores[target]) + Math.log(scores.reduce((s,v) => s + Math.exp(v-peak), 0));
  }
  function linear(x, matrix, bias) {
    const out = bias.slice();
    for (let i=0; i<x.length; i++)
      for (let j=0; j<out.length; j++) out[j] += x[i] * matrix[i][j];
    return out;
  }
  function forward(p, context) {
    const x = context.flatMap(i => p.C[i]);
    const h = linear(x,p.W1,p.b1).map(Math.tanh);
    return {x,h,z:linear(h,p.W2,p.b2)};
  }
  function rng(seed) {
    let state = seed >>> 0;
    return () => {state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  }
  function draw(probs, u) {
    let sum = 0;
    for(let i=0; i<probs.length; i++) {
      sum += probs[i]; if(u<sum) return i;
    }
    return probs.length-1;
  }
  const zerosLike = array => array.map(v => Array.isArray(v) ? zerosLike(v) : 0);
  function update(p, examples, rate) {
    const g = Object.fromEntries(Object.entries(p).map(([key,arr]) => [key,zerosLike(arr)]));
    for(const [ctx,y] of examples) {
      const {x,h,z} = forward(p,ctx);
      const dz = probabilities(z); dz[y] -= 1;
      const dh = h.map((val,j) => (1-val*val)*p.W2[j].reduce((s,w,t) => s+w*dz[t],0));
      for(let j=0; j<h.length; j++) {
        g.b1[j] += dh[j];
        for(let t=0; t<size; t++) g.W2[j][t] += h[j]*dz[t];
      }
      for(let t=0; t<size; t++) g.b2[t] += dz[t];
      const d = p.C[0].length;
      for(let i=0; i<x.length; i++) {
        let dx = 0;
        for(let j=0; j<h.length; j++) {
          g.W1[i][j] += x[i]*dh[j]; dx += p.W1[i][j]*dh[j];
        }
        g.C[ctx[Math.floor(i/d)]][i%d] += dx;
      }
    }
    function apply(arr,grad) {
      for(let i=0; i<arr.length; i++) {
        if(Array.isArray(arr[i])) apply(arr[i],grad[i]);
        else arr[i] -= rate * grad[i] / examples.length;
      }
    }
    Object.keys(p).forEach(key => apply(p[key],g[key]));
  }
  return {alphabet,id,size,windows,probabilities,nll,forward,rng,draw,update};
})();
