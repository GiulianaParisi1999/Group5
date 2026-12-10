/* Rotterdam CO2: reported facility emissions (Emissieregistratie) with a modelled volumetric plume.
   The interface and the volumetric renderer are adapted from istanbul-methane by asturksever
   (https://github.com/asturksever/istanbul-methane, MIT licence; see NOTICE.md).
   What changed: the plume footprint is not a measured satellite raster but a Gaussian plume computed
   here from the facility's reported yearly CO2, the wind set in the panel and an assumed stack with
   Briggs plume rise. Rotterdam is flat, so the ground is the ellipsoid and there is no terrain step. */
'use strict';
const Q = new URLSearchParams(location.search);
const STEPS = +(Q.get('steps') || 56);
const VOLSCALE = +(Q.get('volscale') || 0.5);
const DEBUG = +(Q.get('debug') || 0);
const $ = id => document.getElementById(id);
let loadP = 0;
(function webglCheck() {
  let ok = false; try { ok = !!document.createElement('canvas').getContext('webgl2'); } catch (e) {}
  if (!ok) { const el = $('bootError'); el.style.display = 'flex'; el.querySelector('p').textContent = 'This 3D view needs WebGL 2, which this browser or device has turned off. Try a recent Chrome, Edge, Firefox or Safari with hardware acceleration enabled.'; throw new Error('WebGL 2 unavailable'); }
})();

/* ---------------- data ---------------- */
const D = window.CO2DATA;
const YEARS = D.years.slice();                       // reporting years, as strings
const SECT = Object.fromEntries(D.sectors.map(s => [s.id, s]));
const FAC = D.facilities;
const byId = new Map(FAC.map(f => [f.id, f]));
/* two gases from the same register: CO2, and NOx reported as NO2 mass ("Stikstofoxiden (als NO2)") */
const GASES = {
  co2: { key: 'co2_t', sym: 'CO₂', title: 'CO₂', name: 'carbon dioxide',
    lede: 'Yearly CO₂ that industry in the Rotterdam port and city reports to the Dutch emissions register.' },
  no2: { key: 'nox_t', sym: 'NOₓ', title: 'NO₂', name: 'nitrogen oxides as NO₂',
    lede: 'Yearly nitrogen oxides (NOₓ, reported as NO₂ mass) that industry in the Rotterdam port and city reports to the Dutch emissions register. Most leaves the stack as NO and turns into NO₂ in the air.' },
};
const gasMax = g => Math.max(1, ...FAC.flatMap(f => Object.values(f[GASES[g].key] || {})));
const QMAXES = { co2: gasMax('co2'), no2: gasMax('no2') };
let GAS = GASES[Q.get('gas') === 'no2' ? 'no2' : 'co2'], QMAX = QMAXES[Q.get('gas') === 'no2' ? 'no2' : 'co2'];
const series = f => f[GAS.key] || {};
const val = (f, y) => (series(f)[y] == null ? null : series(f)[y]);
const yearList = y => FAC.filter(f => val(f, y) > 0).sort((a, b) => val(b, y) - val(a, y));
const shortName = n => n.replace(/\s+(B\.?V\.?|N\.?V\.?|VOF|CV|C\.V\.)\s*$/i, '').replace(/\s+Nederland\b/, '').trim();
const fmtT = t => t >= 1e6 ? (t / 1e6).toFixed(2) + ' Mt' : t >= 1e4 ? Math.round(t / 1e3) + ' kt' : t >= 1e3 ? (t / 1e3).toFixed(1) + ' kt' : t >= 10 ? Math.round(t) + ' t' : t >= 1 ? t.toFixed(1) + ' t' : Math.round(t * 1000) + ' kg';
const unitOf = q => q >= 1e6 ? { div: 1e6, u: 'Mt', dp: 2 } : q >= 1e4 ? { div: 1e3, u: 'kt', dp: 0 } : q >= 1e3 ? { div: 1e3, u: 'kt', dp: 1 } : { div: 1, u: 't', dp: q >= 10 ? 0 : 1 };
const compass = d => ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'][Math.round(((d % 360) + 360) % 360 / 22.5) % 16];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const R = 6378137, rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
const my = lat => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
const imy = m => deg(2 * Math.atan(Math.exp(m)) - Math.PI / 2);

const ST = {
  year: YEARS.includes(Q.get('y')) ? Q.get('y') : D.latest_year,
  wd: Q.get('wd') != null ? (((+Q.get('wd')) % 360) + 360) % 360 : 225,   // wind FROM, degrees (Rotterdam's prevailing south-west)
  ws: Q.get('ws') != null ? clamp(+Q.get('ws'), 1, 14) : 5,
  fac: null,
};
ST.fac = byId.get(Q.get('f')) || yearList(ST.year)[0];

/* ---------------- Cesium ---------------- */
const C = Cesium;
C.CreditDisplay.cesiumCredit = undefined;
C.RequestScheduler.maximumRequestsPerServer = 18; C.RequestScheduler.maximumRequests = 64;
const viewer = new C.Viewer('cesiumContainer', {
  baseLayer: false, terrainProvider: new C.EllipsoidTerrainProvider(),
  animation: false, timeline: false, baseLayerPicker: false, geocoder: false, homeButton: false, sceneModePicker: false,
  navigationHelpButton: false, infoBox: false, selectionIndicator: false, fullscreenButton: false, vrButton: false,
  creditContainer: 'credits',
  contextOptions: { webgl: { antialias: false, powerPreference: 'high-performance', alpha: false } },
  msaaSamples: 1,
});
const scene = viewer.scene, camera = scene.camera, globe = scene.globe;
scene.skyAtmosphere.show = true; scene.skyAtmosphere.brightnessShift = -0.05; scene.skyAtmosphere.saturationShift = -0.1;
scene.fog.enabled = true; scene.fog.density = 0.00035; scene.fog.minimumBrightness = 0.08;
scene.highDynamicRange = false;
scene.postProcessStages.fxaa.enabled = true;
scene.screenSpaceCameraController.minimumZoomDistance = 250;
globe.baseColor = C.Color.fromCssColorString('#0b0e11');
globe.showGroundAtmosphere = true; globe.depthTestAgainstTerrain = true;
viewer.clock.shouldAnimate = false;
camera.setView({ destination: C.Cartesian3.fromDegrees(4.22, 51.70, 26000), orientation: { heading: rad(10), pitch: rad(-48), roll: 0 } });

/* local east-north-up frame around a facility (x east, y north, z up, metres) */
function makeFrame(lon0, lat0, half) {
  const cl = Math.cos(rad(lat0));
  const dLon = deg(half / (R * cl)), dLat = deg(half / R);
  const b = [lon0 - dLon, lat0 - dLat, lon0 + dLon, lat0 + dLat];
  const origin = C.Cartesian3.fromDegrees(lon0, lat0, 0);
  const enu = C.Transforms.eastNorthUpToFixedFrame(origin);
  const inv = C.Matrix4.inverseTransformation(enu, new C.Matrix4());
  return { lon0, lat0, cl, half, b, origin, enu, inv,
    geo: new C.Cartesian4(rad(lon0), rad(lat0), 1 / (R * cl), 1 / R),
    merc: new C.Cartesian4(rad(b[0]), rad(b[2]), my(b[1]), my(b[3])) };
}

/* ---------------- modelled plume footprint ----------------
   Vertically integrated Gaussian plume from a point source: column ∝ exp(-c²/2σy²)/σy along the wind,
   σy from Briggs' rural curves blended across stability classes A to D by wind speed. A tail length
   that grows with the reported total keeps the drawn plume proportionate; the absolute column is not
   claimed (no hourly emission profile is known), so the shape is normalised and the size scales. */
const NCOL = 512;
const PC = document.createElement('canvas'); PC.width = PC.height = NCOL;
const stabOf = ws => clamp((ws - 1.5) / 1.5, 0, 3);
function blend(stab, a, b, c, d) { return stab < 1 ? a + (b - a) * stab : stab < 2 ? b + (c - b) * (stab - 1) : c + (d - c) * (stab - 2); }
function sigmaY(x, stab) { const k = blend(stab, 0.22, 0.16, 0.11, 0.08); return k * x / Math.sqrt(1 + 0.0001 * x); }
const X0 = 80;                                       // virtual source offset for a stack, m
function sigmaZjs(d, stab) {
  const x = d + X0, sA = 0.20 * x, sB = 0.12 * x, sC = 0.08 * x / Math.sqrt(1 + 0.0002 * x), sD = 0.06 * x / Math.sqrt(1 + 0.0015 * x);
  return Math.min(blend(stab, sA, sB, sC, sD), 900);
}
function riseOf(F, u) {                              // Briggs: gradual rise coefficient and final rise, m
  if (!(F > 0)) return { k: 0, max: 0 };
  return { k: 1.6 * Math.cbrt(F) / u, max: (F < 55 ? 21.425 * Math.pow(F, 0.75) : 38.71 * Math.pow(F, 0.6)) / u };
}
function drawColumn(F, q, wd, ws) {
  const stab = stabOf(ws), bear = rad(wd + 180), wx = Math.sin(bear), wy = Math.cos(bear);
  const Lt = S.tail;
  const g = PC.getContext('2d'); const img = g.createImageData(NCOL, NCOL); const px = img.data;
  const [w, so, e, n] = F.b, mN = my(n), mS = my(so);
  const ref = sigmaY(600 + X0, stab);
  let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9;
  for (let j = 0; j < NCOL; j++) {
    const lat = imy(mN - (mN - mS) * (j + 0.5) / NCOL), y = rad(lat - F.lat0) * R;
    for (let i = 0; i < NCOL; i++) {
      const lon = w + (e - w) * (i + 0.5) / NCOL, x = rad(lon - F.lon0) * R * F.cl;
      const d = x * wx + y * wy, c = -x * wy + y * wx;
      let v = 0;
      if (d > -400) {
        const sy = sigmaY(Math.max(d, 0) + X0, stab);
        v = Math.exp(-0.5 * (c / sy) * (c / sy)) * (ref / sy) * Math.exp(-Math.max(d, 0) / Lt);
        if (d < 0) v *= Math.exp(-0.5 * (d / 70) * (d / 70));
      }
      v = Math.min(1, v);
      const o = (j * NCOL + i) * 4; px[o + 3] = 255;
      if (v < 0.025) continue;
      const t = Math.round(255 * (0.06 + 0.94 * Math.pow(v, 0.85)));
      px[o] = px[o + 1] = px[o + 2] = t;
      if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y;
    }
  }
  g.putImageData(img, 0, 0);
  return { bx0, bx1, by0, by1, wx, wy, stab };
}

/* ---------------- volumetric post-process stage (adapted from istanbul-methane) ---------------- */
const VOL_FS = `
uniform sampler2D u_depth;
uniform sampler2D u_column;
uniform mat4 u_eyeToLocal;
uniform vec3 u_camLocal;
uniform vec3 u_sunLocal;
uniform vec3 u_box0;
uniform vec3 u_box1;
uniform vec2 u_src;
uniform vec2 u_wind;
uniform vec4 u_geo;
uniform vec4 u_merc;
uniform float u_time;
uniform float u_speed;
uniform float u_gain;
uniform float u_front;
uniform float u_fade;
uniform float u_look;
uniform float u_debug;
uniform float u_skip;
uniform float u_steps;
uniform float u_vex;
uniform float u_stab;
uniform float u_stack;
uniform float u_riseK;
uniform float u_riseMax;
in vec2 v_textureCoordinates;

float h31(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vnoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 turbo(float t){t=clamp(t,0.0,1.0);
  vec3 c=vec3(0.13572138+t*(4.6153926+t*(-42.66032258+t*(132.13108234+t*(-152.94239396+t*59.28637943)))),
              0.09140261+t*(2.19418839+t*(4.84296658+t*(-14.18503333+t*(4.27729857+t*2.82956604)))),
              0.1066733+t*(12.64194608+t*(-60.58204836+t*(110.36276771+t*(-89.90310912+t*27.34824973)))));return clamp(c,0.0,1.0);}
vec2 siteUV(vec2 xy){
  float lon=u_geo.x+xy.x*u_geo.z, lat=u_geo.y+xy.y*u_geo.w;
  float u=(lon-u_merc.x)/(u_merc.y-u_merc.x);
  float m=log(tan(0.7853981634+lat*0.5));
  float v=(m-u_merc.z)/(u_merc.w-u_merc.z);
  return vec2(u,v);
}
float column(vec2 xy){
  vec2 uv=siteUV(xy);
  if(uv.x<0.0||uv.x>1.0||uv.y<0.0||uv.y>1.0)return 0.0;
  return texture(u_column,uv).r;
}
/* ---- Gaussian plume physics -------------------------------------------------
   Elevated point source: stack height u_stack plus Briggs plume rise (gradual 1.6 F^1/3 x^2/3 / u,
   capped at the final rise), with ground reflection. sigma_z(x) from Briggs rural curves, blended
   across stability classes A..D (u_stab 0..3, from wind speed), capped at ~900 m mixing height and
   exaggerated by u_vex. The vertical profile is normalised, so it redistributes the footprint. */
float sigmaZ(float d){
  float x=d+80.0;
  float sA=0.20*x, sB=0.12*x, sC=0.08*x/sqrt(1.0+0.0002*x), sD=0.06*x/sqrt(1.0+0.0015*x);
  float s=u_stab<1.0?mix(sA,sB,u_stab):u_stab<2.0?mix(sB,sC,u_stab-1.0):mix(sC,sD,u_stab-2.0);
  return min(s,900.0)*u_vex;
}
float downwind(vec2 xy){ return max(dot(xy-u_src,u_wind),0.0); }
float plumeH(float d){ return (u_stack+min(u_riseK*pow(d+1.0,0.6666667),u_riseMax))*u_vex; }
/* ground-reflected Gaussian about height H (integral over h>=0 is 1) */
float vprof(float h, float H, float sz){ float a=(h-H)/sz, b=(h+H)/sz; return 0.3989423/sz*(exp(-0.5*a*a)+exp(-0.5*b*b))*step(-20.0,h); }
float envelope(vec3 p, out float sz, out float hn){
  float d=downwind(p.xy); sz=sigmaZ(d);
  float H=plumeH(d); float h=p.z;
  hn=clamp(abs(h-H)/(2.5*sz),0.0,1.0);
  float growth=1.0-smoothstep(u_front-320.0,u_front+320.0,d);
  return vprof(max(h,0.0),H,sz)*growth*u_fade*exp(-d/12000.0);
}
float fbm4(vec3 p){float a=0.5,s=0.0;for(int i=0;i<4;i++){s+=a*vnoise(p);p=p*2.07+vec3(1.7,9.2,3.1);a*=0.5;}return s*1.0667;}
float billow(vec3 p){float a=0.5,s=0.0;for(int i=0;i<2;i++){s+=a*abs(2.0*vnoise(p)-1.0);p=p*2.11+vec3(3.1,7.7,1.3);a*=0.5;}return s*1.333;}
const float DENS_A=125.0;
float density(vec3 p, out float col, out float hn){
  float d=downwind(p.xy); float sz=sigmaZ(d);
  float L=0.55*sz/u_vex+50.0;
  vec2 cw=vec2(-u_wind.y,u_wind.x);
  vec3 adv=vec3(u_wind*u_time*u_speed,0.0);
  vec3 pr=p-adv;
  vec3 q=vec3(dot(pr.xy,u_wind)*0.45, dot(pr.xy,cw), (p.z-plumeH(d))*1.35/u_vex)/L + vec3(0.0,0.0,u_time*0.05);
  vec2 mw=vec2(vnoise(vec3(pr.xy*0.0012,u_time*0.02)),vnoise(vec3(pr.xy*0.0012+7.3,u_time*0.02)))-0.5;
  col=column(p.xy+mw*(0.35*sz/u_vex+40.0));
  if(col<0.01){hn=0.0;return 0.0;}
  float sz2; float env=envelope(p,sz2,hn);
  if(env<1e-6)return 0.0;
  float n=0.58*fbm4(q)+0.42*billow(q*2.3+vec3(9.1,0.0,4.2));
  float core=clamp(col*1.7,0.0,1.0)*exp(-0.5*hn*hn*5.0);
  float th=0.50-0.38*core;
  return col*env*DENS_A*(0.08+0.92*smoothstep(th-0.17,th+0.11,n));
}
float densityCheap(vec3 p){
  float col=column(p.xy); if(col<0.01)return 0.0; float sz,hn; return col*envelope(p,sz,hn)*DENS_A*0.5;
}
vec3 palette(float col, float core){
  if(u_look<0.5){ vec3 a=vec3(0.80,0.80,0.79), b=vec3(0.95,0.76,0.52), c=vec3(0.90,0.45,0.22), r=vec3(0.72,0.16,0.10);
    float t=smoothstep(0.06,0.95,col); vec3 base=t<0.5?mix(a,b,t*2.0):mix(b,c,(t-0.5)*2.0);
    return mix(base, r, core*smoothstep(0.10,0.80,col)*0.62); }
  else if(u_look<1.5){ return turbo(0.1+0.88*col); }
  else { return vec3(0.84,0.85,0.86); }
}
float hg(float mu,float g){ return (1.0-g*g)/pow(max(1e-3,1.0+g*g-2.0*g*mu),1.5); }
float sunDepth(vec3 p){ return (densityCheap(p+u_sunLocal*60.0)*90.0+densityCheap(p+u_sunLocal*180.0)*150.0+densityCheap(p+u_sunLocal*380.0)*250.0+densityCheap(p+u_sunLocal*700.0)*400.0); }
vec3 eyePosFromDepth(vec2 uv, float raw, out vec3 dirEC){
  float near=czm_currentFrustum.x;
  vec3 fdir=vec3(mix(czm_frustumPlanes.z,czm_frustumPlanes.w,uv.x), mix(czm_frustumPlanes.y,czm_frustumPlanes.x,uv.y), -near);
  dirEC=normalize(fdir);
  float depthFromCamera=exp2(raw*czm_log2FarDepthFromNearPlusOne)-1.0+near;
  return fdir*(depthFromCamera/near);
}
void main(){
  if(u_skip>0.5){out_FragColor=vec4(0.0);return;}
  vec3 dp=texture(u_depth,v_textureCoordinates).rgb; float raw=dp.r+dp.g/255.0+dp.b/65025.0;
  vec3 dirEC; vec3 posEC=eyePosFromDepth(v_textureCoordinates,raw,dirEC);
  vec3 rd=normalize(mat3(u_eyeToLocal)*dirEC);
  vec3 ro=u_camLocal;
  float tScene=1e12;
  if(raw<1.0){ vec3 pl=(u_eyeToLocal*vec4(posEC,1.0)).xyz; tScene=length(pl-ro); }
  if(u_debug>0.5){
    vec3 pl=(u_eyeToLocal*vec4(posEC,1.0)).xyz;
    float c=column(pl.xy); vec3 col=turbo(c)*0.7*step(0.02,c);
    if(raw>=1.0)col=vec3(0.2,0.0,0.3);
    out_FragColor=vec4(col,0.6);return;
  }
  float K=0.052*u_gain;
  float gshadow=1.0;
  if(raw<1.0&&u_fade>0.001){
    vec3 pg=(u_eyeToLocal*vec4(posEC,1.0)).xyz;
    if(all(greaterThan(pg.xy,u_box0.xy))&&all(lessThan(pg.xy,u_box1.xy))&&column(pg.xy)>0.0)
      gshadow=mix(1.0,exp(-K*0.85*sunDepth(pg+vec3(0.0,0.0,15.0))),0.6);
  }
  vec3 inv=1.0/rd, t0=(u_box0-ro)*inv, t1=(u_box1-ro)*inv;
  vec3 tn3=min(t0,t1), tf3=max(t0,t1);
  float tn=max(max(max(tn3.x,tn3.y),tn3.z),0.0), tf=min(min(min(tf3.x,tf3.y),tf3.z),tScene);
  if(tf<=tn||u_fade<=0.001){out_FragColor=vec4(0.0,0.0,0.0,1.0-gshadow);return;}
  float steps=clamp(u_steps,8.0,128.0);
  float dt=(tf-tn)/steps;
  float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))));
  float t=tn+dt*jit;
  float mu=dot(rd,u_sunLocal);
  float sunEl=clamp(u_sunLocal.z,0.0,1.0);
  vec3 sunCol=mix(vec3(1.0,0.66,0.42),vec3(1.0,0.95,0.88),smoothstep(0.08,0.55,sunEl))*1.12;
  vec3 skyCol=vec3(0.44,0.56,0.74)*0.62;
  vec3 gndCol=vec3(0.30,0.29,0.24)*0.30;
  vec3 hazeCol=mix(vec3(0.62,0.66,0.72),vec3(0.70,0.76,0.86),sunEl)*0.82;
  float ph=mix(hg(mu,0.62),hg(mu,-0.22),0.28);
  vec3 L=vec3(0.0); float Tr=1.0;
  for(int i=0;i<128;i++){
    if(float(i)>=steps)break;
    vec3 p=ro+rd*t; float col,hn; float dens=density(p,col,hn);
    if(dens>1e-4){
      float st=dens*K;
      float od=K*sunDepth(p);
      float ms=exp(-od)*ph + 0.38*exp(-od*0.45)*mix(ph,1.0,0.6) + 0.16*exp(-od*0.2);
      float core=1.0-smoothstep(100.0,2200.0,length(p.xy-u_src));
      vec3 alb=palette(col,core);
      vec3 amb=skyCol*(0.55+0.45*hn)+gndCol*(1.0-hn);
      vec3 S=alb*0.86*(sunCol*ms*0.95+amb*0.72) + (u_look<0.5?alb*0.10*core*col:vec3(0.0));
      float fogA=1.0-exp(-pow(t*czm_fogDensity,2.0));
      S=mix(S,hazeCol,fogA*0.85);
      float a=exp(-st*dt);
      L+=Tr*S*(1.0-a); Tr*=a;
      if(Tr<0.015)break;
    }
    t+=dt; if(t>tf)break;
  }
  vec4 acc=vec4(L,1.0-Tr);
  float k=smoothstep(0.0,0.04,acc.a);
  float aOut=1.0-(1.0-acc.a*k)*gshadow;
  out_FragColor=vec4(acc.rgb*k,aOut);
}`;
const COMP_FS = `
uniform sampler2D colorTexture;
uniform sampler2D u_vol;
in vec2 v_textureCoordinates;
void main(){
  vec4 c=texture(colorTexture,v_textureCoordinates);
  vec2 px=1.0/vec2(textureSize(u_vol,0));
  vec4 v=texture(u_vol,v_textureCoordinates)*0.25;
  v+=(texture(u_vol,v_textureCoordinates+vec2(px.x,0.0))+texture(u_vol,v_textureCoordinates-vec2(px.x,0.0))+texture(u_vol,v_textureCoordinates+vec2(0.0,px.y))+texture(u_vol,v_textureCoordinates-vec2(0.0,px.y)))*0.125;
  v+=(texture(u_vol,v_textureCoordinates+px)+texture(u_vol,v_textureCoordinates-px)+texture(u_vol,v_textureCoordinates+vec2(px.x,-px.y))+texture(u_vol,v_textureCoordinates+vec2(-px.x,px.y)))*0.0625;
  out_FragColor=vec4(c.rgb*(1.0-v.a)+v.rgb,1.0);
}`;
const CAL_FS = `
uniform sampler2D depthTexture;
in vec2 v_textureCoordinates;
void main(){ float raw=texture(depthTexture,v_textureCoordinates).r; vec3 e=fract(vec3(1.0,255.0,65025.0)*raw); e-=e.yzz*vec3(1.0/255.0,1.0/255.0,0.0); out_FragColor=vec4(e,1.0); }`;

const S = { tail: 4000, dmax: 3000, hasPlume: false, F: null, src: null, target: null, targetH: 150 };
const colTex = new C.Texture({ context: scene.context, source: PC, sampler: new C.Sampler({ minificationFilter: C.TextureMinificationFilter.LINEAR, magnificationFilter: C.TextureMagnificationFilter.LINEAR, wrapS: C.TextureWrap.CLAMP_TO_EDGE, wrapT: C.TextureWrap.CLAMP_TO_EDGE }) });
const LOOKS = ['ember', 'turbo', 'natural'];
const stage = new C.PostProcessStage({
  name: 'co2Vol', fragmentShader: VOL_FS, textureScale: VOLSCALE, sampleMode: C.PostProcessStageSampleMode.LINEAR,
  uniforms: {
    u_column: colTex, u_depth: 'co2Depth',
    u_eyeToLocal: new C.Matrix4(), u_camLocal: new C.Cartesian3(), u_sunLocal: new C.Cartesian3(0, 0, 1),
    u_box0: new C.Cartesian3(), u_box1: new C.Cartesian3(), u_src: new C.Cartesian2(), u_wind: new C.Cartesian2(1, 0),
    u_geo: new C.Cartesian4(), u_merc: new C.Cartesian4(),
    u_time: 0, u_speed: 1, u_gain: 1, u_front: 0, u_fade: 0, u_look: Math.max(0, LOOKS.indexOf(Q.get('look') || 'ember')), u_debug: DEBUG, u_skip: 0, u_steps: STEPS, u_vex: 1.6, u_stab: 1.5,
    u_stack: 100, u_riseK: 0, u_riseMax: 0,
  },
});
const depthStage = new C.PostProcessStage({ name: 'co2Depth', fragmentShader: CAL_FS, textureScale: 1, sampleMode: C.PostProcessStageSampleMode.NEAREST });
const compStage = new C.PostProcessStage({ name: 'co2Comp', fragmentShader: COMP_FS, uniforms: { u_vol: 'co2Vol' } });
scene.postProcessStages.add(new C.PostProcessStageComposite({ name: 'co2', stages: [depthStage, stage, compStage], inputPreviousStageTexture: false }));

/* ---------------- facility markers, labels and the selection ring ---------------- */
const points = scene.primitives.add(new C.PointPrimitiveCollection());
const labels = scene.primitives.add(new C.LabelCollection());
let showLabels = true;
function buildMarkers() {
  points.removeAll(); labels.removeAll();
  const list = yearList(ST.year); if (!list.length) return;
  const mx = val(list[0], ST.year);
  list.forEach((f, i) => {
    const q = val(f, ST.year), sel = f === ST.fac, size = 7 + 20 * Math.sqrt(q / mx);
    points.add({
      id: f.id, position: C.Cartesian3.fromDegrees(f.lon, f.lat, 4), pixelSize: size * (sel ? 1.15 : 1),
      color: C.Color.fromCssColorString(SECT[f.sector].color).withAlpha(sel ? 1 : 0.88),
      outlineColor: sel ? C.Color.WHITE : C.Color.BLACK.withAlpha(0.55), outlineWidth: sel ? 2.5 : 1,
      disableDepthTestDistance: Number.POSITIVE_INFINITY, scaleByDistance: new C.NearFarScalar(2000, 1.25, 80000, 0.55),
    });
    if (showLabels && (i < 8 || sel)) labels.add({
      id: f.id, text: shortName(f.name), position: C.Cartesian3.fromDegrees(f.lon, f.lat, 4),
      font: `${sel ? 700 : 600} 13px Inter, system-ui, sans-serif`, fillColor: C.Color.WHITE, outlineColor: C.Color.BLACK, outlineWidth: 3,
      style: C.LabelStyle.FILL_AND_OUTLINE, verticalOrigin: C.VerticalOrigin.BOTTOM, pixelOffset: new C.Cartesian2(0, -(size / 2 + 6)),
      showBackground: true, backgroundColor: new C.Color(0.03, 0.04, 0.05, 0.55), backgroundPadding: new C.Cartesian2(6, 3),
      disableDepthTestDistance: Number.POSITIVE_INFINITY, scaleByDistance: new C.NearFarScalar(2000, 1, 80000, 0.7),
    });
  });
}
let ring = null; const ringId = 'ring';
function makeRing(lon, lat) {
  if (ring) { scene.primitives.remove(ring); ring = null; }
  const outer = [], inner = [], r = 260, cl = Math.cos(rad(lat));
  for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a);
    outer.push(C.Cartesian3.fromDegrees(lon + deg(dx * r / (R * cl)), lat + deg(dy * r / R)));
    inner.push(C.Cartesian3.fromDegrees(lon + deg(dx * r * 0.86 / (R * cl)), lat + deg(dy * r * 0.86 / R))); }
  const geom = new C.PolygonGeometry({ polygonHierarchy: new C.PolygonHierarchy(outer, [new C.PolygonHierarchy(inner)]), vertexFormat: C.PerInstanceColorAppearance.VERTEX_FORMAT });
  ring = scene.primitives.add(new C.GroundPrimitive({
    geometryInstances: new C.GeometryInstance({ geometry: geom, id: ringId, attributes: { color: C.ColorGeometryInstanceAttribute.fromColor(new C.Color(1, 0.69, 0.28, 0.9)) } }),
    appearance: new C.PerInstanceColorAppearance({ flat: true }), classificationType: C.ClassificationType.BOTH, asynchronous: false,
  }));
}
function setRingAlpha(a) { if (!ring || !ring.ready) return; const at = ring.getGeometryInstanceAttributes(ringId); if (at) at.color = C.ColorGeometryInstanceAttribute.toValue(new C.Color(1, 0.69, 0.28, a)); }

/* ---------------- base map: Esri World Imagery, 3DBAG buildings ---------------- */
let buildings = null, showBuildings = Q.get('buildings') !== '0';
const BAG3D = 'https://3dbag.fsn1.your-objectstorage.com/v20250903/cesium3dtiles/lod22/tileset.json';
const GEOID_OFFSET_M = -43.2;   // 3DBAG heights are above the ellipsoid; NAP 0 lies ~43 m above it here, the map's ground is the ellipsoid
async function setupBase() {
  const esri = new C.UrlTemplateImageryProvider({
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', maximumLevel: 19,
    credit: new C.Credit('Imagery <a href="https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9" target="_blank" rel="noopener">Esri World Imagery</a> (Esri, Maxar, Earthstar Geographics, GIS User Community)', true),
  });
  let fails = 0; esri.errorEvent.addEventListener(() => { if (++fails === 12) toast('Satellite imagery tiles are not loading. Check the connection.', 8000); });
  viewer.imageryLayers.addImageryProvider(esri);
  globe.maximumScreenSpaceError = 1.5; globe.tileCacheSize = 400; globe.preloadSiblings = true;
  if (showBuildings) loadBuildings();
}
async function loadBuildings() {
  if (buildings) { buildings.show = showBuildings; return; }
  try {
    buildings = await C.Cesium3DTileset.fromUrl(BAG3D, { maximumScreenSpaceError: 12, cacheBytes: 768 * 1024 * 1024, dynamicScreenSpaceError: true, skipLevelOfDetail: false, preloadFlightDestinations: false });
    const a = C.Cartesian3.fromDegrees(4.2, 51.92, 0), b = C.Cartesian3.fromDegrees(4.2, 51.92, GEOID_OFFSET_M);
    buildings.modelMatrix = C.Matrix4.fromTranslation(C.Cartesian3.subtract(b, a, new C.Cartesian3()));
    // neutral stone colour instead of 3DBAG's red roofs, so the plume palette reads clearly
    buildings.customShader = new C.CustomShader({ fragmentShaderText: 'void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material){ material.diffuse = vec3(0.80, 0.78, 0.74); }' });
    scene.primitives.add(buildings); buildings.show = showBuildings;
  } catch (e) { console.error(e); buildings = null; toast('3D buildings (3DBAG) could not load; the map works without them.', 6000); }
}

/* ---------------- one facility and year on screen ---------------- */
let GAIN_MUL = 1;
const baseGain = q => 0.9 + 0.6 * Math.sqrt(q / QMAX);
function applyPlume() {
  const f = ST.fac, q = val(f, ST.year);
  S.hasPlume = q > 0;
  const rel = Math.sqrt((q || 0) / QMAX);
  S.tail = 2200 + 7000 * rel;
  const half = Math.min(16000, S.tail * 1.6 + 1500);
  const F = makeFrame(f.lon, f.lat, half); S.F = F;
  const m = drawColumn(F, q, ST.wd, ST.ws);
  colTex.copyFrom({ source: PC });
  const stab = m.stab, sec = SECT[f.sector], rise = riseOf(f.buoyancy, ST.ws);
  if (!(m.bx1 > m.bx0)) { m.bx0 = m.by0 = -500; m.bx1 = m.by1 = 500; }
  const dmax = Math.hypot(Math.max(Math.abs(m.bx0), Math.abs(m.bx1)), Math.max(Math.abs(m.by0), Math.abs(m.by1)));
  const vex = stage.uniforms.u_vex;
  const ztop = Math.min((f.stack_m + rise.max) * vex + 3 * sigmaZjs(dmax, stab) * vex + 120, 5000);
  const pad = 400;
  stage.uniforms.u_box0 = new C.Cartesian3(m.bx0 - pad, m.by0 - pad, -20);
  stage.uniforms.u_box1 = new C.Cartesian3(m.bx1 + pad, m.by1 + pad, ztop);
  stage.uniforms.u_src = new C.Cartesian2(0, 0);
  stage.uniforms.u_wind = new C.Cartesian2(m.wx, m.wy);
  stage.uniforms.u_geo = F.geo; stage.uniforms.u_merc = F.merc;
  stage.uniforms.u_stab = stab;
  stage.uniforms.u_speed = 10 + ST.ws * 2.2;
  stage.uniforms.u_gain = baseGain(q || 0) * GAIN_MUL;
  stage.uniforms.u_stack = f.stack_m; stage.uniforms.u_riseK = rise.k; stage.uniforms.u_riseMax = rise.max;
  S.dmax = dmax; S.wind = { x: m.wx, y: m.wy };
  const off = 0.3 * Math.min(dmax, 9000);
  S.target = { lon: f.lon + deg(m.wx * off / (R * F.cl)), lat: f.lat + deg(m.wy * off / R) };
  S.targetH = f.stack_m + 0.5 * rise.max + 60;
  S.range = Math.min(1.1 * dmax + 2600, 22000);
  viewer.clock.currentTime = C.JulianDate.fromIso8601(`${ST.year}-07-01T11:00:00Z`);
  makeRing(f.lon, f.lat);
  // HUD card
  const rank = yearList(ST.year).indexOf(f) + 1, total = yearList(ST.year).length;
  $('cDot').style.background = sec.color;
  $('cSite').textContent = `${sec.label} · ${f.place || 'Rotterdam'}`;
  $('cName').textContent = shortName(f.name);
  $('cYear').textContent = ST.year;
  $('cStack').textContent = `${f.stack_m} m${f.stack_assumed === 'combustion' ? ' (combustion)' : ''}`;
  $('cWind').textContent = `${ST.ws.toFixed(1)} m/s from ${compass(ST.wd)}`;
  if (S.hasPlume) {
    $('cBig').style.display = '';
    $('cUnit').textContent = `${unitOf(q).u} ${GAS.sym} / year`;
    $('cUnc').textContent = `≈ ${fmtT(q / 8760)} per hour on average · #${rank} of ${total} in ${ST.year}`;
  } else {
    $('cBig').style.display = 'none';
    const ys = Object.keys(series(f));
    $('cUnc').innerHTML = `<span class="none">No ${GAS.sym} reported for ${ST.year}</span><br>` + (ys.length ? `Reported in ${ys[0]}–${ys[ys.length - 1]} (${ys.length} years)` : `No ${GAS.sym} reported in any year`);
  }
}
const cardNum = k => { const q = val(ST.fac, ST.year) || 0, u = unitOf(q); $('cNum').textContent = (q * k / u.div).toFixed(u.dp); };

/* log-depth decode and per-frame camera uniforms */
const scratch = { m: new C.Matrix4(), sun: new C.Cartesian3() };
function updateCameraUniforms(time) {
  const F = S.F; if (!F) return;
  const eyeToLocal = C.Matrix4.multiply(F.inv, camera.inverseViewMatrix, scratch.m);
  stage.uniforms.u_eyeToLocal = C.Matrix4.clone(eyeToLocal, new C.Matrix4());
  stage.uniforms.u_camLocal = C.Matrix4.multiplyByPoint(F.inv, camera.positionWC, new C.Cartesian3());
  const icrf = C.Transforms.computeIcrfToFixedMatrix(time);
  let sunWC = C.Simon1994PlanetaryPositions.computeSunPositionInEarthInertialFrame(time, scratch.sun);
  if (icrf) sunWC = C.Matrix3.multiplyByVector(icrf, sunWC, sunWC);
  const sunL = C.Matrix4.multiplyByPointAsVector(F.inv, sunWC, new C.Cartesian3());
  C.Cartesian3.normalize(sunL, sunL);
  if (sunL.z < 0.15) { sunL.z = 0.15; C.Cartesian3.normalize(sunL, sunL); }
  stage.uniforms.u_sunLocal = sunL;
}

/* ---------------- camera ---------------- */
const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
const reduceMotion = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const LIVE = {
  orbit: !reduceMotion, motion: !reduceMotion, age: 0, simT: 0, last: null, flying: false,
  speed: 1, quality: 'auto', steps: STEPS, scale: 1, ema: 1 / 60, lastAdapt: 0, goodRuns: 0, badRuns: 0, frames: 0, fpsT0: 0, fps: 0, liveSince: 0, pan: new Set(),
};
const targetWC = () => C.Cartesian3.fromDegrees(S.target.lon, S.target.lat, S.targetH);
function orbitHPR() { return new C.HeadingPitchRange(rad((ST.wd + 180 + 75) % 360), rad(-27), S.range); }
function flyToSite(duration = 2.6) {
  const tgt = targetWC(), hpr = orbitHPR(); LIVE.flying = true;
  camera.flyToBoundingSphere(new C.BoundingSphere(tgt, 1), { offset: hpr, duration: reduceMotion ? 0 : duration,
    complete: () => { camera.lookAt(tgt, hpr); LIVE.flying = false; }, cancel: () => { LIVE.flying = false; } });
}
const PAN_KEYS = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
function panPivot() {
  if (!C.Matrix4.equals(camera.transform, C.Matrix4.IDENTITY)) return C.Matrix4.getTranslation(camera.transform, new C.Cartesian3());
  const c = new C.Cartesian2(scene.canvas.clientWidth / 2, scene.canvas.clientHeight / 2);
  return (scene.pickPositionSupported && scene.pickPosition(c)) || camera.pickEllipsoid(c) || targetWC();
}
function keyPan(dt) {
  if (LIVE.flying) { camera.cancelFlight(); LIVE.flying = false; }
  let fx = 0, fy = 0; for (const k of LIVE.pan) { fx += PAN_KEYS[k][0]; fy += PAN_KEYS[k][1]; }
  if (!fx && !fy) return;
  const n = Math.hypot(fx, fy); fx /= n; fy /= n;
  const pivot = panPivot(); const enu = C.Transforms.eastNorthUpToFixedFrame(pivot);
  const toLocal = C.Matrix4.inverseTransformation(enu, new C.Matrix4());
  const rel = C.Matrix4.multiplyByPoint(toLocal, camera.positionWC, new C.Cartesian3());
  const range = C.Cartesian3.magnitude(rel); if (!(range > 1)) return;
  const heading = Math.atan2(-rel.x, -rel.y), pitch = Math.asin(clamp(-rel.z / range, -1, 1));
  const step = Math.min(range, 30000) * 0.55 * dt;
  const dE = (fy * Math.sin(heading) + fx * Math.cos(heading)) * step, dN = (fy * Math.cos(heading) - fx * Math.sin(heading)) * step;
  camera.lookAt(C.Matrix4.multiplyByPoint(enu, new C.Cartesian3(dE, dN, 0), new C.Cartesian3()), new C.HeadingPitchRange(heading, pitch, range));
}
const MIN_UP = 220;
function guardCamera() {
  if (LIVE.flying || C.Matrix4.equals(camera.transform, C.Matrix4.IDENTITY)) return;
  const p = camera.position; if (p.z < MIN_UP) camera.lookAt(C.Matrix4.getTranslation(camera.transform, new C.Cartesian3()), new C.Cartesian3(p.x, p.y, MIN_UP));
}

/* adaptive quality: raymarch steps first, then render resolution, with hysteresis */
function setQuality(steps, scale) {
  LIVE.steps = steps; LIVE.scale = scale; stage.uniforms.u_steps = steps;
  if (Math.abs(viewer.resolutionScale - scale) > 1e-3) viewer.resolutionScale = scale;
}
function adapt(dt, now) {
  const settled = globe.tilesLoaded && !LIVE.flying;
  if (dt > 0 && settled) LIVE.ema += (dt - LIVE.ema) * 0.08;
  LIVE.frames++; if (now - LIVE.fpsT0 > 1000) { LIVE.fps = LIVE.frames * 1000 / (now - LIVE.fpsT0); LIVE.frames = 0; LIVE.fpsT0 = now; }
  if (LIVE.quality !== 'auto' || now - LIVE.liveSince < 8000) { LIVE.lastAdapt = now; return; }
  if (!settled || now - LIVE.lastAdapt < 1500) return;
  LIVE.lastAdapt = now; const ms = LIVE.ema * 1000;
  if (ms > 30) {
    LIVE.goodRuns = 0; LIVE.badRuns++;
    if (LIVE.steps > 32) setQuality(LIVE.steps - 8, LIVE.scale);
    else if (LIVE.badRuns >= 3 && LIVE.scale > 0.75) { LIVE.badRuns = 0; setQuality(LIVE.steps, +(LIVE.scale - 0.125).toFixed(3)); }
  } else if (ms < 19) {
    LIVE.badRuns = 0;
    if (++LIVE.goodRuns >= 3) { LIVE.goodRuns = 0;
      if (LIVE.scale < 1) setQuality(LIVE.steps, Math.min(1, +(LIVE.scale + 0.125).toFixed(3)));
      else if (LIVE.steps < 72) setQuality(LIVE.steps + 8, LIVE.scale); }
  } else { LIVE.goodRuns = 0; LIVE.badRuns = 0; }
}
function liveTick() {
  const now = performance.now(); const dt = LIVE.last == null ? 0 : Math.min(0.1, (now - LIVE.last) / 1000); LIVE.last = now;
  adapt(dt, now);
  if (Q.get('stats')) { $('debug').style.display = 'block'; $('debug').textContent = `${LIVE.fps.toFixed(0)} fps  ${(LIVE.ema * 1000).toFixed(1)} ms  steps ${LIVE.steps}  scale ${LIVE.scale}`; }
  LIVE.age += dt * LIVE.speed;
  if (LIVE.motion) LIVE.simT += dt * LIVE.speed;
  const age = LIVE.age;
  stage.uniforms.u_fade = S.hasPlume ? ease(age / 0.9) : 0;
  stage.uniforms.u_front = 400 + Math.min(1, age / 3.2) * (S.dmax * 1.3 + 2500);
  stage.uniforms.u_time = LIVE.simT;
  if (S.hasPlume) cardNum(ease((age - 0.2) / 1.6));
  setRingAlpha(LIVE.motion ? 0.55 + 0.35 * Math.sin(LIVE.simT * 2.6) : 0.75);
  if (LIVE.orbit && !LIVE.flying && !C.Matrix4.equals(camera.transform, C.Matrix4.IDENTITY)) camera.rotateRight(-0.045 * dt);
  if (LIVE.pan.size) keyPan(dt);
  guardCamera();
  updateCameraUniforms(viewer.clock.currentTime);
}

/* ---------------- panel ---------------- */
function selectFacility(f, fly = true) {
  const changed = f !== ST.fac; ST.fac = f;
  applyPlume(); buildMarkers(); buildPanel(); syncURL();
  if (changed || fly) { LIVE.age = reduceMotion ? 99 : 0; LIVE.simT = Math.random() * 100; flyToSite(changed ? 2.6 : 1.6); }
}
function selectYear(y) {
  if (y === ST.year) return; ST.year = y;
  $('year').value = String(YEARS.indexOf(y)); $('yearOut').textContent = y;
  applyPlume(); buildMarkers(); buildPanel(); syncURL();
  LIVE.age = reduceMotion ? 99 : 0;
}
function stepFacility(d) {
  const l = yearList(ST.year); if (!l.length) return; const i = l.indexOf(ST.fac);
  const j = i < 0 ? 0 : clamp(i + d, 0, l.length - 1); if (l[j] !== ST.fac) { selectFacility(l[j]); const b = $('fList').children[j]; if (b) b.scrollIntoView({ block: 'nearest' }); }
}
const gasId = () => (GAS === GASES.no2 ? 'no2' : 'co2');
function showGas() {
  const g = gasId();
  $('gasCo2').setAttribute('aria-pressed', String(g === 'co2')); $('gasNo2').setAttribute('aria-pressed', String(g === 'no2'));
  $('brandGas').textContent = `Rotterdam ${GAS.title}`;
  $('ptitle').textContent = `Explore ${GAS.title} emissions`;
  $('ledeGas').textContent = GAS.lede;
}
function selectGas(g) {
  if (!GASES[g] || GASES[g] === GAS) return;
  GAS = GASES[g]; QMAX = QMAXES[g]; showGas();
  // keep the facility if it reports this gas this year; otherwise go to the biggest emitter of it
  const keep = val(ST.fac, ST.year) > 0, next = keep ? ST.fac : (yearList(ST.year)[0] || ST.fac);
  if (next !== ST.fac) { selectFacility(next); return; }
  applyPlume(); buildMarkers(); buildPanel(); syncURL();
  LIVE.age = reduceMotion ? 99 : 0;
}
function stepYear(d) { const i = YEARS.indexOf(ST.year), j = clamp(i + d, 0, YEARS.length - 1); if (j !== i) selectYear(YEARS[j]); }
function buildPanel() {
  const list = yearList(ST.year), totalT = list.reduce((a, f) => a + val(f, ST.year), 0), mx = list.length ? val(list[0], ST.year) : 1;
  $('psub').textContent = `${shortName(ST.fac.name)} · ${ST.year}`;
  const q = val(ST.fac, ST.year);
  const tu = totalT >= 1e6 ? { d: 1e6, u: 'Mt' } : { d: 1e3, u: 'kt' };
  $('stats').innerHTML = `<div><b>${(totalT / tu.d).toFixed(1)}</b><span>${tu.u} ${GAS.sym} in area</span></div><div><b>${list.length}</b><span>facilities</span></div><div><b>${q ? (q / totalT * 100).toFixed(q / totalT < 0.01 ? 2 : 1) + '%' : '–'}</b><span>this one</span></div>`;
  const secs = [...new Set(list.map(f => f.sector))];
  $('legend').innerHTML = D.sectors.filter(s => secs.includes(s.id)).map(s => `<span><i style="background:${s.color}"></i>${s.label}</span>`).join('');
  $('listTitle').textContent = `Facilities reporting ${GAS.sym} in ${ST.year}`;
  const el = $('fList'); el.innerHTML = '';
  for (const f of list) {
    const v = val(f, ST.year), b = document.createElement('button'); b.className = 'fx'; b.setAttribute('role', 'listitem');
    if (f === ST.fac) b.setAttribute('aria-current', 'true');
    b.setAttribute('aria-label', `${f.name}, ${SECT[f.sector].label}, ${fmtT(v)} of ${GAS.sym} in ${ST.year}`);
    b.innerHTML = `<i class="dot" style="background:${SECT[f.sector].color}"></i><span class="n">${shortName(f.name)}<small>${SECT[f.sector].label} · ${f.place || ''}</small></span><span class="bar" aria-hidden="true"><i style="width:${Math.max(2, v / mx * 100)}%"></i></span><span class="q">${fmtT(v)}</span>`;
    b.onclick = () => selectFacility(f); el.appendChild(b);
  }
  $('orbitBtn').setAttribute('aria-pressed', LIVE.orbit); $('motionBtn').setAttribute('aria-pressed', LIVE.motion);
  drawChart();
}
/* the selected facility's reported CO2, every reporting year */
function drawChart() {
  const el = $('chart'); const f = ST.fac;
  const W = Math.max(240, el.clientWidth || 318), H = 134, L = 34, Rr = 10, Tp = 20, B = 22;
  const pts = YEARS.filter(y => val(f, y) > 0).map(y => ({ y, v: val(f, y) }));
  const vmax = Math.max(1, ...pts.map(p => p.v));
  const div = vmax >= 1e6 ? 1e6 : vmax >= 1e3 ? 1e3 : 1, unit = vmax >= 1e6 ? 'Mt' : vmax >= 1e3 ? 'kt' : 't';
  const top = vmax / div, stepRaw = top / 3, mag = Math.pow(10, Math.floor(Math.log10(stepRaw))), step = [1, 2, 2.5, 5, 10].map(k => k * mag).find(s => s >= stepRaw);
  const yMax = Math.ceil(top / step) * step;
  const x0 = +YEARS[0], x1 = +YEARS[YEARS.length - 1];
  const X = y => L + (+y - x0) / (x1 - x0) * (W - L - Rr), Y = v => Tp + (1 - v / div / yMax) * (H - Tp - B);
  let g = '';
  for (let v = 0; v <= yMax + 1e-9; v += step) g += `<line x1="${L}" x2="${W - Rr}" y1="${Y(v * div)}" y2="${Y(v * div)}" class="grid${v ? '' : ' base'}"/><text x="${L - 6}" y="${Y(v * div) + 3.5}" class="ax" text-anchor="end">${+v.toFixed(2)}</text>`;
  for (const yr of [1990, 2000, 2010, 2020]) if (yr >= x0 && yr <= x1) g += `<text x="${X(yr)}" y="${H - 6}" class="ax" text-anchor="middle">${yr}</text>`;
  g += `<text x="${L - 6}" y="${Tp - 10}" class="ax" text-anchor="end">${unit}</text>`;
  let line = '', dots = '';
  if (pts.length > 1) line = `<path class="line" d="${pts.map((p, i) => (i ? 'L' : 'M') + X(p.y).toFixed(1) + ',' + Y(p.v).toFixed(1)).join('')}"/>`;
  for (const p of pts) {
    const sel = p.y === ST.year, cx = X(p.y), cy = Y(p.v);
    dots += `<circle cx="${cx}" cy="${cy}" r="${sel ? 5.5 : 3.8}" class="dot${sel ? ' cur' : ''}"/>`;
    if (sel) dots += `<circle cx="${cx}" cy="${cy}" r="9" class="selring"/>`;
    dots += `<circle cx="${cx}" cy="${cy}" r="11" class="hit" data-y="${p.y}"/>`;
  }
  const peak = pts.reduce((a, p) => p.v > a.v ? p : a, pts[0] || { y: '', v: 0 });
  if (!pts.length) { el.innerHTML = `<div class="ct">${shortName(f.name)} reports no ${GAS.sym} in any year</div>`; return; }
  el.innerHTML = `<div class="ct">${shortName(f.name)}: reported ${GAS.sym} per year</div><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Reported ${GAS.sym} of ${f.name} for ${pts.length} reporting years; peak ${fmtT(peak.v)} in ${peak.y}.">${g}${line}${dots}</svg><div class="tip" hidden></div>`;
  const tip = el.querySelector('.tip');
  el.querySelectorAll('.hit').forEach(h => {
    const y = h.dataset.y;
    h.addEventListener('pointerenter', () => {
      tip.innerHTML = `<b>${y}</b> · ${fmtT(val(f, y))} ${GAS.sym}`; tip.hidden = false;
      const cx = +h.getAttribute('cx'), cy = +h.getAttribute('cy') + 18, tw = tip.offsetWidth;
      tip.style.left = clamp(cx - tw / 2, 0, W - tw) + 'px'; tip.style.top = (cy - tip.offsetHeight - 14 < 14 ? cy + 12 : cy - tip.offsetHeight - 14) + 'px';
    });
    h.addEventListener('pointerleave', () => { tip.hidden = true; });
    h.addEventListener('click', () => selectYear(y));
  });
}
function setDial() {
  $('dialArrow').style.transform = `rotate(${ST.wd + 180}deg)`;   // arrow points where the wind blows to
  $('dial').setAttribute('aria-valuenow', String(Math.round(ST.wd))); $('dial').setAttribute('aria-valuetext', `from ${compass(ST.wd)}, ${Math.round(ST.wd)} degrees`);
  $('wd').value = String(Math.round(ST.wd)); $('wdOut').textContent = `${compass(ST.wd)} ${Math.round(ST.wd)}°`;
  $('ws').value = String(ST.ws); $('wsOut').textContent = ST.ws.toFixed(1) + ' m/s';
}
let windRAF = 0;
function windChanged() {
  setDial(); syncURL();
  if (windRAF) return;
  windRAF = requestAnimationFrame(() => { windRAF = 0; const age = LIVE.age; applyPlume(); LIVE.age = age; });
}
function shareURL() {
  const u = new URL(location.origin + location.pathname);
  if (gasId() !== 'co2') u.searchParams.set('gas', gasId());
  u.searchParams.set('f', ST.fac.id); u.searchParams.set('y', ST.year); u.searchParams.set('wd', String(Math.round(ST.wd))); u.searchParams.set('ws', String(ST.ws));
  const look = +stage.uniforms.u_look; if (look) u.searchParams.set('look', LOOKS[look]);
  return u.toString();
}
function syncURL() { const u = new URL(shareURL()); for (const k of ['debug', 'stats', 'buildings']) if (Q.get(k)) u.searchParams.set(k, Q.get(k)); history.replaceState(null, '', u); }
function toast(msg, ms = 2600) { const el = $('toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), ms); }
function togglePanel(force) {
  const collapsed = force != null ? force : !$('panel').classList.contains('collapsed');
  $('panel').classList.toggle('collapsed', collapsed); $('panelToggle').setAttribute('aria-expanded', String(!collapsed));
  $('panelToggle').setAttribute('aria-label', collapsed ? 'Show panel' : 'Hide panel');
}
function setLoading(msg, p) {
  if (msg != null) $('loadMsg').textContent = msg;
  if (p != null && p > loadP) { loadP = p; $('loadBar').style.width = (p * 100).toFixed(1) + '%'; }
}
function hideLoading() { const el = $('loading'); setLoading(null, 1); el.classList.add('out'); setTimeout(() => { el.style.display = 'none'; }, 650); }

function startLive() {
  LIVE.liveSince = performance.now();
  $('year').max = String(YEARS.length - 1); $('year').value = String(YEARS.indexOf(ST.year)); $('yearOut').textContent = ST.year;
  $('brandSub').textContent = `Emissieregistratie · ${YEARS[0]} to ${YEARS[YEARS.length - 1]}`;
  $('lookSel').value = String(stage.uniforms.u_look);
  showGas(); setDial(); applyPlume(); buildMarkers(); buildPanel(); syncURL();
  LIVE.age = reduceMotion ? 99 : 0; LIVE.simT = Math.random() * 100;
  hideLoading(); flyToSite(3.2);
  if (matchMedia('(max-width: 760px)').matches) togglePanel(true);
  scene.preUpdate.addEventListener(liveTick);
  const stopOrbit = () => { if (LIVE.orbit) { LIVE.orbit = false; $('orbitBtn').setAttribute('aria-pressed', 'false'); } };
  scene.canvas.addEventListener('pointerdown', stopOrbit); scene.canvas.addEventListener('wheel', stopOrbit, { passive: true });
  // pick a facility on the map
  const handler = new C.ScreenSpaceEventHandler(scene.canvas);
  const pickFac = pos => { const p = scene.pick(pos); return p && typeof p.id === 'string' ? byId.get(p.id) : null; };
  handler.setInputAction(e => { const f = pickFac(e.position); if (f) selectFacility(f); }, C.ScreenSpaceEventType.LEFT_CLICK);
  let hoverT = 0;
  handler.setInputAction(e => { const now = performance.now(); if (now - hoverT < 90) return; hoverT = now; scene.canvas.style.cursor = pickFac(e.endPosition) ? 'pointer' : ''; }, C.ScreenSpaceEventType.MOUSE_MOVE);
  // controls
  $('year').oninput = e => selectYear(YEARS[+e.target.value]);
  $('gasCo2').onclick = () => selectGas('co2');
  $('gasNo2').onclick = () => selectGas('no2');
  $('wd').oninput = e => { ST.wd = +e.target.value; windChanged(); };
  $('ws').oninput = e => { ST.ws = +e.target.value; windChanged(); };
  $('ws').onchange = $('wd').onchange = () => { if (LIVE.orbit) flyToSite(1.4); };
  const dial = $('dial');
  const dialSet = e => { const r = dial.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    ST.wd = (Math.round(deg(Math.atan2(dx, -dy))) + 180 + 360) % 360; windChanged(); };    // drag the arrow toward where the wind blows
  dial.addEventListener('pointerdown', e => { dial.setPointerCapture(e.pointerId); dialSet(e); });
  dial.addEventListener('pointermove', e => { if (dial.hasPointerCapture(e.pointerId)) dialSet(e); });
  dial.addEventListener('keydown', e => { const d = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); ST.wd = (ST.wd + d + 360) % 360; windChanged(); } });
  $('orbitBtn').onclick = () => { LIVE.orbit = !LIVE.orbit; if (LIVE.orbit) flyToSite(1.5); buildPanel(); };
  $('motionBtn').onclick = () => { LIVE.motion = !LIVE.motion; buildPanel(); };
  $('replayBtn').onclick = () => { LIVE.age = 0; };
  $('lookSel').onchange = e => { stage.uniforms.u_look = +e.target.value; syncURL(); };
  $('gain').oninput = e => { GAIN_MUL = +e.target.value; stage.uniforms.u_gain = baseGain(val(ST.fac, ST.year) || 0) * GAIN_MUL; $('gainOut').textContent = GAIN_MUL.toFixed(1) + '×'; };
  $('vex').oninput = e => { $('vexOut').textContent = (+e.target.value).toFixed(1) + '×'; stage.uniforms.u_vex = +e.target.value; };
  $('vex').onchange = () => { const age = LIVE.age; applyPlume(); LIVE.age = age; };
  $('speed').oninput = e => { LIVE.speed = +e.target.value; $('speedOut').textContent = (LIVE.speed < 1 ? LIVE.speed.toFixed(2) : LIVE.speed.toFixed(1)) + '×'; };
  $('qualSel').onchange = e => { LIVE.quality = e.target.value; if (e.target.value === 'high') setQuality(72, 1); else if (e.target.value === 'low') setQuality(28, 0.75); else { setQuality(STEPS, 1); LIVE.goodRuns = 0; } };
  $('bldBtn').setAttribute('aria-pressed', String(showBuildings));
  $('bldBtn').onclick = () => { showBuildings = !showBuildings; $('bldBtn').setAttribute('aria-pressed', String(showBuildings)); loadBuildings(); };
  $('labelBtn').onclick = () => { showLabels = !showLabels; $('labelBtn').setAttribute('aria-pressed', String(showLabels)); buildMarkers(); };
  $('panelToggle').onclick = () => togglePanel();
  $('shareBtn').onclick = async () => { const url = shareURL(); try { await navigator.clipboard.writeText(url); toast('Link copied. It opens this facility, year and wind.'); } catch (e) { prompt('Copy this link', url); } };
  addEventListener('resize', () => drawChart());
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) || '';
    if (/INPUT|SELECT|TEXTAREA/.test(tag)) return;
    if (e.key === 'o') $('orbitBtn').click();
    else if (e.key === 'r') $('replayBtn').click();
    else if (e.key === 'h') togglePanel();
    else if (e.key === '[' || e.key === ']') { const sp = $('speed'); sp.value = String(clamp(+sp.value * (e.key === ']' ? 1.25 : 0.8), 0.25, 4)); sp.dispatchEvent(new Event('input')); toast(`Speed ${$('speedOut').textContent}`, 900); }
    else if (e.key === 'g') { selectGas(gasId() === 'co2' ? 'no2' : 'co2'); toast(`Showing ${GAS.title}`, 900); }
    else if (e.key === 'j') stepFacility(1);
    else if (e.key === 'k') stepFacility(-1);
    else if (e.key === ',') stepYear(-1);
    else if (e.key === '.') stepYear(1);
    else if (e.key === 'c') { LIVE.pan.clear(); flyToSite(1.4); }
    else if (PAN_KEYS[e.key]) { e.preventDefault(); LIVE.pan.add(e.key); stopOrbit(); }
  });
  document.addEventListener('keyup', e => { LIVE.pan.delete(e.key); });
  addEventListener('blur', () => LIVE.pan.clear());
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
let globeQueue = 0; globe.tileLoadProgressEvent.addEventListener(n => { globeQueue = n; });
window.__ready = (async () => {
  setLoading('Loading the map of Rotterdam', 0.35);
  await setupBase();
  let k = 0, peak = 1;
  while (!globe.tilesLoaded && k < 150) { await sleep(50); k++; peak = Math.max(peak, globeQueue); setLoading(null, 0.35 + 0.6 * Math.min(0.97, 0.7 * (1 - globeQueue / peak) + 0.3 * k / 150)); }
  startLive();
  return true;
})().catch(e => { console.error(e); const el = $('bootError'); el.style.display = 'flex'; el.querySelector('p').textContent = String(e && e.message || e); });
