#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

const root=resolve(fileURLToPath(new URL("..",import.meta.url)));
const require=createRequire(import.meta.url);
const geometry=require(resolve(root,"geometry/dist/index.js"));
const cases=JSON.parse(readFileSync(resolve(root,"fixtures/planar/cases.json"),"utf8"));
function contour(c) {
  let points=c.points?.map(([x,y])=>({x,y}));
  if(c.ellipse) {
    const [cx,cy,rx,ry,n]=c.ellipse;
    points=Array.from({length:n},(_,i)=>({x:cx+rx*Math.cos(2*Math.PI*i/n),y:cy+ry*Math.sin(2*Math.PI*i/n)}));
  }
  return {points,closed:c.closed};
}
function area(p) {return Math.abs(geometry.signedRingArea(p));}
function summary(p,closed,holes=[]) {
  let length=0;
  for(let i=1;i<p.length;i++) length+=Math.hypot(p[i].x-p[i-1].x,p[i].y-p[i-1].y);
  if(closed && p.length>1) length+=Math.hypot(p[0].x-p.at(-1).x,p[0].y-p.at(-1).y);
  return {closed,holes:holes.length,area:closed?area(p)-holes.reduce((s,h)=>s+area(h),0):0,length,
    bounds:[Math.min(...p.map(v=>v.x)),Math.min(...p.map(v=>v.y)),Math.max(...p.map(v=>v.x)),Math.max(...p.map(v=>v.y))],
    rings:[p,...holes].map(r=>r.map(v=>[v.x,v.y]))};
}
const expected={};
for(const c of cases) {
  const contours=c.contours.map(contour), options={join:c.join,miterLimit:c.miterLimit,curveTolerance:0.01};
  expected[c.id]=c.operation==="offset"
    ?geometry.offsetPlanarContours(contours,c.distance,c.side,options).map(r=>summary(r.points,r.closed))
    :geometry.sweepPlanarContours(contours,c.width,c.side,options).map(r=>summary(r.outer,true,r.holes));
}
const dart=process.env.DART??"dart";
const child=spawnSync(dart,[`--packages=${resolve(root,"flutter/.dart_tool/package_config.json")}`,resolve(root,"flutter/tool/planar_conformance.dart")],
  {input:JSON.stringify(cases),encoding:"utf8",env:{...process.env,DART_SUPPRESS_ANALYTICS:"true",CI:"true"}});
if(child.status!==0) {console.error(child.error??child.stderr);process.exit(1);}
const actual=JSON.parse(child.stdout);
const tolerance=1e-5;
function distanceToRing([x,y],ring,closed) {
  let best=Infinity;
  for(let i=0;i<ring.length-(closed?0:1);i++) {
    const [ax,ay]=ring[i], [bx,by]=ring[(i+1)%ring.length];
    const dx=bx-ax, dy=by-ay, length=dx*dx+dy*dy;
    const t=length?Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/length)):0;
    best=Math.min(best,Math.hypot(x-ax-t*dx,y-ay-t*dy));
  }
  return best;
}
function sameRing(a,b,closed) {
  if(!closed && (Math.hypot(a[0][0]-b[0][0],a[0][1]-b[0][1])>tolerance ||
    Math.hypot(a.at(-1)[0]-b.at(-1)[0],a.at(-1)[1]-b.at(-1)[1])>tolerance)) return false;
  return a.every(p=>distanceToRing(p,b,closed)<=tolerance) &&
    b.every(p=>distanceToRing(p,a,closed)<=tolerance);
}
function equal(a,b) {
  if(typeof a==="number" && typeof b==="number") return Math.abs(a-b)<=tolerance;
  if(Array.isArray(a) && Array.isArray(b)) return a.length===b.length && a.every((v,i)=>equal(v,b[i]));
  if(a && b && typeof a==="object" && typeof b==="object") {
    if(Array.isArray(a.rings)) {
      if(!Array.isArray(b.rings) || a.rings.length!==b.rings.length) return false;
      const unmatched=[...b.rings];
      for(const [i,ring] of a.rings.entries()) {
        const index=unmatched.findIndex(other=>sameRing(ring,other,i>0 || a.closed));
        if(index<0) return false;
        unmatched.splice(index,1);
      }
    }
    return Object.keys(a).filter(k=>k!=="rings").every(k=>equal(a[k],b[k]));
  }
  return a===b;
}
let failed=0;
for(const c of cases) {
  if(equal(expected[c.id],actual[c.id])) console.log(`[PASS] ${c.id}`);
  else {failed++;console.error(`[FAIL] ${c.id}\nTS ${JSON.stringify(expected[c.id]).slice(0,800)}\nDart ${JSON.stringify(actual[c.id]).slice(0,800)}`);}
}
if(failed) process.exitCode=1;
