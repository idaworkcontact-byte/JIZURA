import {a,b}from'./chunk-T36ETSJO.js';var L={};a(L,{ACT:()=>at,attnX:()=>qt,buf:()=>F,bytesPerVec4:()=>nt,convX:()=>Ft,createTimer:()=>yt,f16:()=>lt,gapX:()=>Yt,gemmX:()=>_t,im2colX:()=>jt,initDevice:()=>st,lnX:()=>Kt,packConvWeights:()=>Ut,readback:()=>It,readbackAs:()=>pt,resizeX:()=>Lt,rnd:()=>wt,runOnce:()=>Ot,sweepTile:()=>ut,tailX:()=>te,tilesX:()=>Zt,uniform:()=>G});async function st(){if(!navigator.gpu)throw new Error("WebGPU not available");let s=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!s)throw new Error("no adapter");let i=["timestamp-query","shader-f16"].filter(u=>s.features.has(u)),e=s.limits,r={maxStorageBufferBindingSize:e.maxStorageBufferBindingSize,maxBufferSize:e.maxBufferSize,maxComputeWorkgroupStorageSize:e.maxComputeWorkgroupStorageSize,maxComputeInvocationsPerWorkgroup:e.maxComputeInvocationsPerWorkgroup,maxStorageBuffersPerShaderStage:e.maxStorageBuffersPerShaderStage},o=await s.requestDevice({requiredFeatures:i,requiredLimits:r}),a={};try{a=s.info||(s.requestAdapterInfo?await s.requestAdapterInfo():{});}catch{}return {adapter:s,device:o,info:{vendor:a.vendor,architecture:a.architecture,device:a.device,description:a.description},features:[...o.features],limits:{maxStorageBufferBindingSize:o.limits.maxStorageBufferBindingSize,maxBufferSize:o.limits.maxBufferSize,maxComputeWorkgroupStorageSize:o.limits.maxComputeWorkgroupStorageSize}}}function yt(s){let t=s.features.has("timestamp-query"),i,e,r;t&&(i=s.createQuerySet({type:"timestamp",count:2}),e=s.createBuffer({size:16,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC}),r=s.createBuffer({size:16,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}));async function o(f,c){let l=s.createCommandEncoder(),d=l.beginComputePass(t?{timestampWrites:{querySet:i,beginningOfPassWriteIndex:0,endOfPassWriteIndex:1}}:{});for(let b=0;b<f;b++)for(let m of c)d.setPipeline(m.pipeline),d.setBindGroup(0,m.bindGroup),d.dispatchWorkgroups(m.groups[0],m.groups[1]||1);d.end(),t&&(l.resolveQuerySet(i,0,2,e,0),l.copyBufferToBuffer(e,0,r,0,16));let h=performance.now();s.queue.submit([l.finish()]),await s.queue.onSubmittedWorkDone();let n=(performance.now()-h)*1e6;if(!t)return n;await r.mapAsync(GPUMapMode.READ);let p=new BigInt64Array(r.getMappedRange().slice(0));r.unmap();let g=Number(p[1]-p[0]);return g>0?g:n}let a=300;async function u(f,c={}){let l=c.targetMs??3,d=c.trials??3,h=c.maxChain??64,n=1;await o(1,f);let p=await o(n,f);for(;p<l*1e6&&n<h&&p/n*n*2<a*1e6;)n=Math.min(h,n*Math.max(2,Math.ceil(l*1e6/Math.max(p,1))),Math.max(1,Math.floor(a*1e6/(p/n)))),p=await o(n,f);let g=[];for(let b=0;b<d;b++)g.push(await o(n,f)/n);return g.sort((b,m)=>b-m),{ns:g[g.length>>1],chain:n,samples:g,timestamp:t}}return {measure:u,hasTs:t,setMaxSubmitMs:f=>{a=f;}}}var Pt=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC,F=(s,t,i)=>{let e=s.createBuffer({size:Math.max(16,Math.ceil(t/16)*16),usage:Pt});return i&&s.queue.writeBuffer(e,0,i),e},G=(s,t)=>{let i=s.createBuffer({size:Math.max(16,Math.ceil(t.byteLength/16)*16),usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});return s.queue.writeBuffer(i,0,t),i},wt=(s,t=1)=>{let i=new Float32Array(s);for(let e=0;e<s;e++)i[e]=(Math.random()*2-1)*t;return i};async function It(s,t,i){let e=s.createBuffer({size:i,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),r=s.createCommandEncoder();r.copyBufferToBuffer(t,0,e,0,i),s.queue.submit([r.finish()]),await e.mapAsync(GPUMapMode.READ);let o=new Float32Array(e.getMappedRange().slice(0));return e.unmap(),e.destroy(),o}async function Ot(s,t){let i=s.createCommandEncoder(),e=i.beginComputePass();for(let r of t)e.setPipeline(r.pipeline),e.setBindGroup(0,r.bindGroup),e.dispatchWorkgroups(r.groups[0],r.groups[1]||1);e.end(),s.queue.submit([i.finish()]),await s.queue.onSubmittedWorkDone();}var at={none:0,relu:1,sigmoid:2,gelu:3,sigmoid2:4};function Ut(s,t){let i=t.Cin/4,e=t.Cout/4,r=t.K,o=new Float32Array(e*i*r*r*16),a=(u,f,c,l)=>s[((u*t.Cin+f)*r+c)*r+l];for(let u=0;u<e;u++)for(let f=0;f<i;f++)for(let c=0;c<r;c++)for(let l=0;l<r;l++){let d=(((u*i+f)*r+c)*r+l)*16;for(let h=0;h<4;h++)for(let n=0;n<4;n++)o[d+h*4+n]=a(4*u+n,4*f+h,c,l);}return o}var ot=new Map;function U(s,t,i){return ot.has(t)||ot.set(t,s.createComputePipelineAsync({layout:"auto",compute:{module:s.createShaderModule({code:i}),entryPoint:"main"}})),ot.get(t)}function A(s,t,i){return s.createBindGroup({layout:t.getBindGroupLayout(0),entries:i.map((e,r)=>({binding:r,resource:{buffer:e}}))})}function V(s,t){let i=Math.ceil(s/t),e=Math.min(i,32768);return {groups:[e,Math.ceil(i/e)],xstride:e*t}}var q=s=>new Uint32Array(s),Ct=(s,t=8)=>{let i=1;for(;i<t&&i<s;)i*=2;return i},At=null,Y=s=>At||=F(s,16),I=s=>s==="f16"?`enable f16;
`:"",T=s=>s==="f16"?"f16":"f32",nt=s=>s==="f16"?8:16,ft=`
fn erf_approx(x: vec4<f32>) -> vec4<f32> {
  let s = sign(x); let a = abs(x);
  let t = 1.0 / (1.0 + 0.3275911 * a);
  let y = 1.0 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * exp(-a * a);
  return s * y;
}
fn act(v: vec4<f32>, a: u32) -> vec4<f32> {
  if (a == 1u) { return max(v, vec4<f32>(0.0)); }
  if (a == 2u) { return 1.0 / (1.0 + exp(-v)); }
  if (a == 3u) { return 0.5 * v * (1.0 + erf_approx(v * 0.70710678)); }
  if (a == 4u) { return 2.0 / (1.0 + exp(-v)); }
  return v;
}`;function St(s,t,i,e,r,o=0,a=0){let u=64/r;a=a&&s===4?1:0;let f=T(i),c=T(e),l=n=>Array.from({length:s},(p,g)=>n(g)).join(`
`),d=n=>Array.from({length:t},(p,g)=>n(g)).join(`
`),h=n=>Array.from({length:s},(p,g)=>Array.from({length:t},(b,m)=>n(g,m)).join(`
`)).join(`
`);return `${I(i)}
struct P { H:u32, W:u32, IC4:u32, Ioff:u32, Kc4:u32, WCin4:u32, Wgi0:u32, Cout4:u32, K:u32, stride:u32, pad:u32, act:u32,
           Hout:u32, Wout:u32, npix:u32, xstride:u32, OC4:u32, Ooff:u32, hasRes:u32, RC4:u32, Roff:u32, Orow0:u32, Rbase:u32, _b:u32 };
@group(0) @binding(0) var<storage, read> input: array<vec4<${f}>>;
@group(0) @binding(1) var<storage, read> weights: array<vec4<${f}>>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<${c}>>;
@group(0) @binding(3) var<storage, read_write> output: array<vec4<${f}>>;
@group(0) @binding(4) var<uniform> p: P;
@group(0) @binding(5) var<storage, read> res: array<vec4<${f}>>;
${ft}
@compute @workgroup_size(64)
fn main(@builtin(workgroup_id) wid: vec3<u32>, @builtin(local_invocation_index) lid: u32) {
  let pixelGroups = (p.npix + ${s}u - 1u) / ${s}u;   // npix = pixels in this chunk; global pixel = Rbase + local
  let coutBlocks = (p.Cout4 + ${t}u - 1u) / ${t}u;
  let lane = lid % ${u}u;
  let pg = wid.x * ${u}u + lane;
  let gb = wid.y * ${r}u + lid / ${u}u;
${l(n=>`  let pr${n} = ${o?`wid.x * ${u*s}u + lane + ${n*u}u`:`pg * ${s}u + ${n}u`};`)}
  if (pr0 >= p.npix || gb >= coutBlocks) { return; }
${d(n=>`  let go${n} = min(gb * ${t}u + ${n}u, p.Cout4 - 1u);`)}
${l(n=>`  let pf${n} = p.Rbase + min(pr${n}, p.npix - 1u);
  let y0_${n} = i32((pf${n} / p.Wout) * p.stride) - i32(p.pad);
  let x0_${n} = i32((pf${n} % p.Wout) * p.stride) - i32(p.pad);`)}
${a?d(n=>`  var accM${n} = mat4x4<f32>(vec4<f32>(bias[go${n}]), vec4<f32>(bias[go${n}]), vec4<f32>(bias[go${n}]), vec4<f32>(bias[go${n}]));`):h((n,p)=>`  var acc${n}_${p} = vec4<f32>(bias[go${p}]);`)}
  for (var ky = 0u; ky < p.K; ky = ky + 1u) {
    for (var kx = 0u; kx < p.K; kx = kx + 1u) {
      for (var gi = 0u; gi < p.Kc4; gi = gi + 1u) {
${l(n=>`        var in${n} = vec4<f32>(0.0);
        { let yy = y0_${n} + i32(ky); let xx = x0_${n} + i32(kx);
          if (yy >= 0 && yy < i32(p.H) && xx >= 0 && xx < i32(p.W)) { in${n} = vec4<f32>(input[(u32(yy) * p.W + u32(xx)) * p.IC4 + p.Ioff + gi]); } }`)}
${a?"        let Bm = mat4x4<f32>(in0, in1, in2, in3);":""}
${d(n=>`        { let wb = (((go${n} * p.WCin4 + p.Wgi0 + gi) * p.K + ky) * p.K + kx) * 4u;
          let M = mat4x4<f32>(vec4<f32>(weights[wb]), vec4<f32>(weights[wb + 1u]), vec4<f32>(weights[wb + 2u]), vec4<f32>(weights[wb + 3u]));
${a?`          accM${n} = M * Bm + accM${n};`:l(p=>`          acc${p}_${n} = acc${p}_${n} + M * in${p};`)} }`)}
      }
    }
  }
${h((n,p)=>`  if (pr${n} < p.npix && gb * ${t}u + ${p}u < p.Cout4) {
    var v = ${a?`accM${p}[${n}]`:`acc${n}_${p}`};
    if (p.hasRes == 1u) { v = v + vec4<f32>(res[(p.Orow0 + pf${n}) * p.RC4 + p.Roff + go${p}]); }   // residual first, then activation
    output[(p.Orow0 + pf${n}) * p.OC4 + p.Ooff + go${p}] = vec4<${f}>(act(v, p.act));
  }`)}
}`}async function Ft(s,t){let i=t.Tpix||4,e=t.CB||1,r=t.stride||1,o=t.pad??0,a=t.dt||"f32",u=t.biasDt||"f32",f=t.lay||0,c=t.mm4&&i===4?1:0,l=Math.floor((t.H+2*o-t.K)/r)+1,d=Math.floor((t.W+2*o-t.K)/r)+1,h=t.npix??l*d,n=t.Kc4??t.w.Cin4,p=Math.ceil(h/i),g=Math.ceil(t.Cout4/e),b=Ct(g,t.CW||8),m=64/b,x=[Math.ceil(p/m),Math.ceil(g/b)];if(x[0]>65535)throw new Error("conv: too many row tiles");let v=G(s,q([t.H,t.W,t.in.C4,t.in.off||0,n,t.w.Cin4,t.w.gi0||0,t.Cout4,t.K,r,o,t.act||0,l,d,h,0,t.out.C4,t.out.off||0,t.res?1:0,t.res?.C4||1,t.res?.off||0,t.out.row0||0,t.Rbase||0,0])),w=await U(s,`convX${i}_${e}_${b}_${f}_${c}_${a}_${u}`,St(i,e,a,u,b,f,c));return {pipeline:w,bindGroup:A(s,w,[t.in.buf,t.w.buf,t.bias,t.out.buf,v,t.res?.buf||Y(s)]),groups:x,uniforms:[v],Hout:l,Wout:d,flops:2*h*n*4*t.Cout4*4*t.K*t.K}}function Gt(s,t,i,e,r,o=0,a=0){let u=64/r;a=a&&s===4?1:0;let f=T(i),c=T(e),l=n=>Array.from({length:s},(p,g)=>n(g)).join(`
`),d=n=>Array.from({length:t},(p,g)=>n(g)).join(`
`),h=n=>Array.from({length:s},(p,g)=>Array.from({length:t},(b,m)=>n(g,m)).join(`
`)).join(`
`);return `${I(i)}
struct P { M:u32, IC4:u32, Ioff:u32, Kc4:u32, WCin4:u32, Wgi0:u32, Cout4:u32, act:u32, xstride:u32, OC4:u32, Ooff:u32, hasRes:u32,
           RC4:u32, Roff:u32, Orow0:u32, mode:u32, H:u32, W:u32, Hp:u32, Wp:u32, shift:u32, nWx:u32, Rbase:u32, _b:u32 };
@group(0) @binding(0) var<storage, read> input: array<vec4<${f}>>;
@group(0) @binding(1) var<storage, read> weights: array<vec4<${f}>>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<${c}>>;
@group(0) @binding(3) var<storage, read_write> output: array<vec4<${f}>>;
@group(0) @binding(4) var<uniform> p: P;
@group(0) @binding(5) var<storage, read> res: array<vec4<${f}>>;
${ft}
// Source row for output row r. -1 => zero row (Swin pad token).  p.M = rows in this chunk; global row = Rbase + local.
fn srcRow(r: u32) -> i32 {
  if (p.mode == 1u) {               // window partition of pad(roll(x)): r in [0, nW*49)
    let w = r / 49u; let t = r % 49u;
    let py = (w / p.nWx) * 7u + t / 7u; let px = (w % p.nWx) * 7u + t % 7u;   // shifted, padded grid
    let qy = (py + p.shift) % p.Hp; let qx = (px + p.shift) % p.Wp;           // roll(-shift): shifted[p] = xpad[(p+shift) mod Hp]
    if (qy >= p.H || qx >= p.W) { return -1; }
    return i32(qy * p.W + qx);
  }
  if (p.mode == 2u) {               // window reverse + roll(+shift) + crop: r in [0, H*W)
    let y = r / p.W; let x = r % p.W;
    let sy = (y + p.Hp - p.shift) % p.Hp; let sx = (x + p.Wp - p.shift) % p.Wp;
    let w = (sy / 7u) * p.nWx + sx / 7u; let t = (sy % 7u) * 7u + sx % 7u;
    return i32(w * 49u + t);
  }
  return i32(r);
}
@compute @workgroup_size(64)
fn main(@builtin(workgroup_id) wid: vec3<u32>, @builtin(local_invocation_index) lid: u32) {
  let rowGroups = (p.M + ${s}u - 1u) / ${s}u;
  let coutBlocks = (p.Cout4 + ${t}u - 1u) / ${t}u;
  let lane = lid % ${u}u;
  let rg = wid.x * ${u}u + lane;
  let gb = wid.y * ${r}u + lid / ${u}u;
${l(n=>`  let rr${n} = ${o?`wid.x * ${u*s}u + lane + ${n*u}u`:`rg * ${s}u + ${n}u`};`)}
  if (rr0 >= p.M || gb >= coutBlocks) { return; }
${d(n=>`  let go${n} = min(gb * ${t}u + ${n}u, p.Cout4 - 1u);`)}
${l(n=>`  let r${n} = p.Rbase + min(rr${n}, p.M - 1u);
  let s${n} = srcRow(r${n});`)}
${a?d(n=>`  var accM${n} = mat4x4<f32>(vec4<f32>(bias[go${n}]), vec4<f32>(bias[go${n}]), vec4<f32>(bias[go${n}]), vec4<f32>(bias[go${n}]));`):h((n,p)=>`  var acc${n}_${p} = vec4<f32>(bias[go${p}]);`)}
  for (var gi = 0u; gi < p.Kc4; gi = gi + 1u) {
${l(n=>`    var in${n} = vec4<f32>(0.0);
    if (s${n} >= 0) { in${n} = vec4<f32>(input[u32(s${n}) * p.IC4 + p.Ioff + gi]); }`)}
${a?"    let Bm = mat4x4<f32>(in0, in1, in2, in3);":""}
${d(n=>`    { let wb = (go${n} * p.WCin4 + p.Wgi0 + gi) * 4u;
      let M = mat4x4<f32>(vec4<f32>(weights[wb]), vec4<f32>(weights[wb + 1u]), vec4<f32>(weights[wb + 2u]), vec4<f32>(weights[wb + 3u]));
${a?`      accM${n} = M * Bm + accM${n};`:l(p=>`      acc${p}_${n} = acc${p}_${n} + M * in${p};`)} }`)}
  }
${h((n,p)=>`  if (rr${n} < p.M && gb * ${t}u + ${p}u < p.Cout4) {
    var v = ${a?`accM${p}[${n}]`:`acc${n}_${p}`};
    if (p.hasRes == 1u) { v = v + vec4<f32>(res[(p.Orow0 + r${n}) * p.RC4 + p.Roff + go${p}]); }   // residual first, then activation
    output[(p.Orow0 + r${n}) * p.OC4 + p.Ooff + go${p}] = vec4<${f}>(act(v, p.act));
  }`)}
}`}function Xt(s,t,i,e,r){let o=T(e),a=T(r),u=8*s,f=8*t,c=(l,d)=>Array.from({length:l},(h,n)=>d(n)).join(`
`);return `${I(e)}
struct P { M:u32, IC4:u32, Ioff:u32, Kc4:u32, WCin4:u32, Wgi0:u32, Cout4:u32, act:u32, xstride:u32, OC4:u32, Ooff:u32, hasRes:u32,
           RC4:u32, Roff:u32, Orow0:u32, mode:u32, H:u32, W:u32, Hp:u32, Wp:u32, shift:u32, nWx:u32, Rbase:u32, _b:u32 };
@group(0) @binding(0) var<storage, read> input: array<vec4<${o}>>;
@group(0) @binding(1) var<storage, read> weights: array<vec4<${o}>>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<${a}>>;
@group(0) @binding(3) var<storage, read_write> output: array<vec4<${o}>>;
@group(0) @binding(4) var<uniform> p: P;
@group(0) @binding(5) var<storage, read> res: array<vec4<${o}>>;
${ft}
fn srcRow(r: u32) -> i32 {
  if (p.mode == 1u) {
    let w = r / 49u; let t = r % 49u;
    let py = (w / p.nWx) * 7u + t / 7u; let px = (w % p.nWx) * 7u + t % 7u;
    let qy = (py + p.shift) % p.Hp; let qx = (px + p.shift) % p.Wp;
    if (qy >= p.H || qx >= p.W) { return -1; }
    return i32(qy * p.W + qx);
  }
  if (p.mode == 2u) {
    let y = r / p.W; let x = r % p.W;
    let sy = (y + p.Hp - p.shift) % p.Hp; let sx = (x + p.Wp - p.shift) % p.Wp;
    let w = (sy / 7u) * p.nWx + sx / 7u; let t = (sy % 7u) * 7u + sx % 7u;
    return i32(w * 49u + t);
  }
  return i32(r);
}
var<workgroup> As: array<vec4<f32>, ${u*i}>;        // [bm][BK]   (rows are chunk-local; global = Rbase + local)
var<workgroup> Bs: array<vec4<f32>, ${i*f*4}>;    // [BK][bn] mat4x4 as 4 columns
@compute @workgroup_size(64)
fn main(@builtin(workgroup_id) wid: vec3<u32>, @builtin(local_invocation_index) lid: u32) {
  let lr = lid / 8u; let lc = lid % 8u;
  let rowBase = wid.x * ${u}u; let colBase = wid.y * ${f}u;
${c(s,l=>c(t,d=>`  var acc${l}_${d} = vec4<f32>(bias[min(colBase + ${d*8}u + lc, p.Cout4 - 1u)]);`))}
  let numK = (p.Kc4 + ${i}u - 1u) / ${i}u;
  for (var kt = 0u; kt < numK; kt = kt + 1u) {
    let kBase = kt * ${i}u;
    for (var idx = lid; idx < ${u*i}u; idx = idx + 64u) {
      let r = idx / ${i}u; let kc = idx % ${i}u; let row = rowBase + r; let k = kBase + kc;
      var v = vec4<f32>(0.0);
      if (row < p.M && k < p.Kc4) { let sr = srcRow(p.Rbase + row); if (sr >= 0) { v = vec4<f32>(input[u32(sr) * p.IC4 + p.Ioff + k]); } }
      As[idx] = v;
    }
    for (var idx = lid; idx < ${i*f*4}u; idx = idx + 64u) {
      let kc = idx / ${f*4}u; let rem = idx % ${f*4}u; let c = rem / 4u; let col = rem % 4u;
      let go = colBase + c; let k = kBase + kc;
      var v = vec4<f32>(0.0);
      if (go < p.Cout4 && k < p.Kc4) { v = vec4<f32>(weights[(go * p.WCin4 + p.Wgi0 + k) * 4u + col]); }
      Bs[idx] = v;
    }
    workgroupBarrier();
    for (var kc = 0u; kc < ${i}u; kc = kc + 1u) {
${c(s,l=>`      let a${l} = As[(lr + ${l*8}u) * ${i}u + kc];`)}
${c(t,l=>`      { let b = (kc * ${f}u + lc + ${l*8}u) * 4u; let M = mat4x4<f32>(Bs[b], Bs[b + 1u], Bs[b + 2u], Bs[b + 3u]);
${c(s,d=>`        acc${d}_${l} = acc${d}_${l} + M * a${d};`)} }`)}
    }
    workgroupBarrier();
  }
${c(s,l=>c(t,d=>`  { let rowL = rowBase + lr + ${l*8}u; let row = p.Rbase + rowL; let go = colBase + lc + ${d*8}u;
    if (rowL < p.M && go < p.Cout4) {
      var v = acc${l}_${d};
      if (p.hasRes == 1u) { v = v + vec4<f32>(res[(p.Orow0 + row) * p.RC4 + p.Roff + go]); }
      output[(p.Orow0 + row) * p.OC4 + p.Ooff + go] = vec4<${o}>(act(v, p.act));
    } }`))}
}`}async function _t(s,t){let i=t.Tpix||4,e=t.CB||1,r=t.Kc4??t.w.Cin4,o=t.win||{},a=t.dt||"f32",u=t.biasDt||"f32",f=t.lay||0,c=t.mm4&&i===4?1:0,l,d,h;if(t.lds){let g=t.lds,b=8*i,m=8*e;l=[Math.ceil(t.M/b),Math.ceil(t.Cout4/m)],d=`gemmL${i}_${e}_${g}_${a}_${u}`,h=Xt(i,e,g,a,u);}else {let g=Math.ceil(t.M/i),b=Math.ceil(t.Cout4/e),m=Ct(b,t.CW||8),x=64/m;l=[Math.ceil(g/x),Math.ceil(b/m)],d=`gemmX${i}_${e}_${m}_${f}_${c}_${a}_${u}`,h=Gt(i,e,a,u,m,f,c);}if(l[0]>65535)throw new Error("gemm: too many row tiles");let n=G(s,q([t.M,t.in.C4,t.in.off||0,r,t.w.Cin4,t.w.gi0||0,t.Cout4,t.act||0,0,t.out.C4,t.out.off||0,t.res?1:0,t.res?.C4||1,t.res?.off||0,t.out.row0||0,o.mode||0,o.H||0,o.W||0,o.Hp||0,o.Wp||0,o.shift||0,o.Wp?o.Wp/7:0,t.Rbase||0,0])),p=await U(s,d,h);return {pipeline:p,bindGroup:A(s,p,[t.in.buf,t.w.buf,t.bias,t.out.buf,n,t.res?.buf||Y(s)]),groups:l,uniforms:[n],flops:2*t.M*r*4*t.Cout4*4}}function Dt(s,t){let i=128/s,e=T(t);return `${I(t)}
struct P { rows:u32, C4:u32, eps:f32, rowsX:u32, IC4:u32, Ioff:u32, OC4:u32, Ooff:u32, mode:u32, W:u32, W2:u32, Cq4:u32 };
@group(0) @binding(0) var<storage, read> x: array<vec4<${e}>>;
@group(0) @binding(1) var<storage, read> gamma: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> beta: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> out: array<vec4<${e}>>;
@group(0) @binding(4) var<uniform> p: P;
var<workgroup> red: array<f32, 128>;
fn reduce(lid: u32, lane: u32, v: f32) -> f32 {
  red[lid] = v; workgroupBarrier();
  for (var s = ${s/2}u; s > 0u; s = s >> 1u) { if (lane < s) { red[lid] = red[lid] + red[lid + s]; } workgroupBarrier(); }
  let r = red[lid - lane]; workgroupBarrier(); return r;
}
fn load(row: u32, i: u32) -> vec4<f32> {
  if (p.mode == 1u) {
    let q = i / p.Cq4; let cg = i % p.Cq4;
    let y2 = row / p.W2; let x2 = row % p.W2;
    let src = (2u * y2 + (q & 1u)) * p.W + 2u * x2 + (q >> 1u);
    return vec4<f32>(x[src * p.IC4 + p.Ioff + cg]);
  }
  return vec4<f32>(x[row * p.IC4 + p.Ioff + i]);
}
@compute @workgroup_size(128)
fn main(@builtin(workgroup_id) wid: vec3<u32>, @builtin(local_invocation_index) lid: u32) {
  let lane = lid % ${s}u;
  let row = (wid.x + wid.y * p.rowsX) * ${i}u + lid / ${s}u;
  let valid = row < p.rows;
  let rr = min(row, p.rows - 1u);
  let n = f32(p.C4 * 4u);
  var s = vec4<f32>(0.0);
  for (var i = lane; i < p.C4; i = i + ${s}u) { s = s + load(rr, i); }
  let mean = reduce(lid, lane, s.x + s.y + s.z + s.w) / n;
  var v = vec4<f32>(0.0);
  for (var i = lane; i < p.C4; i = i + ${s}u) { let d = load(rr, i) - vec4<f32>(mean); v = v + d * d; }
  let rstd = inverseSqrt(reduce(lid, lane, v.x + v.y + v.z + v.w) / n + p.eps);
  if (valid) { for (var i = lane; i < p.C4; i = i + ${s}u) { out[row * p.OC4 + p.Ooff + i] = vec4<${e}>((load(row, i) - vec4<f32>(mean)) * rstd * gamma[i] + beta[i]); } }
}`}async function Kt(s,t){let i=t.dt||"f32",e=8;for(;e<128&&e<t.C4;)e*=2;let r=Math.ceil(t.rows/(128/e)),o=Math.min(r,32768),a=Math.ceil(r/o),u=new ArrayBuffer(48),f=new Uint32Array(u),c=new Float32Array(u);f[0]=t.rows,f[1]=t.C4,c[2]=1e-5,f[3]=o,f[4]=t.in.C4,f[5]=t.in.off||0,f[6]=t.out.C4,f[7]=t.out.off||0,f[8]=t.s2d?1:0,f[9]=t.s2d?.W||0,f[10]=t.s2d?.W2||0,f[11]=t.s2d?.Cq4||0;let l=s.createBuffer({size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});s.queue.writeBuffer(l,0,u);let d=await U(s,`lnX${e}_${i}`,Dt(e,i));return {pipeline:d,bindGroup:A(s,d,[t.in.buf,t.gamma,t.beta,t.out.buf,l]),groups:[o,a],uniforms:[l],flops:8*t.rows*t.C4*4}}function Ht(s){let t=T(s);return `${I(s)}
struct P { nW:u32, nH:u32, C4:u32, N:u32, scale:f32, useMask:u32, _a:u32, _b:u32 };
@group(0) @binding(0) var<storage, read> qkv: array<vec4<${t}>>;
@group(0) @binding(1) var<storage, read> bias: array<f32>;
@group(0) @binding(2) var<storage, read> mask: array<f32>;
@group(0) @binding(3) var<storage, read_write> out: array<vec4<${t}>>;
@group(0) @binding(4) var<uniform> p: P;
const HD4 = 8u;
var<workgroup> Ks: array<vec4<f32>, 392>;
var<workgroup> Vs: array<vec4<f32>, 392>;
@compute @workgroup_size(64)
fn main(@builtin(workgroup_id) wid: vec3<u32>, @builtin(local_invocation_index) lid: u32) {
  let w = wid.x; let h = wid.y;
  let C4 = p.C4; let N = p.N; let base = w * N;
  for (var i = lid; i < N * HD4; i = i + 64u) {
    let tok = i / HD4; let d = i % HD4;
    let row = (base + tok) * 3u * C4;
    Ks[i] = vec4<f32>(qkv[row + C4 + h * HD4 + d]);
    Vs[i] = vec4<f32>(qkv[row + 2u * C4 + h * HD4 + d]);
  }
  workgroupBarrier();
  if (lid >= N) { return; }
  let row = (base + lid) * 3u * C4;
  var q: array<vec4<f32>, 8>;
  for (var d = 0u; d < HD4; d = d + 1u) { q[d] = vec4<f32>(qkv[row + h * HD4 + d]) * p.scale; }
  var s: array<f32, 49>;
  var mx = -1e30;
  for (var j = 0u; j < N; j = j + 1u) {
    var a = 0.0;
    for (var d = 0u; d < HD4; d = d + 1u) { a = a + dot(q[d], Ks[j * HD4 + d]); }
    a = a + bias[(h * N + lid) * N + j];
    if (p.useMask == 1u) { a = a + mask[(w * N + lid) * N + j]; }
    s[j] = a; mx = max(mx, a);
  }
  var sum = 0.0;
  for (var j = 0u; j < N; j = j + 1u) { let e = exp(s[j] - mx); s[j] = e; sum = sum + e; }
  let inv = 1.0 / sum;
  var o: array<vec4<f32>, 8>;
  for (var d = 0u; d < HD4; d = d + 1u) { o[d] = vec4<f32>(0.0); }
  for (var j = 0u; j < N; j = j + 1u) {
    let pj = s[j] * inv;
    for (var d = 0u; d < HD4; d = d + 1u) { o[d] = o[d] + pj * Vs[j * HD4 + d]; }
  }
  for (var d = 0u; d < HD4; d = d + 1u) { out[(base + lid) * C4 + h * HD4 + d] = vec4<${t}>(o[d]); }
}`}async function qt(s,t){let i=t.C/4,e=t.dt||"f32",r=new ArrayBuffer(32);new Uint32Array(r,0,4).set([t.nW,t.nH,i,49]),new Float32Array(r,16,1)[0]=1/Math.sqrt(32),new Uint32Array(r,20,1)[0]=t.mask?1:0;let o=s.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});s.queue.writeBuffer(o,0,r);let a=await U(s,`attnX_${e}`,Ht(e));return {pipeline:a,bindGroup:A(s,a,[t.qkv,t.bias,t.mask||Y(s),t.out,o]),groups:[t.nW,t.nH],uniforms:[o],flops:4*t.nW*t.nH*49*49*32}}function zt(s){let t=T(s);return `${I(s)}
struct P { H:u32, W:u32, Cin4:u32, K:u32, pad:u32, Off4:u32, Msk4:u32, rowOff:u32, rows:u32, xstride:u32, IC4:u32, Ioff:u32 };
@group(0) @binding(0) var<storage, read> x: array<vec4<${t}>>;
@group(0) @binding(1) var<storage, read> offset: array<vec4<${t}>>;
@group(0) @binding(2) var<storage, read> mask: array<vec4<${t}>>;
@group(0) @binding(3) var<storage, read_write> col: array<vec4<${t}>>;
@group(0) @binding(4) var<uniform> p: P;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  let id = gid.x + gid.y * p.xstride;
  let KK = p.K * p.K;
  if (id >= p.rows * p.W * KK) { return; }
  let pix = id / KK; let tap = id % KK;
  let oy = p.rowOff + pix / p.W; let ox = pix % p.W;
  let i = tap / p.K; let j = tap % p.K;
  let pi = (oy * p.W + ox);
  let oc = 2u * tap;
  let ov = vec4<f32>(offset[pi * p.Off4 + oc / 4u]);
  let dy = ov[oc % 4u]; let dx = ov[oc % 4u + 1u];
  let m = f32(mask[pi * p.Msk4 + tap / 4u][tap % 4u]);
  let sy = f32(i32(oy) - i32(p.pad) + i32(i)) + dy;
  let sx = f32(i32(ox) - i32(p.pad) + i32(j)) + dx;
  let outBase = (pix * KK + tap) * p.Cin4;
  if (sy <= -1.0 || sy >= f32(p.H) || sx <= -1.0 || sx >= f32(p.W)) {
    for (var c = 0u; c < p.Cin4; c = c + 1u) { col[outBase + c] = vec4<${t}>(0.0); }
    return;
  }
  let fy = floor(sy); let fx = floor(sx);
  let ly = sy - fy; let lx = sx - fx;
  let y0 = i32(fy); let x0 = i32(fx);
  let vy0 = y0 >= 0; let vy1 = (y0 + 1) < i32(p.H); let vx0 = x0 >= 0; let vx1 = (x0 + 1) < i32(p.W);
  let w00 = (1.0 - ly) * (1.0 - lx) * m; let w01 = (1.0 - ly) * lx * m; let w10 = ly * (1.0 - lx) * m; let w11 = ly * lx * m;
  let r0 = u32(max(y0, 0)) * p.W; let r1 = u32(max(y0 + 1, 0)) * p.W; let c0 = u32(max(x0, 0)); let c1 = u32(max(x0 + 1, 0));
  for (var c = 0u; c < p.Cin4; c = c + 1u) {
    var v = vec4<f32>(0.0);
    if (vy0 && vx0) { v = v + w00 * vec4<f32>(x[(r0 + c0) * p.IC4 + p.Ioff + c]); }
    if (vy0 && vx1) { v = v + w01 * vec4<f32>(x[(r0 + c1) * p.IC4 + p.Ioff + c]); }
    if (vy1 && vx0) { v = v + w10 * vec4<f32>(x[(r1 + c0) * p.IC4 + p.Ioff + c]); }
    if (vy1 && vx1) { v = v + w11 * vec4<f32>(x[(r1 + c1) * p.IC4 + p.Ioff + c]); }
    col[outBase + c] = vec4<${t}>(v);
  }
}`}async function jt(s,t){let i=t.K*t.K,e=V(t.rows*t.W*i,64),r=t.dt||"f32",o=G(s,q([t.H,t.W,t.Cin4,t.K,Math.floor(t.K/2),t.Off4,t.Msk4,t.rowOff,t.rows,e.xstride,t.IC4,t.Ioff||0])),a=await U(s,`im2colX_${r}`,zt(r));return {pipeline:a,bindGroup:A(s,a,[t.x,t.offset,t.mask,t.col,o]),groups:e.groups,uniforms:[o],flops:t.rows*t.W*i*t.Cin4*4*8}}function Nt(s){let t=T(s);return `${I(s)}
struct P { IH:u32, IW:u32, OH:u32, OW:u32, C4:u32, xstride:u32, IC4:u32, Ioff:u32, OC4:u32, Ooff:u32, hasMul:u32, MC4:u32 };
@group(0) @binding(0) var<storage, read> x: array<vec4<${t}>>;
@group(0) @binding(1) var<storage, read_write> out: array<vec4<${t}>>;
@group(0) @binding(2) var<uniform> p: P;
@group(0) @binding(3) var<storage, read> mul: array<vec4<${t}>>;
fn tap(y: u32, xx: u32, c: u32) -> vec4<f32> {
  var v = vec4<f32>(x[(y * p.IW + xx) * p.IC4 + p.Ioff + c]);
  if (p.hasMul == 1u) { v = v * f32(mul[(y * p.IW + xx) * p.MC4].x); }
  return v;
}
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  let id = gid.x + gid.y * p.xstride;
  if (id >= p.OH * p.OW * p.C4) { return; }
  let c = id % p.C4; let pix = id / p.C4; let ox = pix % p.OW; let oy = pix / p.OW;
  let ry = select(f32(p.IH - 1u) / f32(p.OH - 1u), 0.0, p.OH == 1u);
  let rx = select(f32(p.IW - 1u) / f32(p.OW - 1u), 0.0, p.OW == 1u);
  let sy = f32(oy) * ry; let sx = f32(ox) * rx;
  let y0 = u32(floor(sy)); let x0 = u32(floor(sx));
  let y1 = min(y0 + 1u, p.IH - 1u); let x1 = min(x0 + 1u, p.IW - 1u);
  let ly = sy - f32(y0); let lx = sx - f32(x0);
  let v = (1.0 - ly) * ((1.0 - lx) * tap(y0, x0, c) + lx * tap(y0, x1, c)) + ly * ((1.0 - lx) * tap(y1, x0, c) + lx * tap(y1, x1, c));
  out[pix * p.OC4 + p.Ooff + c] = vec4<${t}>(v);
}`}async function Lt(s,t){let i=V(t.OH*t.OW*t.C4,64),e=t.dt||"f32",r=G(s,q([t.IH,t.IW,t.OH,t.OW,t.C4,i.xstride,t.in.C4,t.in.off||0,t.out.C4,t.out.off||0,t.mul?1:0,t.mul?.C4||1])),o=await U(s,`resizeX_${e}`,Nt(e));return {pipeline:o,bindGroup:A(s,o,[t.in.buf,t.out.buf,r,t.mul?.buf||Y(s)]),groups:i.groups,uniforms:[r],flops:8*t.OH*t.OW*t.C4*4}}function Vt(s){let t=T(s);return `${I(s)}
struct P { npix:u32, C4:u32, Ioff:u32, _b:u32 };
@group(0) @binding(0) var<storage, read> x: array<vec4<${t}>>;
@group(0) @binding(1) var<storage, read_write> out: array<vec4<${t}>>;
@group(0) @binding(2) var<uniform> p: P;
var<workgroup> red: array<vec4<f32>, 256>;
@compute @workgroup_size(256)
fn main(@builtin(workgroup_id) wid: vec3<u32>, @builtin(local_invocation_index) lid: u32) {
  let c = wid.x;
  var s = vec4<f32>(0.0);
  for (var i = lid; i < p.npix; i = i + 256u) { s = s + vec4<f32>(x[i * p.C4 + p.Ioff + c]); }
  red[lid] = s; workgroupBarrier();
  for (var st = 128u; st > 0u; st = st >> 1u) { if (lid < st) { red[lid] = red[lid] + red[lid + st]; } workgroupBarrier(); }
  if (lid == 0u) { out[c] = vec4<${t}>(red[0] / f32(p.npix)); }
}`}async function Yt(s,t){let i=t.dt||"f32",e=G(s,q([t.npix,t.IC4,t.Ioff||0,0])),r=await U(s,`gapX_${i}`,Vt(i));return {pipeline:r,bindGroup:A(s,r,[t.in,t.out,e]),groups:[t.C4,1],uniforms:[e],flops:t.npix*t.C4*4}}function Qt(s){let t=T(s);return `${I(s)}
struct P { S:u32, g:u32, R:u32, C4out:u32, xstride:u32, _a:u32, _b:u32, _c:u32 };
@group(0) @binding(0) var<storage, read> img: array<vec4<${t}>>;
@group(0) @binding(1) var<storage, read_write> out: array<vec4<${t}>>;
@group(0) @binding(2) var<uniform> p: P;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  let id = gid.x + gid.y * p.xstride;
  if (id >= p.S * p.S * p.C4out) { return; }
  let c4 = id % p.C4out; let pix = id / p.C4out; let h = pix / p.S; let w = pix % p.S;
  var v = vec4<f32>(0.0);
  let gg = p.g * p.g;
  for (var k = 0u; k < 4u; k = k + 1u) {
    let cp = c4 * 4u + k;
    if (cp < 3u * gg) {
      let c = cp / gg; let rem = cp % gg; let hg = rem / p.g; let wg = rem % p.g;
      v[k] = f32(img[(hg * p.S + h) * p.R + wg * p.S + w][c]);
    }
  }
  out[pix * p.C4out + c4] = vec4<${t}>(v);
}`}async function Zt(s,t){let i=Math.ceil(3*t.g*t.g/4),e=V(t.S*t.S*i,64),r=t.dt||"f32",o=G(s,q([t.S,t.g,t.g*t.S,i,e.xstride,0,0,0])),a=await U(s,`tilesX_${r}`,Qt(r));return {pipeline:a,bindGroup:A(s,a,[t.img,t.out,o]),groups:e.groups,uniforms:[o],C4:i,flops:0}}function Jt(s){let t=T(s);return `${I(s)}
struct P { R:u32, S:u32, xstride:u32, _a:u32 };
@group(0) @binding(0) var<storage, read> img: array<vec4<${t}>>;
@group(0) @binding(1) var<storage, read> p1: array<vec4<${t}>>;
@group(0) @binding(2) var<storage, read> M: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> ck: array<f32>;
@group(0) @binding(4) var<storage, read> w96: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read> bias: array<f32>;
@group(0) @binding(6) var<storage, read_write> out: array<f32>;
@group(0) @binding(7) var<uniform> p: P;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  let id = gid.x + gid.y * p.xstride;
  if (id >= p.R * p.R) { return; }
  let y = i32(id / p.R); let x = i32(id % p.R); let R = i32(p.R);
  var acc = bias[0];
  let r = f32(p.S - 1u) / f32(p.R - 1u);
  let sy = f32(y) * r; let sx = f32(x) * r;
  let y0 = u32(floor(sy)); let x0 = u32(floor(sx)); let y1 = min(y0 + 1u, p.S - 1u); let x1 = min(x0 + 1u, p.S - 1u);
  let ly = sy - f32(y0); let lx = sx - f32(x0);
  for (var c = 0u; c < 24u; c = c + 1u) {
    let v = (1.0 - ly) * ((1.0 - lx) * vec4<f32>(p1[(y0 * p.S + x0) * 24u + c]) + lx * vec4<f32>(p1[(y0 * p.S + x1) * 24u + c]))
          +        ly  * ((1.0 - lx) * vec4<f32>(p1[(y1 * p.S + x0) * 24u + c]) + lx * vec4<f32>(p1[(y1 * p.S + x1) * 24u + c]));
    acc = acc + dot(v, w96[c]);
  }
  for (var k = 0u; k < 9u; k = k + 1u) {
    let dy = i32(k / 3u) - 1; let dx = i32(k % 3u) - 1;
    let cy = y + dy; let cx = x + dx;
    if (cy < 0 || cy >= R || cx < 0 || cx >= R) { continue; }
    var term = ck[k];
    for (var j = 0u; j < 9u; j = j + 1u) {
      let yy = cy + i32(j / 3u) - 1; let xx = cx + i32(j % 3u) - 1;
      if (yy >= 0 && yy < R && xx >= 0 && xx < R) { term = term + dot(M[k * 9u + j], vec4<f32>(img[u32(yy) * p.R + u32(xx)])); }
    }
    acc = acc + term;
  }
  out[id] = acc;
}`}async function te(s,t){let i=V(t.R*t.R,64),e=t.dt||"f32",r=G(s,q([t.R,t.S,i.xstride,0])),o=await U(s,`tailX_${e}`,Jt(e));return {pipeline:o,bindGroup:A(s,o,[t.img,t.p1,t.M,t.ck,t.w96,t.bias,t.out,r]),groups:i.groups,uniforms:[r],flops:t.R*t.R*339*2}}async function vt(s,t){let i=t.Kdim/4,e=t.N/4,r=F(s,t.M*t.Kdim*4),o=F(s,e*i*64),a=F(s,t.N*4),u=F(s,t.M*t.N*4),f=await _t(s,{M:t.M,act:t.act||0,Tpix:t.Tpix,CB:t.CB,CW:t.CW,lay:t.lay,mm4:t.mm4,lds:t.lds,in:{buf:r,C4:i},w:{buf:o,Cin4:i},bias:a,Cout4:e,out:{buf:u,C4:e}}),c=[r,o,a,u,...f.uniforms];return {steps:[f],flops:2*t.M*t.Kdim*t.N,destroy:()=>c.forEach(l=>l.destroy())}}async function ut(s,t,i={}){let e=yt(s);e.setMaxSubmitMs(150);let r={},o=await vt(s,{M:512,Kdim:384,N:384,act:0,Tpix:2,CB:2,CW:8}),a=await e.measure(o.steps,{trials:2,maxChain:4}),u=o.flops/a.ns;o.destroy();let f=Math.max(256,Math.min(8192,Math.floor(u*1e9*.015/(2*384*384)/256)*256)),c=i.shape||{M:f,Kdim:384,N:384};t?.(`sweep calibration ${u.toFixed(0)} GFLOP/s \u2192 GEMM M=${c.M}`);let l=[];for(let g of [1,8,64])for(let b of [0,1])for(let[m,x]of [[2,1],[4,1],[8,1],[2,2],[4,2],[8,2],[2,4],[4,4]])for(let v of m===4?[0,1]:[0])l.push({key:`${m}x${x}w${g}${b?"s":""}${v?"m":""}`,cfg:{Tpix:m,CB:x,CW:g,lay:b,mm4:v}});let d=s.limits.maxComputeWorkgroupStorageSize;for(let g of [4,8,16])for(let[b,m]of [[2,2],[4,2],[2,4],[4,4],[8,4],[4,8]])(8*b*g+g*8*m*4)*16<=d&&l.push({key:`${b}x${m}L${g}`,cfg:{Tpix:b,CB:m,lds:g}});let h=1/0;for(let{key:g,cfg:b}of l)try{let m=await vt(s,{...c,act:0,...b}),v=(await e.measure(m.steps,{trials:1,maxChain:1})).ns;if(v<4*h){let w=await e.measure(m.steps,{trials:2,maxChain:4});v=Math.min(v,w.ns);}r[g]=m.flops/v,h=Math.min(h,v),m.destroy();}catch{r[g]=0;}let n=Object.entries(r).sort((g,b)=>b[1]-g[1]),p=l.find(g=>g.key===n[0][0]).cfg;return t?.(`tile sweep (GFLOP/s): ${n.slice(0,10).map(([g,b])=>`${g}=${b.toFixed(0)}`).join(" ")} \u2026 worst ${n[n.length-1][0]}=${n[n.length-1][1].toFixed(0)} \u2192 ${n[0][0]}`),{T:p.Tpix,CB:p.CB,CW:p.CW||8,lay:p.lay||0,mm4:p.mm4||0,lds:p.lds||0,key:n[0][0],sweep:r,gflops:u}}var lt={encode(s){if(typeof Float16Array<"u")return new Uint16Array(new Float16Array(s).buffer);let t=new Uint16Array(s.length),i=new DataView(new ArrayBuffer(4));for(let e=0;e<s.length;e++){i.setFloat32(0,s[e]);let r=i.getUint32(0),o=r>>>16&32768,a=(r>>>23&255)-127+15,u=r&8388607;if(a>=31)t[e]=o|31744|(u&&(r>>>23&255)===255?512:0);else if(a<=0)if(a<-10)t[e]=o;else {u|=8388608;let f=14-a,c=u>>f,l=u&(1<<f)-1,d=1<<f-1;(l>d||l===d&&c&1)&&c++,t[e]=o|c;}else {let f=o|a<<10|u>>13,c=u&8191;(c>4096||c===4096&&f&1)&&f++,t[e]=f;}}return t},decode(s){if(typeof Float16Array<"u")return Float32Array.from(new Float16Array(s.buffer,s.byteOffset,s.length));let t=new Float32Array(s.length);for(let i=0;i<s.length;i++){let e=s[i],r=e&32768?-1:1,o=e>>10&31,a=e&1023;t[i]=o===0?r*a*2**-24:o===31?a?NaN:r*(1/0):r*(1+a/1024)*2**(o-15);}return t}};async function pt(s,t,i,e){let r=s.createBuffer({size:i,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),o=s.createCommandEncoder();o.copyBufferToBuffer(t,0,r,0,i),s.queue.submit([o.finish()]),await r.mapAsync(GPUMapMode.READ);let a=r.getMappedRange().slice(0);return r.unmap(),r.destroy(),e==="f16"?lt.decode(new Uint16Array(a)):new Float32Array(a)}var ct=[.485,.456,.406],dt=[.229,.224,.225],ht={cutout:0,alpha:1,solid:2,image:3},ee=`struct VOut { @builtin(position) pos: vec4<f32> };
@vertex fn vs(@builtin(vertex_index) vi: u32) -> VOut {
  let v = array<vec2<f32>, 6>(vec2(-1.0, -1.0), vec2(1.0, -1.0), vec2(-1.0, 1.0), vec2(-1.0, 1.0), vec2(1.0, -1.0), vec2(1.0, 1.0));
  var o: VOut; o.pos = vec4<f32>(v[vi], 0.0, 1.0); return o; }`;function ie(s,t){return `${s==="f16"?`enable f16;
`:""}
struct P { R: u32, _a: u32, _b: u32, _c: u32 };
@group(0) @binding(0) var frame: ${t?"texture_external":"texture_2d<f32>"};
@group(0) @binding(1) var samp: sampler;
@group(0) @binding(2) var<uniform> p: P;
@group(0) @binding(3) var<storage, read_write> out: array<vec4<${s}>>;
@compute @workgroup_size(8, 8, 1) fn main(@builtin(global_invocation_id) g: vec3<u32>) {
  if (g.x >= p.R || g.y >= p.R) { return; }
  let uv = (vec2<f32>(f32(g.x), f32(g.y)) + 0.5) / f32(p.R);
  let c = ${t?"textureSampleBaseClampToEdge(frame, samp, uv)":"textureSampleLevel(frame, samp, uv, 0.0)"}.rgb;
  let n = (c - vec3<f32>(${ct.join(", ")})) / vec3<f32>(${dt.join(", ")});
  out[g.y * p.R + g.x] = vec4<${s}>(vec4<f32>(n, 0.0));
}`}function re(s){return `${ee}
struct P { out_w: u32, out_h: u32, R: u32, mode: u32, bg: vec4<f32> };
@group(0) @binding(0) var frame: ${s?"texture_external":"texture_2d<f32>"};
@group(0) @binding(1) var samp: sampler;
@group(0) @binding(2) var<storage, read> logits: array<f32>;
@group(0) @binding(3) var<uniform> p: P;
@group(0) @binding(4) var bg_tex: texture_2d<f32>;
fn a_at(x: i32, y: i32) -> f32 { return 1.0 / (1.0 + exp(-logits[u32(y) * p.R + u32(x)])); }
@fragment fn fs(in: VOut) -> @location(0) vec4<f32> {
  let uv = in.pos.xy / vec2<f32>(f32(p.out_w), f32(p.out_h));
  let fg = ${s?"textureSampleBaseClampToEdge(frame, samp, uv)":"textureSampleLevel(frame, samp, uv, 0.0)"};
  let s = uv * f32(p.R) - 0.5; let x0 = i32(floor(s.x)); let y0 = i32(floor(s.y)); let fx = s.x - f32(x0); let fy = s.y - f32(y0);
  let m = i32(p.R) - 1; let xa = clamp(x0, 0, m); let xb = clamp(x0 + 1, 0, m); let ya = clamp(y0, 0, m); let yb = clamp(y0 + 1, 0, m);
  let a = clamp(mix(mix(a_at(xa, ya), a_at(xb, ya), fx), mix(a_at(xa, yb), a_at(xb, yb), fx), fy), 0.0, 1.0);
  if (p.mode == 0u) { return vec4<f32>(fg.rgb * a, a); }
  if (p.mode == 1u) { return vec4<f32>(a, a, a, 1.0); }
  var bg = p.bg.rgb;
  if (p.mode == 3u) { bg = textureSampleLevel(bg_tex, samp, uv, 0.0).rgb; }
  return vec4<f32>(fg.rgb * a + bg * (1.0 - a), 1.0);
}`}var Q=class{constructor(t,i=1024){this.device=t;this.R=i;this.ctx=this.canvas.getContext("webgpu"),this.format=navigator.gpu.getPreferredCanvasFormat(),this.ctx.configure({device:t,format:this.format,alphaMode:"premultiplied"}),this.sampler=t.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),this.uIn=t.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),t.queue.writeBuffer(this.uIn,0,new Uint32Array([i,0,0,0])),this.uOut=t.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.dummyBg=t.createTexture({size:[1,1,1],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});}device;R;canvas=new OffscreenCanvas(1,1);ctx;format;sampler;uIn;uOut;dummyBg;pipes={};staging=null;bgTex=null;bgFor=null;upload(t,i){let e=t.width,r=t.height;return (!i||i.width!==e||i.height!==r)&&(i?.destroy(),i=this.device.createTexture({size:[e,r,1],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT})),this.device.queue.copyExternalImageToTexture({source:t,flipY:false},{texture:i},[e,r]),i}async prepare(t){if(typeof VideoFrame<"u"&&t instanceof VideoFrame)try{return this.device.importExternalTexture({source:t}),{w:t.displayWidth,h:t.displayHeight,frame:t,external:!0,release(){}}}catch{let e=await createImageBitmap(t);return this.staging=this.upload(e,this.staging),{w:e.width,h:e.height,frame:e,external:false,release:()=>e.close()}}let i=t;return this.staging=this.upload(i,this.staging),{w:i.width,h:i.height,frame:i,external:false,release(){}}}frameBinding(t){return t.external?this.device.importExternalTexture({source:t.frame}):this.staging.createView()}compute(t,i){return this.pipes[t]||=this.device.createComputePipeline({layout:"auto",compute:{module:this.device.createShaderModule({code:i}),entryPoint:"main"}})}render(t,i){return this.pipes[t]||=this.device.createRenderPipeline({layout:"auto",vertex:{module:this.device.createShaderModule({code:i}),entryPoint:"vs"},fragment:{module:this.device.createShaderModule({code:i}),entryPoint:"fs",targets:[{format:this.format}]},primitive:{topology:"triangle-list"}})}input(t,i){let e=this.R,r=this.device.createBuffer({size:e*e*(i==="f16"?8:16),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST,label:"img"}),o=this.compute(`in_${i}_${t.external}`,ie(i,t.external)),a=this.device.createBindGroup({layout:o.getBindGroupLayout(0),entries:[{binding:0,resource:this.frameBinding(t)},{binding:1,resource:this.sampler},{binding:2,resource:{buffer:this.uIn}},{binding:3,resource:{buffer:r}}]}),u=this.device.createCommandEncoder(),f=u.beginComputePass();return f.setPipeline(o),f.setBindGroup(0,a),f.dispatchWorkgroups(e/8,e/8),f.end(),this.device.queue.submit([u.finish()]),r}composite(t,i,e){let{w:r,h:o}=t;this.canvas.width!==r&&(this.canvas.width=r),this.canvas.height!==o&&(this.canvas.height=o);let a=this.dummyBg;e.kind==="image"&&(this.bgFor!==e.image&&(this.bgTex=this.upload(e.image,this.bgTex),this.bgFor=e.image),a=this.bgTex);let u=new ArrayBuffer(32);new Uint32Array(u,0,4).set([r,o,this.R,ht[e.kind]]);let f=e.kind==="solid"?e.rgb:[0,0,0];new Float32Array(u,16,4).set([f[0],f[1],f[2],0]),this.device.queue.writeBuffer(this.uOut,0,u);let c=this.render(`out_${t.external}`,re(t.external)),l=this.device.createBindGroup({layout:c.getBindGroupLayout(0),entries:[{binding:0,resource:this.frameBinding(t)},{binding:1,resource:this.sampler},{binding:2,resource:{buffer:i}},{binding:3,resource:{buffer:this.uOut}},{binding:4,resource:a.createView()}]}),d=this.device.createCommandEncoder(),h=d.beginRenderPass({colorAttachments:[{view:this.ctx.getCurrentTexture().createView(),clearValue:[0,0,0,0],loadOp:"clear",storeOp:"store"}]});return h.setPipeline(c),h.setBindGroup(0,l),h.draw(6),h.end(),this.device.queue.submit([d.finish()]),this.canvas}};var Z=class s{constructor(t,i){this.kind="webgpu",this.device=t,this.info=i||{},this.features=[...t.features],this.limits={maxStorageBufferBindingSize:t.limits.maxStorageBufferBindingSize,maxComputeWorkgroupStorageSize:t.limits.maxComputeWorkgroupStorageSize},this.hasF16=t.features.has("shader-f16"),this.enc=null,this.prof=null;let e=t;this.k={};for(let r of ["convX","gemmX","lnX","attnX","im2colX","resizeX","gapX","tilesX","tailX"])this.k[r]=o=>L[r](e,o);this.bytesPerVec4=nt;}static async create(){let{device:t,info:i,features:e,limits:r}=await st(),o=new s(t,i);return o.features=e,o.limits=r,o.io=new Q(t),o}alloc(t,i){return t=Math.max(16,Math.ceil(t/16)*16),this.device.createBuffer({size:t,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST,label:i})}destroy(t){t.destroy();}upload(t,i,e=0){this.device.queue.writeBuffer(t,e,i);}constBuf(t,i){return F(this.device,t,i)}dispatch(t,i){this.enc||(this.enc=this.device.createCommandEncoder());let e={};this.prof&&i!=null&&i<this.prof.max&&(e={timestampWrites:{querySet:this.prof.qs,beginningOfPassWriteIndex:2*i,endOfPassWriteIndex:2*i+1}});let r=this.enc.beginComputePass(e);r.setPipeline(t.pipeline),r.setBindGroup(0,t.bindGroup),r.dispatchWorkgroups(t.groups[0],t.groups[1]||1),r.end(),this.pending=(this.pending||0)+1,this.pending>=64&&this.flush();}flush(t){if(this.enc){if(this.prof){let i=Math.min(t??this.prof.max,this.prof.max);i>this.prof.resolved&&(this.enc.resolveQuerySet(this.prof.qs,2*this.prof.resolved,2*(i-this.prof.resolved),this.prof.resolve,16*this.prof.resolved),this.prof.resolved=i);}this.device.queue.submit([this.enc.finish()]),this.enc=null,this.pending=0;}}async sync(){this.flush(),await this.device.queue.onSubmittedWorkDone();}readback(t,i,e){return pt(this.device,t,i,e||"f32")}get profile(){let t=this;return {supported:t.device.features.has("timestamp-query"),enable(i=1024){t.prof={max:i,qs:t.device.createQuerySet({type:"timestamp",count:2*i}),resolve:t.device.createBuffer({size:16*i,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC}),resolved:0};},disable(){t.prof=null;},async results(i){i=Math.min(i,t.prof.resolved);let e=t.device.createBuffer({size:16*i,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),r=t.device.createCommandEncoder();r.copyBufferToBuffer(t.prof.resolve,0,e,0,16*i),t.device.queue.submit([r.finish()]),await e.mapAsync(GPUMapMode.READ);let o=new BigInt64Array(e.getMappedRange().slice(0));return e.unmap(),e.destroy(),Array.from({length:i},(a,u)=>Number(o[2*u+1]-o[2*u]))}}}};var $t=`#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
out vec4 fragColor;`,kt=$t+`
uniform sampler2D u_frame; uniform int TW; uniform int R;
void main() {
  int idx = int(gl_FragCoord.y) * TW + int(gl_FragCoord.x); if (idx >= R * R) discard;
  int y = idx / R; int x = idx - y * R;
  vec2 uv = (vec2(float(x), float(y)) + 0.5) / float(R);
  vec3 n = (texture(u_frame, uv).rgb - vec3(${ct.join(", ")})) / vec3(${dt.join(", ")});
  fragColor = vec4(n, 0.0);
}`,Wt=$t+`
uniform sampler2D u_frame, u_logits, u_bg; uniform int TW; uniform int R; uniform ivec2 u_out; uniform int u_mode; uniform vec3 u_bgColor;
float A(int x, int y) { int i = y * R + x; vec4 v = texelFetch(u_logits, ivec2((i >> 2) % TW, (i >> 2) / TW), 0); int c = i & 3;
  float l = c == 0 ? v.x : (c == 1 ? v.y : (c == 2 ? v.z : v.w)); return 1.0 / (1.0 + exp(-l)); }
void main() {
  vec2 uv = vec2(gl_FragCoord.x / float(u_out.x), (float(u_out.y) - gl_FragCoord.y) / float(u_out.y));   // canvas is bottom-up
  vec4 fg = texture(u_frame, uv);
  vec2 s = uv * float(R) - 0.5; int x0 = int(floor(s.x)), y0 = int(floor(s.y)); float fx = s.x - float(x0), fy = s.y - float(y0);
  int m = R - 1; int xa = clamp(x0, 0, m), xb = clamp(x0 + 1, 0, m), ya = clamp(y0, 0, m), yb = clamp(y0 + 1, 0, m);
  float a = clamp(mix(mix(A(xa, ya), A(xb, ya), fx), mix(A(xa, yb), A(xb, yb), fx), fy), 0.0, 1.0);
  if (u_mode == 0) { fragColor = vec4(fg.rgb * a, a); return; }
  if (u_mode == 1) { fragColor = vec4(a, a, a, 1.0); return; }
  vec3 bg = u_mode == 3 ? texture(u_bg, uv).rgb : u_bgColor;
  fragColor = vec4(fg.rgb * a + bg * (1.0 - a), 1.0);
}`,J=class{constructor(t,i=1024){this.be=t;this.R=i;let e=t.gl,r=()=>{let o=e.createTexture();return e.bindTexture(e.TEXTURE_2D,o),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array(4)),o};this.frameTex=r(),this.bgTex=r();}be;R;frameTex;bgTex;bgFor=null;get canvas(){return this.be.canvas}async prepare(t){let i=this.be.gl,e=typeof VideoFrame<"u"&&t instanceof VideoFrame;return i.bindTexture(i.TEXTURE_2D,this.frameTex),i.texImage2D(i.TEXTURE_2D,0,i.RGBA,i.RGBA,i.UNSIGNED_BYTE,t),{w:e?t.displayWidth:t.width,h:e?t.displayHeight:t.height,release(){}}}input(t,i){let e=this.R,r=this.be.alloc(e*e*this.be.bytesPerVec4(i),"img",i);return this.be.dispatch(this.be.mkStep("io_input",{R:e},{},{u_frame:{tex:this.frameTex}},r,0,e*e,0)),r}composite(t,i,e){let r=this.be.gl,o=this.be.canvas,{w:a,h:u}=t;o.width!==a&&(o.width=a),o.height!==u&&(o.height=u),e.kind==="image"&&this.bgFor!==e.image&&(r.bindTexture(r.TEXTURE_2D,this.bgTex),r.texImage2D(r.TEXTURE_2D,0,r.RGBA,r.RGBA,r.UNSIGNED_BYTE,e.image),this.bgFor=e.image);let f=this.be.program("io_composite"),c=f.uniforms;r.useProgram(f.p);let l=(h,n,p)=>{r.activeTexture(r.TEXTURE0+n),r.bindTexture(r.TEXTURE_2D,p),r.uniform1i(c[h].loc,n);};l("u_frame",0,this.frameTex),l("u_logits",1,i.tex),l("u_bg",2,this.bgTex),r.uniform1i(c.TW.loc,2048),r.uniform1i(c.R.loc,this.R),r.uniform2i(c.u_out.loc,a,u),r.uniform1i(c.u_mode.loc,ht[e.kind]);let d=e.kind==="solid"?e.rgb:[0,0,0];return r.uniform3f(c.u_bgColor.loc,d[0],d[1],d[2]),r.bindFramebuffer(r.FRAMEBUFFER,null),r.viewport(0,0,a,u),r.disable(r.SCISSOR_TEST),r.drawArrays(r.TRIANGLES,0,3),o}};var _=2048,oe=16384,P=`#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform int TW; uniform int idx0; uniform int idx1;
out vec4 fragColor;
vec4 F(sampler2D t, int i) { return texelFetch(t, ivec2(i % TW, i / TW), 0); }
float Fs(sampler2D t, int i) { vec4 v = F(t, i >> 2); int c = i & 3; return c == 0 ? v.x : (c == 1 ? v.y : (c == 2 ? v.z : v.w)); }
float comp(vec4 v, int c) { return c == 0 ? v.x : (c == 1 ? v.y : (c == 2 ? v.z : v.w)); }
vec4 erf_approx(vec4 x) { vec4 s = sign(x); vec4 a = abs(x); vec4 t = 1.0 / (1.0 + 0.3275911 * a);
  vec4 y = 1.0 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * exp(-a * a); return s * y; }
vec4 act(vec4 v, int a) {
  if (a == 1) return max(v, vec4(0.0));
  if (a == 2) return 1.0 / (1.0 + exp(-v));
  if (a == 3) return 0.5 * v * (1.0 + erf_approx(v * 0.70710678));
  if (a == 4) return 2.0 / (1.0 + exp(-v));
  return v; }
int fragIdx() { return int(gl_FragCoord.y) * TW + int(gl_FragCoord.x); }
`,se=`#version 300 es
void main() { vec2 p = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0); gl_Position = vec4(p, 0.0, 1.0); }`,W={};W.conv=P+`
uniform sampler2D input_t, weights_t, bias_t, res_t;
uniform int H, W, IC4, Ioff, Kc4, WCin4, Wgi0, Cout4, Kk, strd, pad, actv, Hout, Wout, npix, OC4, Ooff, hasRes, RC4, Roff, Orow0, Rbase;
void main() {
  int idx = fragIdx(); if (idx < idx0 || idx >= idx1) discard;
  int row = idx / OC4; int go = idx - row * OC4 - Ooff; if (go < 0 || go >= Cout4) discard;
  int pf = row - Orow0; if (pf < Rbase || pf >= Rbase + npix) discard;
  int yo = pf / Wout; int xo = pf - yo * Wout;
  int y0 = yo * strd - pad; int x0 = xo * strd - pad;
  vec4 acc = F(bias_t, go);
  for (int ky = 0; ky < Kk; ky++) { int yy = y0 + ky; if (yy < 0 || yy >= H) continue;
    for (int kx = 0; kx < Kk; kx++) { int xx = x0 + kx; if (xx < 0 || xx >= W) continue;
      int ib = (yy * W + xx) * IC4 + Ioff;
      for (int gi = 0; gi < Kc4; gi++) {
        int wb = (((go * WCin4 + Wgi0 + gi) * Kk + ky) * Kk + kx) * 4;
        mat4 M = mat4(F(weights_t, wb), F(weights_t, wb + 1), F(weights_t, wb + 2), F(weights_t, wb + 3));
        acc += M * F(input_t, ib + gi);
      } } }
  if (hasRes == 1) acc += F(res_t, (Orow0 + pf) * RC4 + Roff + go);
  fragColor = act(acc, actv);
}`;W.gemm=P+`
uniform sampler2D input_t, weights_t, bias_t, res_t;
uniform int M, IC4, Ioff, Kc4, WCin4, Wgi0, Cout4, actv, OC4, Ooff, hasRes, RC4, Roff, Orow0, mode, H, W, Hp, Wp, shiftv, nWx, Rbase;
int srcRow(int r) {
  if (mode == 1) { int w = r / 49; int t = r - w * 49; int py = (w / nWx) * 7 + t / 7; int px = (w - (w / nWx) * nWx) * 7 + (t - (t / 7) * 7);
    int qy = (py + shiftv) % Hp; int qx = (px + shiftv) % Wp; if (qy >= H || qx >= W) return -1; return qy * W + qx; }
  if (mode == 2) { int y = r / W; int x = r - y * W; int sy = (y + Hp - shiftv) % Hp; int sx = (x + Wp - shiftv) % Wp;
    int w = (sy / 7) * nWx + sx / 7; int t = (sy - (sy / 7) * 7) * 7 + (sx - (sx / 7) * 7); return w * 49 + t; }
  return r; }
void main() {
  int idx = fragIdx(); if (idx < idx0 || idx >= idx1) discard;
  int row = idx / OC4; int go = idx - row * OC4 - Ooff; if (go < 0 || go >= Cout4) discard;
  int r = row - Orow0; if (r < Rbase || r >= Rbase + M) discard;
  int s = srcRow(r);
  vec4 acc = F(bias_t, go);
  if (s >= 0) { int ib = s * IC4 + Ioff; int wb0 = (go * WCin4 + Wgi0) * 4;
    for (int gi = 0; gi < Kc4; gi++) { int wb = wb0 + gi * 4;
      mat4 Mw = mat4(F(weights_t, wb), F(weights_t, wb + 1), F(weights_t, wb + 2), F(weights_t, wb + 3));
      acc += Mw * F(input_t, ib + gi); } }
  if (hasRes == 1) acc += F(res_t, (Orow0 + r) * RC4 + Roff + go);
  fragColor = act(acc, actv);
}`;var Mt=`
uniform sampler2D x_t;
uniform int rows, C4, IC4, Ioff, mode, W, W2, Cq4;
vec4 load(int row, int i) {
  if (mode == 1) { int q = i / Cq4; int cg = i - q * Cq4; int y2 = row / W2; int x2 = row - y2 * W2;
    int src = (2 * y2 + (q & 1)) * W + 2 * x2 + (q >> 1); return F(x_t, src * IC4 + Ioff + cg); }
  return F(x_t, row * IC4 + Ioff + i); }`;W.lnStats=P+Mt+`
uniform float eps;
void main() {
  int row = fragIdx(); if (row >= rows) discard;
  float n = float(C4 * 4);
  vec4 s = vec4(0.0); for (int i = 0; i < C4; i++) s += load(row, i);
  float mean = (s.x + s.y + s.z + s.w) / n;
  vec4 v = vec4(0.0); for (int i = 0; i < C4; i++) { vec4 d = load(row, i) - vec4(mean); v += d * d; }
  float rstd = inversesqrt((v.x + v.y + v.z + v.w) / n + eps);
  fragColor = vec4(mean, rstd, 0.0, 0.0);
}`;W.lnApply=P+Mt+`
uniform sampler2D stats_t, gamma_t, beta_t;
uniform int OC4, Ooff;
void main() {
  int idx = fragIdx(); if (idx < idx0 || idx >= idx1) discard;
  int row = idx / OC4; int i = idx - row * OC4 - Ooff; if (i < 0 || i >= C4 || row >= rows) discard;
  vec4 st = F(stats_t, row);
  fragColor = (load(row, i) - vec4(st.x)) * st.y * F(gamma_t, i) + F(beta_t, i);
}`;W.attn=P+`
uniform sampler2D qkv_t, bias_t, mask_t;
uniform int nW, nH, C4, N, useMask; uniform float scale;
void main() {
  int idx = fragIdx(); if (idx < idx0 || idx >= idx1) discard;
  int tok = idx / C4; int g = idx - tok * C4; int h = g / 8;
  int w = tok / N; int i = tok - w * N; int base = w * N;
  int rowq = (base + i) * 3 * C4 + h * 8;
  vec4 q[8]; for (int d = 0; d < 8; d++) q[d] = F(qkv_t, rowq + d) * scale;
  float s[49]; float mx = -1e30;
  for (int j = 0; j < N; j++) { int rk = (base + j) * 3 * C4 + C4 + h * 8; float a = 0.0;
    for (int d = 0; d < 8; d++) a += dot(q[d], F(qkv_t, rk + d));
    a += Fs(bias_t, (h * N + i) * N + j); if (useMask == 1) a += Fs(mask_t, (w * N + i) * N + j);
    s[j] = a; mx = max(mx, a); }
  float sum = 0.0; for (int j = 0; j < N; j++) { s[j] = exp(s[j] - mx); sum += s[j]; }
  vec4 o = vec4(0.0); float inv = 1.0 / sum;
  for (int j = 0; j < N; j++) o += (s[j] * inv) * F(qkv_t, (base + j) * 3 * C4 + 2 * C4 + g);
  fragColor = o;
}`;W.im2col=P+`
uniform sampler2D x_t, offset_t, mask_t;
uniform int H, W, Cin4, Kk, pad, Off4, Msk4, rowOff, rows, IC4, Ioff;
void main() {
  int idx = fragIdx(); if (idx < idx0 || idx >= idx1) discard;
  int KK = Kk * Kk; int per = KK * Cin4;
  int pix = idx / per; int rem = idx - pix * per; int tap = rem / Cin4; int c = rem - tap * Cin4;
  int oy = rowOff + pix / W; int ox = pix - (pix / W) * W; int i = tap / Kk; int j = tap - i * Kk;
  int pi = oy * W + ox; int oc = 2 * tap;
  vec4 ov = F(offset_t, pi * Off4 + oc / 4); float dy = comp(ov, oc & 3); float dx = comp(ov, (oc & 3) + 1);
  float m = comp(F(mask_t, pi * Msk4 + tap / 4), tap & 3);
  float sy = float(oy - pad + i) + dy; float sx = float(ox - pad + j) + dx;
  if (sy <= -1.0 || sy >= float(H) || sx <= -1.0 || sx >= float(W)) { fragColor = vec4(0.0); return; }
  float fy = floor(sy); float fx = floor(sx); float ly = sy - fy; float lx = sx - fx; int y0 = int(fy); int x0 = int(fx);
  vec4 v = vec4(0.0);
  if (y0 >= 0 && x0 >= 0) v += (1.0 - ly) * (1.0 - lx) * m * F(x_t, (y0 * W + x0) * IC4 + Ioff + c);
  if (y0 >= 0 && x0 + 1 < W) v += (1.0 - ly) * lx * m * F(x_t, (y0 * W + x0 + 1) * IC4 + Ioff + c);
  if (y0 + 1 < H && x0 >= 0) v += ly * (1.0 - lx) * m * F(x_t, ((y0 + 1) * W + x0) * IC4 + Ioff + c);
  if (y0 + 1 < H && x0 + 1 < W) v += ly * lx * m * F(x_t, ((y0 + 1) * W + x0 + 1) * IC4 + Ioff + c);
  fragColor = v;
}`;W.resize=P+`
uniform sampler2D x_t, mul_t;
uniform int IH, IW, OH, OW, C4, IC4, Ioff, OC4, Ooff, hasMul, MC4;
vec4 tap(int y, int xx, int c) { vec4 v = F(x_t, (y * IW + xx) * IC4 + Ioff + c); if (hasMul == 1) v *= F(mul_t, (y * IW + xx) * MC4).x; return v; }
void main() {
  int idx = fragIdx(); if (idx < idx0 || idx >= idx1) discard;
  int pix = idx / OC4; int c = idx - pix * OC4 - Ooff; if (c < 0 || c >= C4 || pix >= OH * OW) discard;
  int oy = pix / OW; int ox = pix - oy * OW;
  float ry = (OH == 1) ? 0.0 : float(IH - 1) / float(OH - 1); float rx = (OW == 1) ? 0.0 : float(IW - 1) / float(OW - 1);
  float sy = float(oy) * ry; float sx = float(ox) * rx; int y0 = int(floor(sy)); int x0 = int(floor(sx));
  int y1 = min(y0 + 1, IH - 1); int x1 = min(x0 + 1, IW - 1); float ly = sy - float(y0); float lx = sx - float(x0);
  fragColor = (1.0 - ly) * ((1.0 - lx) * tap(y0, x0, c) + lx * tap(y0, x1, c)) + ly * ((1.0 - lx) * tap(y1, x0, c) + lx * tap(y1, x1, c));
}`;W.gap=P+`
uniform sampler2D x_t; uniform int npix, IC4, Ioff, C4;
void main() { int c = fragIdx(); if (c >= C4) discard; vec4 s = vec4(0.0); for (int i = 0; i < npix; i++) s += F(x_t, i * IC4 + Ioff + c); fragColor = s / float(npix); }`;W.tiles=P+`
uniform sampler2D img_t; uniform int S, g, R, C4out;
void main() {
  int idx = fragIdx(); if (idx < idx0 || idx >= idx1) discard;
  int pix = idx / C4out; int c4 = idx - pix * C4out; int h = pix / S; int w = pix - h * S; int gg = g * g;
  vec4 v = vec4(0.0);
  for (int k = 0; k < 4; k++) { int cp = c4 * 4 + k; if (cp < 3 * gg) { int c = cp / gg; int rem = cp - c * gg; int hg = rem / g; int wg = rem - hg * g;
    float val = comp(F(img_t, (hg * S + h) * R + wg * S + w), c); if (k == 0) v.x = val; else if (k == 1) v.y = val; else if (k == 2) v.z = val; else v.w = val; } }
  fragColor = v;
}`;W.tail=P+`
uniform sampler2D img_t, p1_t, M_t, ck_t, w96_t, bias_t; uniform int R, S;
float logit(int id) {
  int y = id / R; int x = id - y * R;
  float acc = Fs(bias_t, 0);
  float r = float(S - 1) / float(R - 1); float sy = float(y) * r; float sx = float(x) * r;
  int y0 = int(floor(sy)); int x0 = int(floor(sx)); int y1 = min(y0 + 1, S - 1); int x1 = min(x0 + 1, S - 1); float ly = sy - float(y0); float lx = sx - float(x0);
  for (int c = 0; c < 24; c++) { vec4 v = (1.0 - ly) * ((1.0 - lx) * F(p1_t, (y0 * S + x0) * 24 + c) + lx * F(p1_t, (y0 * S + x1) * 24 + c)) + ly * ((1.0 - lx) * F(p1_t, (y1 * S + x0) * 24 + c) + lx * F(p1_t, (y1 * S + x1) * 24 + c)); acc += dot(v, F(w96_t, c)); }
  for (int k = 0; k < 9; k++) { int dy = k / 3 - 1; int dx = k - (k / 3) * 3 - 1; int cy = y + dy; int cx = x + dx; if (cy < 0 || cy >= R || cx < 0 || cx >= R) continue;
    float term = Fs(ck_t, k);
    for (int j = 0; j < 9; j++) { int yy = cy + j / 3 - 1; int xx = cx + (j - (j / 3) * 3) - 1; if (yy >= 0 && yy < R && xx >= 0 && xx < R) term += dot(F(M_t, k * 9 + j), F(img_t, yy * R + xx)); }
    acc += term; }
  return acc;
}
// scalar f32 layout: texel i holds logits[4i..4i+3] (same bytes as the WGSL array<f32>)
void main() { int i4 = fragIdx(); if (i4 * 4 >= R * R) discard; int b = i4 * 4; fragColor = vec4(logit(b), logit(b + 1), logit(b + 2), logit(b + 3)); }`;W.copy=P+"uniform sampler2D src_t; void main() { int i = fragIdx(); fragColor = F(src_t, i); }";W.io_input=kt;W.io_composite=Wt;var gt=class{constructor(t,i,e,r){if(this.be=t,this.texels=i,this.dt=e,this.label=r,this.h=Math.max(1,Math.ceil(i/_)),this.h>oe)throw new Error(`tensor too large for a texture: ${i} texels (${r})`);let o=t.gl;this.tex=o.createTexture(),o.bindTexture(o.TEXTURE_2D,this.tex),o.texStorage2D(o.TEXTURE_2D,1,e==="f16"?o.RGBA16F:o.RGBA32F,_,this.h),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_MIN_FILTER,o.NEAREST),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_MAG_FILTER,o.NEAREST),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_WRAP_S,o.CLAMP_TO_EDGE),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_WRAP_T,o.CLAMP_TO_EDGE),this.fbo=null,t.allocated+=i*(e==="f16"?8:16);}framebuffer(){let t=this.be.gl;return this.fbo||(this.fbo=t.createFramebuffer(),t.bindFramebuffer(t.FRAMEBUFFER,this.fbo),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,this.tex,0)),this.fbo}destroy(){let t=this.be.gl;this.fbo&&t.deleteFramebuffer(this.fbo),t.deleteTexture(this.tex),this.be.allocated-=this.texels*(this.dt==="f16"?8:16);}},j=class s{static async create(){let t=new OffscreenCanvas(4,4),i=t.getContext("webgl2",{antialias:false,depth:false,stencil:false,alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:false,powerPreference:"high-performance",failIfMajorPerformanceCaveat:false});if(!i)throw new Error("WebGL2 not available");let e=new s(i);return e.canvas=t,e.io=new J(e),e}constructor(t){if(this.kind="webgl",this.gl=t,this.device=null,this.allocated=0,!t.getExtension("EXT_color_buffer_float"))throw new Error("EXT_color_buffer_float missing: cannot render to float textures");this.hasF16=true;let e=t.getExtension("WEBGL_debug_renderer_info");if(this.info={vendor:e?t.getParameter(e.UNMASKED_VENDOR_WEBGL):t.getParameter(t.VENDOR),description:e?t.getParameter(e.UNMASKED_RENDERER_WEBGL):t.getParameter(t.RENDERER),architecture:"webgl2"},this.features=["webgl2","EXT_color_buffer_float"],this.limits={maxTextureSize:t.getParameter(t.MAX_TEXTURE_SIZE)},this.limits.maxTextureSize<_)throw new Error("MAX_TEXTURE_SIZE < "+_);this.timerExt=t.getExtension("EXT_disjoint_timer_query_webgl2"),t.disable(t.DEPTH_TEST),t.disable(t.BLEND),t.disable(t.DITHER),this.programs={},this.prof=null,this.k={convX:r=>this.convX(r),gemmX:r=>this.gemmX(r),lnX:r=>this.lnX(r),attnX:r=>this.attnX(r),im2colX:r=>this.im2colX(r),resizeX:r=>this.resizeX(r),gapX:r=>this.gapX(r),tilesX:r=>this.tilesX(r),tailX:r=>this.tailX(r)};}bytesPerVec4(t){return t==="f16"?8:16}alloc(t,i,e="f32"){return new gt(this,Math.max(1,Math.ceil(t/this.bytesPerVec4(e))),e,i)}destroy(t){t.destroy();}constBuf(t,i,e="f32",r=""){i instanceof Uint16Array?e="f16":i instanceof Float32Array&&(e="f32");let o=this.alloc(t,r,e);return i&&this.upload(o,i),o}upload(t,i){let e=this.gl,r=_*4,o=Math.floor(i.length/r),a=i.length-o*r;e.bindTexture(e.TEXTURE_2D,t.tex);let u=t.dt==="f16"?e.HALF_FLOAT:e.FLOAT;if(o>0&&e.texSubImage2D(e.TEXTURE_2D,0,0,0,_,o,e.RGBA,u,i.subarray(0,o*r)),a>0){let f=new(t.dt==="f16"?Uint16Array:Float32Array)(r);f.set(i.subarray(o*r)),e.texSubImage2D(e.TEXTURE_2D,0,0,o,_,1,e.RGBA,u,f);}}program(t){if(this.programs[t])return this.programs[t];let i=this.gl,e=(u,f)=>{let c=i.createShader(u);if(i.shaderSource(c,f),i.compileShader(c),!i.getShaderParameter(c,i.COMPILE_STATUS))throw new Error(`${t}: ${i.getShaderInfoLog(c)}`);return c},r=i.createProgram();if(i.attachShader(r,e(i.VERTEX_SHADER,se)),i.attachShader(r,e(i.FRAGMENT_SHADER,W[t])),i.linkProgram(r),!i.getProgramParameter(r,i.LINK_STATUS))throw new Error(`${t} link: ${i.getProgramInfoLog(r)}`);let o={},a=i.getProgramParameter(r,i.ACTIVE_UNIFORMS);for(let u=0;u<a;u++){let f=i.getActiveUniform(r,u);o[f.name]={loc:i.getUniformLocation(r,f.name),type:f.type};}return this.programs[t]={p:r,uniforms:o}}mkStep(t,i,e,r,o,a,u,f,c={}){return {gl:true,name:t,ints:i,floats:e,texs:r,out:o,idx0:a,idx1:u,flops:f,uniforms:c.owned||[]}}dispatch(t,i){let e=this.gl,r=this.program(t.name);e.useProgram(r.p);let o=(l,d)=>{let h=r.uniforms[l];h&&(h.type===e.FLOAT?e.uniform1f(h.loc,d):e.uniform1i(h.loc,d));};o("TW",_),o("idx0",t.idx0),o("idx1",t.idx1);for(let[l,d]of Object.entries(t.ints))o(l,d);for(let[l,d]of Object.entries(t.floats||{}))o(l,d);let a=0;for(let[l,d]of Object.entries(t.texs)){let h=r.uniforms[l];h&&(e.activeTexture(e.TEXTURE0+a),e.bindTexture(e.TEXTURE_2D,(d||this.dummy()).tex),e.uniform1i(h.loc,a),a++);}e.bindFramebuffer(e.FRAMEBUFFER,t.out.framebuffer()),e.viewport(0,0,_,t.out.h);let u=Math.floor(t.idx0/_),f=Math.min(t.out.h,Math.ceil(t.idx1/_));e.enable(e.SCISSOR_TEST),e.scissor(0,u,_,Math.max(1,f-u));let c=null;this.prof&&this.timerExt&&i!=null&&i<this.prof.max&&(c=e.createQuery(),e.beginQuery(this.timerExt.TIME_ELAPSED_EXT,c)),e.drawArrays(e.TRIANGLES,0,3),c&&(e.endQuery(this.timerExt.TIME_ELAPSED_EXT),this.prof.queries[i]=c),e.disable(e.SCISSOR_TEST);}dummy(){return this._dummy||=this.constBuf(16,new Float32Array(4),"f32","dummy")}flush(){this.gl.flush();}async sync(){let t=this.gl,i=t.fenceSync(t.SYNC_GPU_COMMANDS_COMPLETE,0);for(t.flush();;){let e=t.clientWaitSync(i,0,0);if(e===t.ALREADY_SIGNALED||e===t.CONDITION_SATISFIED)break;if(e===t.WAIT_FAILED)throw new Error("fence wait failed");await new Promise(r=>setTimeout(r,1));}t.deleteSync(i);}async readback(t,i,e="f32",r=false){let o=this.gl,a=t;t.dt==="f16"&&(a=this.alloc(t.texels*16,"rb_copy","f32"),this.dispatch(this.mkStep("copy",{},{},{src_t:t},a,0,t.texels,0))),await this.sync();let u=Math.min(t.texels,Math.ceil(i/this.bytesPerVec4(t.dt))),f=Math.ceil(u/_),c=new Float32Array(f*_*4);return o.bindFramebuffer(o.FRAMEBUFFER,a.framebuffer()),o.readPixels(0,0,_,f,o.RGBA,o.FLOAT,c),a!==t&&a.destroy(),c.subarray(0,u*4).slice()}get profile(){let t=this;return {supported:!!t.timerExt,enable(i=1024){t.prof={max:i,queries:[]};},disable(){t.prof=null;},async results(i){let e=t.gl,r=[];for(let o=0;o<Math.min(i,t.prof.queries.length);o++){let a=t.prof.queries[o];if(!a){r.push(0);continue}for(;!e.getQueryParameter(a,e.QUERY_RESULT_AVAILABLE);)await new Promise(u=>setTimeout(u,1));r.push(e.getQueryParameter(a,e.QUERY_RESULT)),e.deleteQuery(a);}return r}}}convX(t){let i=t.stride||1,e=t.pad??0,r=Math.floor((t.H+2*e-t.K)/i)+1,o=Math.floor((t.W+2*e-t.K)/i)+1,a=t.npix??r*o,u=t.Rbase||0,f=t.Kc4??t.w.Cin4,c=t.out.row0||0,l=t.out.C4,d=(c+u)*l,h=(c+u+a)*l;return this.mkStep("conv",{H:t.H,W:t.W,IC4:t.in.C4,Ioff:t.in.off||0,Kc4:f,WCin4:t.w.Cin4,Wgi0:t.w.gi0||0,Cout4:t.Cout4,Kk:t.K,strd:i,pad:e,actv:t.act||0,Hout:r,Wout:o,npix:a,OC4:l,Ooff:t.out.off||0,hasRes:t.res?1:0,RC4:t.res?.C4||1,Roff:t.res?.off||0,Orow0:c,Rbase:u},{},{input_t:t.in.buf,weights_t:t.w.buf,bias_t:t.bias,res_t:t.res?.buf},t.out.buf,d,h,2*a*f*4*t.Cout4*4*t.K*t.K)}gemmX(t){let i=t.Kc4??t.w.Cin4,e=t.win||{},r=t.Rbase||0,o=t.out.row0||0,a=t.out.C4,u=(o+r)*a,f=(o+r+t.M)*a;return this.mkStep("gemm",{M:t.M,IC4:t.in.C4,Ioff:t.in.off||0,Kc4:i,WCin4:t.w.Cin4,Wgi0:t.w.gi0||0,Cout4:t.Cout4,actv:t.act||0,OC4:a,Ooff:t.out.off||0,hasRes:t.res?1:0,RC4:t.res?.C4||1,Roff:t.res?.off||0,Orow0:o,mode:e.mode||0,H:e.H||0,W:e.W||0,Hp:e.Hp||0,Wp:e.Wp||0,shiftv:e.shift||0,nWx:e.Wp?e.Wp/7:1,Rbase:r},{},{input_t:t.in.buf,weights_t:t.w.buf,bias_t:t.bias,res_t:t.res?.buf},t.out.buf,u,f,2*t.M*i*4*t.Cout4*4)}lnX(t){let i=this.alloc(t.rows*16,"ln_stats","f32"),e={rows:t.rows,C4:t.C4,IC4:t.in.C4,Ioff:t.in.off||0,mode:t.s2d?1:0,W:t.s2d?.W||0,W2:t.s2d?.W2||0,Cq4:t.s2d?.Cq4||1},r=this.mkStep("lnStats",e,{eps:1e-5},{x_t:t.in.buf},i,0,t.rows,0),o=this.mkStep("lnApply",{...e,OC4:t.out.C4,Ooff:t.out.off||0},{},{x_t:t.in.buf,stats_t:i,gamma_t:t.gamma,beta_t:t.beta},t.out.buf,0,t.rows*t.out.C4,8*t.rows*t.C4*4,{owned:[i]});return o.pre=r,o}attnX(t){let i=t.C/4,e=49;return this.mkStep("attn",{nW:t.nW,nH:t.nH,C4:i,N:e,useMask:t.mask?1:0},{scale:1/Math.sqrt(32)},{qkv_t:t.qkv,bias_t:t.bias,mask_t:t.mask},t.out,0,t.nW*e*i,4*t.nW*t.nH*e*e*32)}im2colX(t){let i=t.K*t.K;return this.mkStep("im2col",{H:t.H,W:t.W,Cin4:t.Cin4,Kk:t.K,pad:Math.floor(t.K/2),Off4:t.Off4,Msk4:t.Msk4,rowOff:t.rowOff,rows:t.rows,IC4:t.IC4,Ioff:t.Ioff||0},{},{x_t:t.x,offset_t:t.offset,mask_t:t.mask},t.col,0,t.rows*t.W*i*t.Cin4,t.rows*t.W*i*t.Cin4*4*8)}resizeX(t){return this.mkStep("resize",{IH:t.IH,IW:t.IW,OH:t.OH,OW:t.OW,C4:t.C4,IC4:t.in.C4,Ioff:t.in.off||0,OC4:t.out.C4,Ooff:t.out.off||0,hasMul:t.mul?1:0,MC4:t.mul?.C4||1},{},{x_t:t.in.buf,mul_t:t.mul?.buf},t.out.buf,0,t.OH*t.OW*t.out.C4,8*t.OH*t.OW*t.C4*4)}gapX(t){return this.mkStep("gap",{npix:t.npix,IC4:t.IC4,Ioff:t.Ioff||0,C4:t.C4},{},{x_t:t.in},t.out,0,t.C4,t.npix*t.C4*4)}tilesX(t){let i=Math.ceil(3*t.g*t.g/4);return this.mkStep("tiles",{S:t.S,g:t.g,R:t.g*t.S,C4out:i},{},{img_t:t.img},t.out,0,t.S*t.S*i,0)}tailX(t){return this.mkStep("tail",{R:t.R,S:t.S},{},{img_t:t.img,p1_t:t.p1,M_t:t.M,ck_t:t.ck,w96_t:t.w96,bias_t:t.bias},t.out,0,t.R*t.R/4,t.R*t.R*339*2)}},Rt=j.prototype.dispatch;j.prototype.dispatch=function(s,t){s.pre&&Rt.call(this,s.pre,null),Rt.call(this,s,t);};var X=at,tt=class{constructor(t,i,e={}){this.be=t,this.device=t.device,this.w=i,this.Tpix=e.Tpix||4,this.CB=e.CB||1,this.CW=e.CW||8,this.lay=e.lay||0,this.mm4=e.mm4||0,this.lds=e.lds||0,this.tune=e.tune||null,this.noPool=e.noPool??t.kind==="webgl",this.flopBudget=e.flopBudget||1/0,this.minThreads=e.minThreads??16384,this.dt=i.dt||"f32",this.esz=t.bytesPerVec4(this.dt),this.R=1024,this.colCapBytes=e.colCapBytes||64e6,this.stats={dispatches:0,flops:0};}W(t){let i=this.w.get(t);if(!i)throw new Error("missing weight "+t);return i}alloc(t,i){t=Math.max(16,Math.ceil(t/16)*16);let e=null;if(!this.noPool)for(let o of this.pool)o.free&&o.size>=t&&o.size<=2*t&&(!e||o.size<e.size)&&(e=o);if(e)return e.free=false,e.buf.label=i,e.buf;let r=this.be.alloc(t,i,this.dt);return this.pool.push({buf:r,size:t,free:false}),this.poolBytes+=t,r}release(...t){for(let i of t){let e=i&&(i.buf||i),r=this.pool.findIndex(o=>o.buf===e);r<0||(this.noPool?(this.be.destroy(this.pool[r].buf),this.pool.splice(r,1)):this.pool[r].free=true);}}tensor(t,i,e){return {buf:this.alloc(t*i*this.esz,e),rows:t,C4:i,off:0}}zeroBias(t){return this._zeros=this._zeros||{},this._zeros[t]||=this.be.constBuf(t*16,new Float32Array(t*4),"f32")}async step(t,i,e){let r=await t,o=this.stats.dispatches;this.prof&&this.prof.labels.push({label:i||"?",section:this.section||"",flops:r.flops||0,shape:e?`${e.kind}|${e.rows}|${e.Kc4}|${e.Cout4}`:null,shapeInfo:e||null}),this.be.dispatch(r,this.prof?o:null),this.stats.dispatches++,this.stats.flops+=r.flops||0;for(let a of r.uniforms||[])this.uniforms.push(a);return r}flush(){this.be.flush(this.stats.dispatches);}enableProfile(t=1024){this.be.profile.enable(t),this.prof={max:t,labels:[]};}async profileResults(){let t=await this.be.profile.results(this.prof.labels.length),i=this.prof.labels.slice(0,t.length).map((e,r)=>({...e,ns:t[r]}));return this.be.profile.disable(),this.prof=null,i}async checkpoint(t,i){if(this.hooks.checkpoint&&(await this.be.sync(),await this.hooks.checkpoint(t,i),this.hooks.stopAfter===t))throw new et(t)}preset(t,i,e,r){let o=`${t}|${i}|${e}|${r}`,a=this.tune?.[o];if(a)return {Tpix:a.T,CB:a.CB,CW:a.CW??8,lay:a.lay||0,mm4:a.mm4||0,lds:a.lds||0};let u=this.tile(i,r);return {Tpix:u.T,CB:u.CB,CW:this.CW,lay:this.lay,mm4:this.mm4,lds:t==="gemm"?this.lds:0}}tile(t,i){let e=this.Tpix,r=this.CB,o=()=>Math.ceil(t/e)*Math.ceil(i/r);for(;o()<this.minThreads&&(e>1||r>1);)e>=r&&e>1?e>>=1:r>>=1;return {T:e,CB:r}}conv(t,i,e,r,{K:o,stride:a=1,pad:u=0,act:f=0,out:c,res:l,Kc4:d}={}){let h=this.W(r+".w"),n=this.W(r+".b"),p=h.Cout/4,g=Math.floor((i+2*u-o)/a)+1,b=Math.floor((e+2*u-o)/a)+1,m=g*b;c=c||this.tensor(m,p,r);let x=d??h.Cin/4,v=this.splitK(m,p,x*o*o),w=`conv${o}x${o} ${r} ${t.C4*4}->${p*4} @${g}x${b}${v>1?` splitK${v}`:""}`,y=2*m*x*4*p*4*o*o,$=Math.max(1,Math.ceil(y/this.flopBudget)),B=Math.ceil(m/$/b)*b;return (async()=>{for(let C=0;C<m;C+=B){let S=Math.min(B,m-C),R=w+($>1?` chunk${C/B}`:"");if(v===1){let O=this.preset("conv",m,x*o*o,p);this.hooks.trace&&this.hooks.trace.test(R)&&this.hooks.traces.push({lbl:R,S:v,pr:O,n:S,pix0:C,Cin4:x,Cout4:p,xC4:t.C4,xOff:t.off,wCin:h.Cin,wCout:h.Cout,outC4:c.C4,outOff:c.off,H:i,W:e,k:o,stride:a,pad:u,act:f}),await this.step(this.be.k.convX({H:i,W:e,K:o,stride:a,pad:u,act:f,...O,dt:this.dt,npix:S,Rbase:C,in:{buf:t.buf,C4:t.C4,off:t.off},w:{buf:h.buf,Cin4:h.Cin/4},Kc4:x,bias:n.buf,Cout4:p,out:{buf:c.buf,C4:c.C4,off:c.off,row0:c.row0||0},res:l&&{buf:l.buf,C4:l.C4,off:l.off}}),R,{kind:"conv",rows:m,Kc4:x*o*o,Cout4:p,H:i,W:e,K:o,stride:a,pad:u});continue}let E=Math.ceil(x/v),k=this.tensor(m,p,"splitK_a"),M=this.tensor(m,p,"splitK_b"),K=this.zeroBias(p);for(let O=0,H=0;H<x;O++,H+=E){let N=Math.min(E,x-H),it=H+N>=x,rt=O===0,mt=O%2?M:k,z=it?c:O%2?k:M,xt=this.preset("conv",m,N*o*o,p);this.hooks.trace&&this.hooks.trace.test(R)&&this.hooks.traces.push({lbl:R,S:v,c:O,gi0:H,kc:N,pr:xt,n:S,pix0:C,Cin4:x,Cout4:p,xC4:t.C4,xOff:t.off,wCin:h.Cin,wCout:h.Cout,dstC4:z.C4,dstOff:z.off,first:rt,last:it}),await this.step(this.be.k.convX({H:i,W:e,K:o,stride:a,pad:u,act:it?f:0,...xt,dt:this.dt,npix:S,Rbase:C,in:{buf:t.buf,C4:t.C4,off:(t.off||0)+H},w:{buf:h.buf,Cin4:h.Cin/4,gi0:H},Kc4:N,bias:rt?n.buf:K,Cout4:p,out:{buf:z.buf,C4:z.C4,off:z.off||0,row0:z.row0||0},res:rt?l&&{buf:l.buf,C4:l.C4,off:l.off}:{buf:mt.buf,C4:mt.C4,off:0}}),R+` [${O}]`,{kind:"conv",rows:m,Kc4:N*o*o,Cout4:p,H:i,W:e,K:o,stride:a,pad:u});}this.release(k,M);}})().then(()=>({...c,H:g,W:b}))}splitK(t,i,e){let r=Math.ceil(t/this.Tpix)*Math.ceil(i/this.CB);return r>=this.minThreads||e<512?1:Math.min(8,Math.max(1,Math.floor(e/512),Math.ceil(this.minThreads/r)))}gemm(t,i,e,{act:r=0,out:o,res:a,win:u,Kc4:f,gi0:c=0,bias:l,biasDt:d,Cout4:h}={}){let n=this.W(e+".w"),p=l||this.W(e+".b").buf;h=h||n.Cout/4,o=o||this.tensor(i,h,e);let g=f??n.Cin/4,b=this.preset("gemm",i,g,h),m=Math.max(1,Math.ceil(2*i*g*4*h*4/this.flopBudget)),x=Math.ceil(i/m/64)*64,v=`gemm ${e} M${i} K${g*4}->${h*4}${u?.mode?" win"+u.mode:""}`;return (async()=>{for(let y=0;y<i;y+=x){let $=Math.min(x,i-y);await this.step(this.be.k.gemmX({M:$,Rbase:y,act:r,...b,dt:this.dt,biasDt:d,in:{buf:t.buf,C4:t.C4,off:t.off},w:{buf:n.buf,Cin4:n.Cin/4,gi0:c},Kc4:f,bias:p,Cout4:h,out:{buf:o.buf,C4:o.C4,off:o.off,row0:o.row0||0},res:a&&{buf:a.buf,C4:a.C4,off:a.off},win:u}),v+(m>1?` chunk${y/x}`:""),{kind:"gemm",rows:i,Kc4:g,Cout4:h});}})().then(()=>o)}ln(t,i,e,{out:r,s2d:o,C4:a}={}){let u=this.W(e+".g"),f=this.W(e+".b");return a=a||u.C/4,r=r||this.tensor(i,a,e),this.step(this.be.k.lnX({rows:i,C4:a,dt:this.dt,in:{buf:t.buf,C4:t.C4,off:t.off},gamma:u.buf,beta:f.buf,out:{buf:r.buf,C4:r.C4,off:r.off},s2d:o}),`ln ${e} ${i}x${a*4}`).then(()=>r)}resize(t,i,e,r,o,a,{out:u,mul:f}={}){return u=u||this.tensor(r*o,a,"resize"),this.step(this.be.k.resizeX({IH:i,IW:e,OH:r,OW:o,C4:a,dt:this.dt,in:{buf:t.buf,C4:t.C4,off:t.off},out:{buf:u.buf,C4:u.C4,off:u.off},mul:f&&{buf:f.buf,C4:f.C4}}),`resize ${i}->${r} C${a*4}`).then(()=>u)}async swin(t,i,e){let r=`r${i}`;this.section=`backbone@${i}`;let o=i/4,a=i/4,u=await this.conv(t,i,i,"bb.patch_embed.proj",{K:4,stride:4}),f=await this.ln(u,o*a,"bb.patch_embed.norm");this.release(u),await this.checkpoint(`${r}.patch_embed`,{...f,C:96,H:o,W:a});let c=[2,2,6,2],l=[3,6,12,24];for(let d=0;d<4;d++){this.section=`backbone@${i} s${d}`;let h=96*2**d,n=h/4,p=o*a,g=Math.ceil(o/7)*7,b=Math.ceil(a/7)*7,m=g/7*(b/7),x={T:this.tensor(p,n,"T"),QKV:this.tensor(m*49,3*n,"QKV"),At:this.tensor(m*49,n,"A"),X2:this.tensor(p,n,"X2"),F:this.tensor(p,4*n,"F"),Xn:this.tensor(p,n,"Xn"),Xa:this.tensor(p,n,"Xa")};for(let v=0;v<c[d];v++){let w=`bb.layers.${d}.blocks.${v}`,y=v%2?3:0,$={H:o,W:a,Hp:g,Wp:b,shift:y};await this.ln(f,p,w+".norm1",{out:x.T}),await this.gemm(x.T,m*49,w+".attn.qkv",{out:x.QKV,win:{...$,mode:1}}),await this.step(this.be.k.attnX({nW:m,nH:l[d],C:h,dt:this.dt,qkv:x.QKV.buf,bias:this.W(w+".attn.relpos").buf,mask:y?this.W(`mask.${r}.stage${d}`).buf:null,out:x.At.buf}),`attn s${d} nW${m} C${h}${y?" shifted":""}`),await this.gemm(x.At,p,w+".attn.proj",{out:x.X2,res:f,win:{...$,mode:2}}),await this.ln(x.X2,p,w+".norm2",{out:x.T}),await this.gemm(x.T,p,w+".mlp.fc1",{out:x.F,act:X.gelu});let B=f===x.Xn?x.Xa:x.Xn;await this.gemm(x.F,p,w+".mlp.fc2",{out:B,res:x.X2}),v===0?this.release(f):f!==x.Xn&&f!==x.Xa&&this.release(f),f=B,await this.checkpoint(`${r}.s${d}.b${v}`,{...f,C:h,H:o,W:a});}if(await this.ln(f,p,`bb.norm${d}`,{out:e[d]}),await this.checkpoint(`${r}.out${d+1}`,{...e[d],C:h,H:o,W:a}),d<3){let v=await this.ln(f,p/4,`bb.layers.${d}.downsample.norm`,{C4:4*n,s2d:{W:a,W2:a/2,Cq4:n}});f=await this.gemm(v,p/4,`bb.layers.${d}.downsample.reduction`),this.release(v,x.T,x.QKV,x.At,x.X2,x.F,x.Xn,x.Xa),o/=2,a/=2,await this.checkpoint(`${r}.s${d}.merge`,{...f,C:2*h,H:o,W:a});}else this.release(f,x.T,x.QKV,x.At,x.X2,x.F,x.Xn,x.Xa);}}async decBlk(t,i,e,r){this.section=`${t} @${e}`;let o=await this.conv(i,e,e,t+".conv_in",{K:3,pad:1,act:X.relu});await this.checkpoint(t+".conv_in",{...o,C:64,H:e,W:e});let a=this.tensor(1,16,"gap");await this.step(this.be.k.gapX({npix:e*e,IC4:o.C4,Ioff:0,C4:16,dt:this.dt,in:o.buf,out:a.buf}),`gap ${t} @${e}`);let u=await this.gemm(a,1,t+".gap",{act:X.relu}),f=await this.gemm(u,1,t+".conv1",{gi0:256,Kc4:64,Cout4:16}),c=this.tensor(e*e,16,"aspp_accA"),l=this.tensor(e*e,16,"aspp_accB"),d=this.zeroBias(16),h=this.tensor(e*e,64,"aspp_branch"),n=[["aspp1",1],["aspp_deforms.0",1],["aspp_deforms.1",3],["aspp_deforms.2",7]];for(let g=0;g<4;g++){let[b,m]=n[g],x=`${t}.${b}`,v=await this.conv(o,e,e,x+".offset",{K:m,pad:(m-1)/2}),w=await this.conv(o,e,e,x+".modulator",{K:m,pad:(m-1)/2,act:X.sigmoid2}),y=m*m,$=this.W(x+".regular.w"),B=this.W(x+".regular.b"),D=Math.max(1,Math.min(e,Math.floor(this.colCapBytes/(e*y*64*4)),Math.floor(this.flopBudget/(2*e*y*64*256))||1)),C=this.tensor(D*e,y*16,"col");for(let k=0;k<e;k+=D){let M=Math.min(D,e-k);await this.step(this.be.k.im2colX({H:e,W:e,Cin4:16,K:m,dt:this.dt,Off4:v.C4,Msk4:w.C4,rowOff:k,rows:M,x:o.buf,IC4:o.C4,Ioff:0,offset:v.buf,mask:w.buf,col:C.buf}),`im2col k${m} ${x} rows${M}@${e}`);let K=this.preset("gemm",M*e,y*16,64);await this.step(this.be.k.gemmX({M:M*e,act:X.relu,...K,dt:this.dt,in:{buf:C.buf,C4:y*16,off:0},w:{buf:$.buf,Cin4:$.Cin/4},bias:B.buf,Cout4:64,out:{buf:h.buf,C4:64,off:0,row0:k*e}}),`gemm deform k${m} ${x} M${M*e} K${y*64}->256`,{kind:"gemm",rows:M*e,Kc4:y*16,Cout4:64});}await this.checkpoint(x,{...h,C:256,H:e,W:e}),this.release(v,w,C);let S=g===3,R=g%2?l:c,E=g%2?c:l;await this.gemm(h,e*e,t+".conv1",{gi0:g*64,Kc4:64,Cout4:16,bias:g===0?f.buf:d,biasDt:g===0?this.dt:"f32",res:g===0?null:R,out:E,act:S?X.relu:0});}let p=c;return await this.checkpoint(t+".aspp",{...p,C:64,H:e,W:e}),this.release(o,h,a,u,f,l),await this.conv(p,e,e,t+".conv_out",{K:3,pad:1,out:r}),this.release(p),await this.checkpoint(t,{...r,C:this.W(t+".conv_out.w").Cout,H:e,W:e}),r}async ipt(t,i,e,r,o){this.section=`${t} @${e}`;let a=Math.ceil(3*r*r/4),u=this.tensor(e*e,a,"tiles");await this.step(this.be.k.tilesX({S:e,g:r,dt:this.dt,img:i.buf,out:u.buf}),`tiles g${r} @${e}`);let f=await this.conv(u,e,e,t+".conv1",{K:3,pad:1});await this.conv(f,e,e,t+".conv_out",{K:3,pad:1,out:o}),this.release(u,f),await this.checkpoint(t,{...o,C:this.W(t+".conv_out.w").Cout,H:e,W:e});}async gdt(t,i,e,r){let o=await this.conv(i,e,e,`dec.gdt_convs_${t}`,{K:3,pad:1,act:X.relu}),a=await this.conv(o,e,e,`dec.gdt_attn_${t}`,{K:1,act:X.sigmoid});return this.release(o),await this.checkpoint(`dec.gdt_attn_${t}`,{...a,C:1,H:e,W:e,transform:"sigmoid"}),a}async run(t,i={}){this.hooks=i,this.pool=this.pool||[],this.poolBytes=this.poolBytes||0;for(let o of this.pool)o.free=true;this.uniforms=[],this.enc=null,this.stats={dispatches:0,flops:0};let e=performance.now(),r={buf:t,rows:this.R*this.R,C4:1,off:0};try{let o=this.tensor(65536,48,"x1"),a=this.tensor(16384,96,"x2"),u=this.tensor(4096,192,"x3"),f=this.tensor(1024,720,"x4"),c=[{...o,C4:48},{...a,C4:96},{...u,C4:192},{...f,C4:720,off:336}];await this.swin(r,1024,c),this.section="encoder glue";let l=await this.resize(r,1024,1024,512,512,1),d=[this.tensor(16384,24,"h1"),this.tensor(4096,48,"h2"),this.tensor(1024,96,"h3"),this.tensor(256,192,"h4")];await this.swin(l,512,d),this.release(l),this.section="encoder glue";let h=[[256,24],[128,48],[64,96],[32,192]];for(let E=0;E<4;E++){let[k,M]=h[E],K=c[E];await this.resize(d[E],k/2,k/2,k,k,M,{out:{buf:K.buf,C4:K.C4,off:K.off+M}}),this.release(d[E]);}await this.checkpoint("enc.x1",{...o,C:192,H:256,W:256}),await this.checkpoint("enc.x2",{...a,C:384,H:128,W:128}),await this.checkpoint("enc.x3",{...u,C:768,H:64,W:64}),await this.resize(o,256,256,32,32,48,{out:{buf:f.buf,C4:720,off:0}}),await this.resize(a,128,128,32,32,96,{out:{buf:f.buf,C4:720,off:48}}),await this.resize(u,64,64,32,32,192,{out:{buf:f.buf,C4:720,off:144}}),await this.checkpoint("enc.x4",{...f,C:2880,H:32,W:32});let n=this.tensor(1024,432,"X4c");await this.decBlk("squeeze",f,32,{buf:n.buf,rows:1024,C4:432,off:0}),await this.ipt("dec.ipt_blk5",r,32,32,{buf:n.buf,rows:1024,C4:432,off:384}),this.release(f);let p=await this.decBlk("dec.decoder_block4",n,32,this.tensor(1024,192,"P4"));this.section="decoder glue";let g=await this.gdt("4",p,32,192),b=await this.resize(p,32,32,64,64,192,{mul:g});this.release(n,p,g);let m=this.tensor(4096,240,"X3c");await this.gemm(u,4096,"dec.lateral_block4",{out:{buf:m.buf,rows:4096,C4:240,off:0},res:b}),this.release(u,b),await this.ipt("dec.ipt_blk4",r,64,16,{buf:m.buf,rows:4096,C4:240,off:192});let x=await this.decBlk("dec.decoder_block3",m,64,this.tensor(4096,96,"P3"));this.section="decoder glue";let v=await this.gdt("3",x,64,96),w=await this.resize(x,64,64,128,128,96,{mul:v});this.release(m,x,v);let y=this.tensor(16384,120,"X2c");await this.gemm(a,16384,"dec.lateral_block3",{out:{buf:y.buf,rows:16384,C4:120,off:0},res:w}),this.release(a,w),await this.ipt("dec.ipt_blk3",r,128,8,{buf:y.buf,rows:16384,C4:120,off:96});let $=await this.decBlk("dec.decoder_block2",y,128,this.tensor(16384,48,"P2"));this.section="decoder glue";let B=await this.gdt("2",$,128,48),D=await this.resize($,128,128,256,256,48,{mul:B});this.release(y,$,B);let C=this.tensor(256*256,60,"X1c");await this.gemm(o,256*256,"dec.lateral_block2",{out:{buf:C.buf,rows:65536,C4:60,off:0},res:D}),this.release(o,D),await this.ipt("dec.ipt_blk2",r,256,4,{buf:C.buf,rows:65536,C4:60,off:48});let S=await this.decBlk("dec.decoder_block1",C,256,this.tensor(65536,24,"P1"));this.release(C),this.section="tail";let R=this.be.alloc(this.R*this.R*4,"logits","f32");return this.pool.push({buf:R,size:this.R*this.R*4,free:!1}),await this.step(this.be.k.tailX({R:this.R,S:256,dt:this.dt,img:r.buf,p1:S.buf,M:this.W("tail.M").buf,ck:this.W("tail.ck").buf,w96:this.W("tail.w96").buf,bias:this.W("tail.bias").buf,out:R}),"tail @1024"),await this.be.sync(),await this.checkpoint("logits",{buf:R,scalar:!0,rows:this.R*this.R,C4:0,C:1,H:this.R,W:this.R}),{logits:R,ms:performance.now()-e,stats:this.stats,poolBytes:this.poolBytes}}catch(o){if(o instanceof et)return this.flush(),{stopped:o.name,ms:performance.now()-e,stats:this.stats};throw o}}destroy(){for(let t of this.pool)this.be.destroy(t.buf);for(let t of this.uniforms)t.destroy?.();this.pool=[],this.poolBytes=0,this.uniforms=[];}},et=class extends Error{constructor(t){super("stop after "+t),this.name=t;}};async function Tt(s,t,i){let e,r;if(typeof t=="string"){e=await(await fetch(t+"/manifest.json")).json();let a=await fetch(t+"/model.bin");+a.headers.get("content-length")||e.bytes;let f=a.body.getReader(),c=[],l=0;for(;;){let{done:h,value:n}=await f.read();if(h)break;c.push(n),l+=n.length;}r=new Uint8Array(l);let d=0;for(let h of c)r.set(h,d),d+=h.length;}else {e=t.manifest;let a=t.bin instanceof Blob?await t.bin.arrayBuffer():t.bin;r=a instanceof Uint8Array?a:new Uint8Array(a);}let o=new Map;for(let a of e.tensors){let u=a.length*(a.dtype==="f16"?2:4),f=a.dtype==="f16"?new Uint16Array(r.buffer,r.byteOffset+a.offset,a.length):new Float32Array(r.buffer,r.byteOffset+a.offset,a.length),c=s.constBuf(u,f,a.dtype,a.name);o.set(a.name,{buf:c,...a});}return o.manifest=e,o.dt=e.tensors.find(a=>a.kind==="conv_w")?.dtype||"f32",ae(s,o),o}function ae(s,t){for(let i of [1024,512]){let e=i/4;for(let r=0;r<4;r++,e/=2){let o=`mask.r${i}.stage${r}`;if(!t.has(o)){let a=ne(e,e,7,3);t.set(o,{buf:s.constBuf(a.byteLength,a,"f32",o),name:o,kind:"attn_mask",nW:a.length/49/49});}}}}function ne(s,t,i,e){let r=Math.ceil(s/i)*i,o=Math.ceil(t/i)*i,a=o/i,u=r/i*a,f=(l,d)=>l<d-i?0:l<d-e?1:2,c=new Float32Array(u*49*49);for(let l=0;l<u;l++){let d=Math.floor(l/a)*i,h=l%a*i,n=new Int8Array(49);for(let p=0;p<49;p++)n[p]=f(d+Math.floor(p/7),r)*3+f(h+p%7,o);for(let p=0;p<49;p++)for(let g=0;g<49;g++)c[(l*49+p)*49+g]=n[p]!==n[g]?-100:0;}return c}async function fe(s){let t=async()=>await j.create(),i=async()=>await Z.create();if(s==="webgl")return t();if(s==="webgpu")return i();try{if(navigator.gpu)return await i()}catch{}return t()}var Bt=class s{constructor(t,i,e){this.be=t;this.model=i;this.dtype=e;}be;model;dtype;info=b.birefnet_lite;get backend(){return this.be.kind}static async create(t,i){let e=await fe(i.backend),r=await Tt(e,{manifest:t.manifest,bin:t.bin});if(r.dt==="f16"&&!e.hasF16)throw new Error("f16 weights but this device has no f16 storage; load the f32 weights");let o={T:2,CB:2,CW:8,lay:0,mm4:0,lds:0,gflops:0};if(e.kind==="webgpu")try{o=await ut(e.device,null);}catch{}let a=o.gflops?Math.max(5e8,o.gflops*1e9*.25):1/0,u=new tt(e,r,{Tpix:o.T,CB:o.CB,CW:o.CW,lay:o.lay,mm4:o.mm4,lds:o.lds,flopBudget:a});return new s(e,u,r.dt)}async forward(t){let i=await this.be.io.prepare(t),e=this.be.io.input(i,this.dtype),r=await this.model.run(e,{});return this.be.flush(),{s:i,img:e,logits:r.logits}}async render(t,i){let{s:e,img:r,logits:o}=await this.forward(t),a=this.be.io.composite(e,o,i);return this.be.destroy(r),e.release(),a}async alpha(t){let{s:e,img:r,logits:o}=await this.forward(t),a=await this.be.readback(o,1024*1024*4,"f32",true);this.be.destroy(r),e.release();let u=new Float32Array(1024*1024);for(let f=0;f<1024*1024;f++)u[f]=1/(1+Math.exp(-a[f]));return {data:u,w:1024,h:1024}}reset(){}destroy(){this.model.destroy();}};export{Bt as BiRefNetInference,fe as createBackend};