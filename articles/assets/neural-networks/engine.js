/* Each edge records its forward-time local derivative, including repeated inputs. */
const Engine = (() => {
  class Value {
    constructor(data, edges=[]) {
      this.data=data;
      this.edges=edges;
      this.grad=0;
    }
    static of(n) { return n instanceof Value ? n : new Value(n); }
    add(n) {
      const b=Value.of(n);
      return new Value(this.data+b.data, [[this,1],[b,1]]);
    }
    mul(n) {
      const b=Value.of(n);
      return new Value(this.data*b.data, [[this,b.data],[b,this.data]]);
    }
    tanh() {
      const t=Math.tanh(this.data);
      return new Value(t, [[this,1-t*t]]);
    }
    exp() { const e=Math.exp(this.data); return new Value(e,[[this,e]]); }
    power(k) { return new Value(this.data**k,[[this,k===0?0:k*this.data**(k-1)]]); }
    backward() {
      const order=[], visited=new Set();
      function visit(node) {
        if(visited.has(node))return;
        visited.add(node);
        for(const [parent] of node.edges)visit(parent);
        order.push(node);
      }
      visit(this);
      this.grad=1;
      for(const node of order.reverse())
        for(const [parent,local] of node.edges)parent.grad+=node.grad*local;
    }
  }
  const samples=[[2,3,-1],[3,-1,.5],[.5,1,1],[1,1,-1]], targets=[1,-1,-1,1];
  function makeNetwork() {
    let seed=7;
    function weight() {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return new Value(2*seed/4294967296-1);
    }
    const sizes=[3,4,4,1], layers=[], params=[];
    for(let i=1;i<sizes.length;i++) {
      const neurons=Array.from({length:sizes[i]},()=>{
        const w=Array.from({length:sizes[i-1]},weight);
        const b=new Value(0);
        params.push(...w,b);
        return {w,b};
      });
      layers.push(neurons);
    }
    function predict(row) {
      let values=row;
      for(const neurons of layers) {
        values=neurons.map(({w,b})=>w.reduce((sum,wi,j)=>sum.add(wi.mul(values[j])),b).tanh());
      }
      return values[0];
    }
    function evaluate() {
      const outputs=samples.map(predict);
      const loss=outputs.reduce((sum,v,j)=>sum.add(v.add(-targets[j]).power(2)),new Value(0));
      return {outputs,loss};
    }
    function step(rate,clear=true) {
      const {loss}=evaluate();
      if(clear)for(const p of params)p.grad=0;
      loss.backward();
      for(const p of params)p.data-=rate*p.grad;
    }
    return {params,evaluate,step};
  }
  return {Value,samples,targets,makeNetwork};
})();
