/// <reference types="bun" />
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const bundle = readFileSync(new URL("../../public/runner/assets/index-B00JTsax.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../../public/runner/index.html", import.meta.url), "utf8");

test("the 3D world does not depend on a remote HDR environment", () => {
  expect(bundle).not.toContain('K.jsx(oz,{preset:"city"})');
  expect(html).not.toContain("https://cdn.tailwindcss.com");
  expect(html).toContain('./assets/tailwindcss.js');
});

test("coins use their actual lane, height and track coordinates", () => {
  expect(bundle).toContain("position:[n.x,n.y,n.z]");
  expect(bundle).not.toContain("position:n.position");
  expect(bundle).toContain("t.current.set(n.id,l)");
});

test("coin rewards retain the existing exactly-once collected-ID guard", () => {
  expect(bundle).toContain("f.current.has(De)||(f.current.add(De),n(),Jo.playCoin()");
});

test("the ramp rises toward decreasing Z like its collision surface", () => {
  expect(bundle).toContain("rotation:[.44,0,0]");
  expect(bundle).toContain("Ee=H+P.d/2-R.z");
  expect(bundle).not.toContain("rotation:[-.44,0,0]");
});

test("death takes priority over running, jumping and sliding limb poses", () => {
  expect(bundle).toContain("isGameOver:l");
  expect(bundle).toContain("if(v){n.current.rotation.x=is.lerp");
  expect(bundle).toContain("return}const _=s.current,S=e.current");
});

test("restart resets local movement and fallen character transforms", () => {
  expect(bundle).toContain("p.current=0,g.current=0,y.current=!0,_.current=!1,S.current=!1,b.current=0,T.current=0");
  expect(bundle).toContain("e.current.rotation.x=0,e.current.rotation.y=0,e.current.rotation.z=0,e.current.position.y=0");
});

test("death preserves the crashed world instead of regenerating its segments", () => {
  expect(bundle).toContain("Ie.useEffect(()=>{if(!s)return;_.current=0;const b=[]");
});

test("audio and delayed restart work are cleaned up", () => {
  expect(bundle).toContain("return()=>Jo.stopBGM()");
  expect(bundle).toContain("d.current&&clearTimeout(d.current)");
});
