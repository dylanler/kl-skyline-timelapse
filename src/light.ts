import * as T from 'three'
import {materialsGLSL,mineralMap} from './materials'

const loader = new T.TextureLoader()
const sky = loader.load('/dusk.webp')
const ridges = loader.load('/ridges.png')
sky.wrapS = ridges.wrapS = T.RepeatWrapping
export const light = {
  minerals:{value:mineralMap()},environment:{value:null as T.Texture|null},
  sunProjection:{value:new T.Matrix4()},sunDepth:{value:null as T.DepthTexture|null},
  sky: {value:sky}, ridges: {value:ridges}, year: {value:2024}, time: {value:0},
  storm: {value:0}, night: {value:0}, plan: {value:0},
}

export const atmosphere = `
uniform sampler2D sky, ridges, minerals;
uniform float year, time, storm, night, plan;
const vec3 sun=vec3(.285,.071,-.956);
vec3 radiance(vec3 c){
  c=max(c,vec3(0.));
  return c*c*(.62+.32*c*c);
}
float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
vec2 skyUV(vec3 d){
 float a=atan(d.x,-d.z);
 return vec2(.55+(a+.26*d.x)*.15915 + .002*sin(time*.046),clamp(asin(d.y)*1.92/1.5708,.002,.995));
}
vec3 haze(vec3 d){
 float q=pow(max(0.,dot(d,sun)),6.);
 vec3 c=mix(vec3(.56,.47,.60),vec3(1.,.633,.41),q);
 c=mix(c,mix(vec3(.21,.26,.45),vec3(.73,.42,.52),q),storm);
 return mix(c,vec3(.165,.26,.397),night);
}
float line(float x, float w){
 float b=max(fwidth(x)*.5,.001);
 return 1.-smoothstep(w-b,w+b,abs(fract(x+.5)-.5));
}
`
export function backdrop(scene:T.Scene,capture=false) {
  const m=new T.ShaderMaterial({
    uniforms:capture?{...light,storm:{value:0},night:{value:0},plan:{value:0}}:light,
    defines:capture?{PROBE:1}:{},side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 dir;
      void main(){
        dir=position;
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=clip.xyww;
      }`,
    fragmentShader:atmosphere+`
    varying vec3 dir;
    void main(){
      vec3 d=normalize(dir);
      vec2 uv=skyUV(d);
      vec3 photo=texture2D(sky,uv).rgb;
      float s=distance(d,sun);
      float h=1.-smoothstep(-.02,.35,d.y);
      float v=dot(photo,vec3(.36,.49,.15));
      float sunDisk=1.-smoothstep(.014,.015,s);
      vec3 c=photo*vec3(1.,.912,.96);
      float blue=smoothstep(.06,.36,d.y)*(1.-smoothstep(.39,.86,v));
      c=mix(c,c*vec3(.48,.72,1.16)+vec3(.01,.045,.08),blue);
      c+=vec3(.078,.043,.002)*smoothstep(.46,.94,v)*(1.-blue);
      c+=vec3(.13,.055,.008)*exp(-s*8.)+vec3(.2,.072,.026)*exp(-s*25.);
      c=mix(c,vec3(1.6,1.36,1.1),sunDisk);
      vec3 twilight=mix(vec3(.052,.108,.245),vec3(.52,.592,.84),v*v)+vec3(.15,.05,.04)*h;
      twilight+=vec3(.4,.16,.08)*exp(-s*6.)*v;
      c=mix(c,twilight,storm);
      vec2 p=uv*vec2(2300.,1050.);
      float star=hash(floor(p));
      float glint=smoothstep(.93,1.,star)*(1.-smoothstep(.025,.23,length(fract(p)-.5)));
      vec3 midnight=vec3(.012,.035,.109)+vec3(.075,.129,.229)*v*v+vec3(.046,.085,.169)*h;
      midnight+=glint*vec3(.69,.78,1.)*(.62+.3*sin(star*832.+time*1.5));
      midnight+=vec3(.7,.83,1.)*(exp(-s*22.)*.34+(1.-smoothstep(.011,.012,s))*1.3);
      c=mix(c,midnight,night);
      float az=atan(d.x,-d.z)*.15915;
      vec3 layers=texture2D(ridges,vec2(.46+az,.47+d.y*4.)).rgb;
      float foothills=texture2D(ridges,vec2(.12+az,.62+d.y*5.)).r;
      vec3 fog=haze(d);
      c=mix(c,fog,.38*(1.-smoothstep(-.01,.06,d.y)));
      c=mix(c,fog*.91+vec3(.045,.025,.044),layers.r*.69);
      c=mix(c,fog*.85+vec3(.005,.01,.037),layers.g*.72);
      c=mix(c,fog*.73+vec3(.017,.017,.058),layers.b*.78);
      c=mix(c,fog*.67+vec3(.009,.006,.035),foothills*.63);
      c=mix(c,fog*.84,1.-smoothstep(-.016,.033,d.y));
      float vapor=texture2D(minerals,vec2(az*7.+time*.0004,d.y*3.7)).r;
      float rays=texture2D(minerals,vec2(atan(d.y-sun.y,d.x-sun.x)*.035,.23+time*.0003)).r;
      c+=vec3(1.,.49,.21)*(rays-.58)*.41*exp(-s*4.2)*smoothstep(.01,.06,s)*(1.-night-storm);
      c+=vec3(.76,.58,.56)*(vapor-.58)*exp(-abs(d.y+.014)*13.)*.39*(1.-night);
      // A thin layer of humid air catches the last light above the ridges.
      c+=vec3(.128,.075,.018)*exp(-s*6.8)*(1.-storm-night);
      c=mix(c,fog*.84,1.-smoothstep(-.019,.014,d.y));
      c+=vec3(.39,.14,.014)*exp(-s*19.)*(1.-storm-night);
      #ifdef PROBE
      float block=floor(az*156.);
      float wall=.015+.137*hash(vec2(block,8.));
      vec3 concrete=vec3(.13,.195,.28)*(.22+.72*hash(vec2(block,1.)));
      float lamp=step(.92,hash(floor(vec2(az*1450.,d.y*124.))));
      c=mix(c,concrete+lamp*vec3(.98,.54,.21),1.-smoothstep(wall-.004,wall,d.y));
      c*=.25+.75*smoothstep(-.47,-.06,d.y);
      #endif
      float grid=max(line(atan(d.x,-d.z)*24.,.009),line(d.y*24.,.009));
      c=mix(c,vec3(.015,.07,.14)+vec3(.03,.095,.13)*(h+grid*.44),plan);
      gl_FragColor=vec4(radiance(c),1.);
    }`
  })
  const dome=new T.Mesh(new T.SphereGeometry(1,40,24),m)
  dome.frustumCulled=false
  dome.renderOrder=100
  scene.add(dome)
}

const vertexShader=`
attribute vec3 tint, flags;
uniform float year,cutoff,time;
varying vec3 base,world,fx;
varying vec2 coord;
void main(){
  vec3 pos=position;
  if(flags.z>1.){
    if(year<=flags.z){
      gl_Position=vec4(0.,0.,2.,1.);
      return;
    }
    pos.y*=smoothstep(flags.z,flags.z+1.1,year);
  }
  #ifndef CLIP_STAGE
  pos.y=min(pos.y,cutoff);
  #endif
  if(flags.x==12.){
    float swing=sin(time*1.59+flags.y)*max(0.,4.9-pos.y);
    pos.x+=.14*swing;pos.z+=.073*swing;
  }
  if(flags.x==9.){
    pos.x+=.37*sin(time*1.61+pos.y*.18+pos.z*.31)*sin(pos.x*.088+time*.5);
  }
  vec4 p=modelMatrix*vec4(pos,1.);
  world=p.xyz; coord=uv; base=tint; fx=vec3(flags.xy,position.y);
  gl_Position=projectionMatrix*viewMatrix*p;
}`

// The facade palette is authored in perceptual colour. Convert the diffuse
// contribution before adding specular and emissive radiance. Use a stable light
// and blind pattern so going back in time always produces the same building.
const fragmentShader=atmosphere+materialsGLSL+`
varying vec3 base,world,fx;
varying vec2 coord;
uniform float landmark, occupied, cutoff;
#ifdef GROUND
uniform sampler2D contact;
#endif
// Coverage of a periodic mullion, integrated over one pixel. Thin lines
// converge to their average coverage as a floor recedes into the distance.
float mullion(float x,float halfWidth){
  float dx=max(.001,fwidth(x));
  vec2 edges=x+halfWidth+vec2(-.5,.5)*dx;
  vec2 area=floor(edges)*(2.*halfWidth)+min(fract(edges),2.*halfWidth);
  return sat((area.y-area.x)/dx);
}

vec3 emission=vec3(0.);
float direct=1.;
float roughness=.3;

#ifdef ARCHITECTURE
vec3 curtainWall(bool twins,vec3 n,vec3 d,vec3 r,float dark,float glow){
  float pitch=twins?1.68:1.96;
  float storey=twins?4.1:4.39;
  vec2 uv=coord/vec2(pitch,storey);
  float cosV=sat(dot(n,-d));
  float fresnel=.052+.948*pow(1.-cosV,5.);
  float facing=.5+.5*n.x;
  float height=sat(world.y/490.);
  float pane=hash(floor(uv)+fx.y);
  float level=hash(vec2(floor(uv.y),fx.y));

  // Intersect the view ray with the rear of a recessed office. Clip the
  // ray against the actual floor and ceiling before placing the lights.
  vec3 tangent=normalize(vec3(-n.z,0.,n.x)+vec3(.0001,0.,0.));
  vec2 travel=vec2(dot(d,tangent)/pitch,d.y/storey)*(3.4/max(.3,cosV));
  vec2 rear=uv+travel;
  float ceiling=fract(uv.y)+travel.y;
  float floorMask=smoothstep(-.06,.1,ceiling)*(1.-smoothstep(.85,1.05,ceiling));
  float divider=mullion(rear.x/3.,.046);
  float suite=hash(vec2(floor(rear.x/3.),floor(uv.y))+fx.y*27.);
  float blind=smoothstep(.04,.19,min(fract(uv.y),1.-fract(uv.y)));
  float lights=smoothstep(.67,.83,suite*.62+level*.27+pane*.11+glow*.09+(twins?.058:.008));
  vec3 lamp=mix(vec3(1.,.51,.19),vec3(1.,.84,.57),level);
  if(suite>.93)lamp=vec3(.69,.86,1.);
  float interior=lights*occupied*(.32+.68*floorMask)*(1.-.53*divider)*(.36+.64*blind);
  vec3 office=lamp*interior*(.52+glow*.26)*(.67+.38*pane);
  emission+=lamp*lamp*pow(interior,2.)*(.35+glow*.52);

  // Low-roughness dielectric. Use the same environment as the sky dome,
  // with small changes in panel tilt and a darker reflected city below it.
  vec2 env=skyUV(r);
  env.y=clamp(.075+abs(r.y)*1.24+.095*height+.011*(pane-.5),.01,.96);
  vec3 skyLight=texture2D(sky,env,-.7).rgb;
  vec3 reflected=mix(skyLight,vec3(.22,.36,.61)*skyLight,storm);
  reflected=mix(reflected,vec3(.085,.16,.3)*(.65+skyLight),night);
  float horizon=smoothstep(-.21,.14,r.y+.12*height);
  float fold=sat(.46+.41*n.x+4.2*n.y);
  vec3 tint=mix(vec3(.019,.099,.18),vec3(.27,.64,.83),fold);
  vec3 glass=tint*(.57+.63*height)*(.72+.36*horizon)*(1.-.68*dark);
  vec3 reflectedRay=normalize(r+vec3(.0,.18*height+.026*pane,.0));
  vec3 envLight=probe(reflectedRay,.09+.095*roughness);
  emission+=envLight*(.091+.74*fresnel)*(twins?.34:.52);
  float reflection=.12+.36*fold+.3*horizon;
  glass=mix(glass,reflected*vec3(.75,.88,1.),sat(reflection*(.5+fresnel)));
  glass*=.86+.09*level+.075*pane;
  glass*=.79+.21*floorMask;
  // GGX distribution and Schlick masking for the small solar highlight.
  vec3 halfVec=normalize(sun-d);
  float cosL=sat(dot(sun,n)),nh=sat(dot(n,halfVec));
  float a2=twins?.014:.0064;
  float denom=1.+(a2-1.)*nh*nh;
  float spec=a2/(3.14159*denom*denom);
  float visibility=cosL/((cosL*.8+.2)*(cosV*.8+.2));
  vec3 gold=vec3(1.,.592,.257)*(1.-dark)*direct;
  glass+=gold*(.13*fresnel*spec*visibility+.17*pow(facing,5.)+.22*pow(sat(dot(r,sun)),18.));
  emission+=gold*microfacet(n,-d,keyDir,.24+.16*roughness,vec3(.086))*2.1;
  float slat=mullion(uv.x,twins?.07:.047);
  float slab=mullion(uv.y,twins?.115:.045);
  vec3 silver=mix(vec3(.26,.39,.51),vec3(.74,.85,.94),facing);
  silver+=vec3(.24,.34,.43)*glow;
  silver+=gold*(.37*cosL+.23*pow(sat(dot(r,sun)),9.));
  silver*=1.-.39*dark;
  glass+=office*(twins?.94:.69)*(1.-fresnel);
  if(!twins){
    // East-facing folds catch broad bands of gold between shaded facets.
    float sunward=smoothstep(.36,.98,n.x+.21*n.z);
    glass+=gold*sunward*(.11+.47*fold);
    glass*=vec3(.56,.88,1.11)*(.65+.47*fold);
    glass+=vec3(.03,.105,.15)*smoothstep(.08,.37,fold);
  }
  if(twins){
    // Horizontal sunshades, paired steel fascias and recessed glazing.
    float shade=mullion(uv.y+.18,.065);
    glass=glass*(.49-.22*shade)*vec3(.77,.95,1.17)+office*vec3(.41,.29,.17);
    // The fluted steel alternates reflected sky and a narrow sunset rim.
    silver+=gold*smoothstep(.51,1.,n.x)*vec3(.62,.38,.16);
    silver*=.72+.41*pow(.5+.5*cos(n.x*8.+.1),2.);
    emission*=1.-.62*max(slat,slab);
    // Fine diagonal joints are recessed behind the horizontal sunshades.
    vec2 bay=uv/vec2(4.,2.);
    float joint=max(mullion(bay.x+bay.y,.013),mullion(bay.x-bay.y,.013));
    glass=mix(glass,silver,.25*slat+.12*joint);
    glass=mix(glass,silver,slab);
    glass+=silver*.34*mullion(uv.y-.205,.044);
  }else if(fx.x>10.5){
    glass*=vec3(.52,.7,.85)*(1.-.35*slab);
    glass=mix(glass,silver,.35*slat);
  }else{
    // Secondary diagonal joints sit inside the main folded steel frame.
    vec2 grid=coord/vec2(11.76,21.95);
    float diagonal=max(mullion(grid.x+grid.y,.014),mullion(grid.x-grid.y,.014));
    glass*=1.-.34*slab-.16*slat;
    glass=mix(glass,silver,.14*slat+.38*diagonal);
    glass+=vec3(.054,.156,.23)*glow*(.22+fold);
  }
  return glass;
}
#endif
vec3 blueprint(vec3 n,int kind,float dist){
  float grid=max(line(world.x/32.,.009),line(world.z/32.,.009));
  vec3 ink=vec3(.028,.096,.158)+vec3(.019,.065,.104)*abs(n.y);
  if(kind==1||kind==2||kind==4)ink+=vec3(.05,.25,.3)*max(line(coord.y/4.,.044),line(coord.x/4.,.038));
  if(world.y<.55) ink+=grid*vec3(.05,.19,.26);
  ink+=vec3(.04,.21,.26)*max(0.,dot(n,keyDir));
  return mix(ink,vec3(.048,.148,.245),smoothstep(770.,5000.,dist));
}
void main(){
  #ifdef CLIP_STAGE
  // Clip sloping facades at the active floor instead of flattening every
  // future slab and diagonal onto a single, flickering plane.
  // Allow a millimetre for interpolation error on horizontal roof faces.
  if(fx.z>cutoff+.001)discard;
  #endif
  vec3 view=world-cameraPosition;
  float dist=length(view);
  vec3 d=view/dist;
  vec3 n=normalize(cross(dFdx(world),dFdy(world)));
  int kind=int(fx.x+.5);
  #ifdef GROUND
    if(year>=1993.25&&year<1994.23&&length(vec2(abs(world.x+23.)-54.,world.z-178.))<43.52)discard;
    if(year>=1991.75&&year<1994.335&&distance(world.xz,vec2(-321.,-161.))<44.34)discard;
    if(year>=2014.&&year<2016.18&&distance(world.xz,vec2(339.,-701.))<71.92)discard;
  #endif
  if(plan>=.999){
    gl_FragColor=vec4(radiance(blueprint(n,kind,dist)),1.);
    return;
  }
  #if !defined(CANOPY)
  vec2 mapUV=abs(n.y)>.65?world.xz:vec2(world.x*n.z-world.z*n.x,world.y);
  vec4 texel=texture2D(minerals,mapUV/(kind==3?vec2(6.,2.):vec2(13.)));
  float grain=texel.r-.59;
  roughness=texel.a;
  if(kind!=9){
    float bump=kind==0||kind==7||kind==10?.35:kind==3?.087:.015;
    n=surfaceNormal(n,(texel.gb-.5)*bump);
  }
  #endif
  vec3 r=reflect(d,n);
  #ifdef RESIDENTIAL
  if(dist<2600.)direct=visibility(world,n);
  #else
  if(kind!=5&&kind!=6&&kind!=8&&dist<3400.)direct=visibility(world,n);
  #endif
  float warm=1.-night-storm*.84;
  float dark=night+storm*.64;
  float ndl=dot(n,keyDir);
  float sunlit=max(ndl,0.)*direct;
  float key=pow(max(0.,dot(r,sun)),14.);
  float seed=fx.y;
  float alt=sat(world.y/175.);
  float glow=night+storm*.5;
  vec3 keyColor=mix(vec3(1.,.64,.32),vec3(.31,.54,.94),dark);
  vec3 ambient=mix(vec3(.46,.553,.676),vec3(.187,.304,.449),dark);
  ambient*=.75+.25*direct;
  vec3 sunPower=vec3(1.,.465,.178)*direct*max(0.,1.-night-.83*storm);
  vec3 c=base*(ambient*(.83+.3*n.y+.13*n.x)+keyColor*sunlit*(1.08-.65*dark));
  #if !defined(CANOPY) && !defined(STREET)
  if(kind==0||kind==7||kind==10){
    float matRough=clamp(.45+.47*roughness-.34*storm,.18,.94);
    vec3 f0=vec3(mix(.042,.095,storm));
    float edge=pow(1.-sat(dot(n,-d)),5.);
    c*=1.+grain*.48;
    emission+=sunPower*microfacet(n,-d,keyDir,matRough,f0)*1.7;
    #ifdef RESIDENTIAL
    emission+=vec3(.025,.038,.061)*(.33+storm)*(.32+edge);
    #else
    emission+=probe(r,matRough)*(f0+edge*.26)*(.32+.75*storm);
    #endif
  }
  #endif
  #ifdef ARCHITECTURE
  if(kind==2||kind==4||kind==11)c=curtainWall(kind==2,n,d,r,dark,glow);
  #elif !defined(CANOPY) && !defined(STREET) && !defined(GROUND)
  if(kind==1){
    float variant=fract(seed*13.17);
    vec2 uv=coord/vec2(mix(2.,4.,variant),3.65);
    vec2 cell=floor(uv);
    float rnd=hash(cell+vec2(seed*22.,seed));
    float suite=hash(vec2(floor(uv.x*.28),cell.y)+seed);
    float band=hash(vec2(cell.y,seed));
    float facing=sat(.5+.5*n.x);
    float elev=sat(.25+world.y/520.);
    vec3 reflection=texture2D(sky,vec2(skyUV(r).x,.09+.67*elev+.12*r.y)).rgb;
    vec3 cool=mix(vec3(.035,.102,.17),vec3(.34,.57,.71),facing*elev);
    vec3 pane=cool+reflection*.13+keyColor*(pow(facing,6.)*.53+key*.57)*warm;
    float style=fract(seed*2.7);
    vec3 concrete=c*(.69+.22*band);
    pane=(pane*base*1.13+vec3(.009,.008,.018))*(1.-dark*.76);
    float slat=mullion(uv.x,.067);
    float wall=max(mullion(uv.y,.115),slat);
    if(style<.26)wall=max(mullion(uv.x,.18),mullion(uv.y,.21));
    else if(style<.45)wall=max(mullion(uv.x*.25,.071),mullion(uv.y,.09));
    else if(style<.7)wall=max(mullion(uv.y,.19),slat*.38);
    else wall*=.35;
    if(style<.5)wall=max(wall,mullion(uv.x*.2,.078));
    pane=mix(pane,concrete,wall)+keyColor*warm*key*base*.35;
    pane*=.68+.32*smoothstep(0.,70.,world.y);
    float chance=.135+fract(seed*31.)*.205;
    float lit=step(1.-chance,.51*rnd+.55*suite+.28*band-.07+glow*.096);
    float blind=1.-.74*step(.84,fract(uv.y)+rnd*.11);
    vec3 lamp=mix(vec3(1.,.51,.17),vec3(1.,.9,.64),suite);
    if(band<.29||suite<.14)lamp=vec3(.57,.83,1.);
    float strength=(.62+.51*rnd)*(.76+.29*glow)*(variant<.14?.13:.98);
    // Average distant lit windows to avoid single-pixel sparkles on orbit.
    float coverage=smoothstep(.48,1.6,max(fwidth(uv.y),fwidth(uv.x)*.62));
    float lightMask=mix(lit*blind,.33*chance,coverage);
    c=mix(pane*(.8+.11*rnd+.1*band),lamp*strength,(1.-wall)*(1.-.76*slat)*lightMask);
    c*=vec3(.82,.94,1.04)*(.91+.09*direct+.35*grain);
    c+=vec3(.056,.096,.15)*glow*(.76+.34*elev);
    float windowLight=(1.-wall)*(1.-.76*slat)*lightMask;
    emission+=lamp*lamp*strength*strength*windowLight*(.41+glow*.63);
    float edge=pow(1.-sat(dot(n,-d)),5.);
    // Neighbourhood glass uses the cloud map directly. Mips provide a
    // filtered environment at the subpixel footprints of distant windows.
    emission+=(1.-wall)*radiance(reflection)*(.064+.42*edge)*(.95-.83*dark);
    if(variant>.90)emission+=mullion(uv.x/6.,.026)*vec3(1.,.5,.145)*1.24;
  }
  #endif
  if(kind==5){
    c=base*.8;
    emission=base*base*base*(2.1+glow*1.8);
  }
  #if !defined(RESIDENTIAL) && !defined(CANOPY) && !defined(STREET) && !defined(GROUND)
  if(kind==3){
    float rough=.137+.21*roughness;
    float brush=.5+.5*cos(n.x*11.+.76);
    float silver=pow(brush,3.);
    c=base*(ambient*.76+vec3(.35,.41,.53)*silver+keyColor*(sunlit*.92+key*.54));
    c+=vec3(.21,.36,.51)*glow*(.54+.55*silver);
    c*=1.+grain*.47;
    vec3 env=probe(normalize(r+vec3(0.,.24*alt,0.)),rough);
    emission+=env*base*(.21+.27*silver);
    emission+=sunPower*microfacet(n,-d,keyDir,rough,base*.73)*1.24;
    emission+=vec3(.86,.38,.083)*warm*smoothstep(.55,1.,n.x)*(.47+.73*silver);
    #ifdef ARCHITECTURE
      float rim=smoothstep(.7,1.,brush)*(.4+.65*alt);
      emission+=vec3(.44,.79,1.15)*rim*(.23+.54*glow);
    #endif
  }
  if(kind==6){
    c=base*(.46+.34*occupied);
    emission=base*base*base*occupied*(.81+glow*.92);
  }
  if(kind==12){
    c=base*.65;
    emission=base*base*(3.4+.53*sin(time*3.+seed));
  }
  if(kind==7){
    float rib=mullion(coord.x*.71,.1);
    c*=.9-.39*rib;
    c+=vec3(.11,.33,.72)*glow*(.6+.4*cos(coord.x*2.25));
    float flood=pow(.5+.5*cos(coord.x*1.01),2.);
    emission+=mix(vec3(1.,.49,.12),vec3(.33,.33,1.),glow)*(.1+.32*glow)*flood*alt;
  }
  #endif
  #ifdef STREET
  if(kind==8){
    float lane=coord.y;
    float x=coord.x*.058+sign(lane)*time*.86;
    float k=hash(vec2(floor(x),floor(seed+lane)));
    c=vec3(.093,.095,.121)+line(lane,.05)*.15;
    vec3 lights=lane<0.?vec3(1.,.25,.023):vec3(1.,.81,.5);
    float track=1.-smoothstep(.2,.55,abs(abs(lane)-1.));
    float car=step(.54,k)*mullion(x,.182);
    c+=lights*track*(.18+.62*car);
    emission+=lights*track*car*(2.+1.5*glow);
    emission+=probe(r,.56-.34*storm)*(.08+storm*.47);
    c+=vec3(.72,.36,.1)*smoothstep(1.82,1.96,abs(lane));
  }
  #endif
  #if defined(CANOPY) || defined(ARCHITECTURE)
  if(kind==9){
    vec2 canopy=world.xz+world.y*vec2(.48,-.73);
    float leaf=hash(floor(canopy*1.5))*.52+hash(floor(canopy*.4))*.48;
    float edge=sat(.36+.61*n.y+.42*n.x);
    c=base*vec3(.66,.79,.89)*(.55+.63*edge)*(.58+.72*leaf)*(1.-dark*.49)*(.72+.28*direct);
    float crown=texture2D(minerals,canopy/19.).r;
    c+=vec3(.41,.186,.036)*warm*(.16+.84*sunlit)*(.37+leaf)*crown;
    c*=.34+crown*1.09;
    c+=vec3(.042,.067,.098)*(.58+leaf);
  }
  #endif
  #ifdef GROUND
  if(kind==10){
    float limit=max(abs(world.x),abs(world.z));
    float ao=mix(texture2D(contact,world.xz/2048.+.5).r,1.,smoothstep(945.,1024.,limit));
    c+=vec3(.12,.103,.085)*(.55+.45*direct)*(1.-.62*dark);
    c*=.42+.58*ao;
    emission*=.26+.74*ao;
    vec2 grid=world.xz/6.;
    c+=vec3(.017,.021,.02)*hash(floor(grid))-vec3(.015)*max(line(grid.x,.013),line(grid.y,.013));
    // Sidewalks, paved verges and spill from the street lamps.
    vec2 block=abs(mod(world.xz+vec2(72.,0.),144.)-72.);
    float edge=min(block.x,block.y);
    float street=max(smoothstep(150.,220.,distance(world.xz,vec2(-23.,219.))),.12);
    c+=vec3(.132,.118,.105)*street*(1.-smoothstep(8.,12.,edge));
    vec2 bulb=mod(world.xz+36.,72.)-36.;
    float pool=exp(-dot(bulb,bulb)*.0048);
    emission+=vec3(.39,.146,.035)*pool*street*(.55+glow)*ao;
    c*=.91+.14*texture2D(minerals,world.xz/108.).r;
  }
  #endif
  if(kind!=5&&kind!=6&&kind!=8&&kind!=9) c*=.69+.31*smoothstep(-21.,100.,world.y);
  float fogDistance=max(0.,dist-(landmark>.5?960.:510.));
  float fog=1.-exp(-fogDistance*(landmark>.5?.00013:.000375)*(.87+.39*(1.-alt)));
  if(landmark>.5)fog=mix(fog,1.,.14*(1.-alt)*smoothstep(500.,1600.,dist));
  if(kind==9)fog*=.85;
  fog*=1.-.18*night*(1.-smoothstep(2800.,5300.,dist));
  float humid=texture2D(minerals,world.xz/1120.+time*vec2(.002,.0007)).r;
  fog*=.85+storm*.30+.53*(humid-.46)*(1.-alt);
  fog=sat(fog+.09*(1.-alt)*smoothstep(370.,2200.,dist));
  vec3 air=haze(d)*(1.-.16*smoothstep(2800.,5500.,dist));
  c=mix(c,air,fog);
  emission*=pow(1.-fog,landmark>.5?1.1:2.65);
  float flare=pow(max(0.,dot(sun,d)),35.)*.135;
  c+=vec3(1.,.5,.17)*warm*flare*(.22+fog)* (1.-smoothstep(2050.,4000.,dist));
  c=mix(c,haze(d)*.84,smoothstep(6300.,10400.,dist));
  if(plan>.001){
    c=mix(c,blueprint(n,kind,dist),plan);
  }
  gl_FragColor=vec4(radiance(c)+emission*(1.-plan),1.);
}`

export function surface(landmark=false){
  return new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,
    defines:landmark?{ARCHITECTURE:1}:{},
    uniforms:{...light, landmark:{value:+landmark},occupied:{value:1},cutoff:{value:9999}}})
}
// Only terrain has holes for excavations. Keep discard out of the other
// programs so occluded buildings can be rejected by the depth test.
export const groundMat=surface()
groundMat.defines.GROUND=1
export const cityMat=surface()
export const roadMat=surface()
roadMat.defines.STREET=1
export const foliageMat=surface(true)
foliageMat.defines={CANOPY:1}
export const residential=surface()
residential.defines.RESIDENTIAL=1
// The batched footprint loops are clockwise when viewed from the outside.
residential.side=T.BackSide
export const archMat=surface(true)
export function wireOverlay(original:T.ShaderMaterial){
  return new T.ShaderMaterial({
    vertexShader,uniforms:{...original.uniforms},defines:{...original.defines},
    side:T.DoubleSide,wireframe:true,transparent:true,forceSinglePass:true,
    depthWrite:false,depthTest:false,
    fragmentShader:`
      uniform float plan,cutoff;
      varying vec3 fx;
      void main(){
        #ifdef CLIP_STAGE
        if(fx.z>cutoff+.001)discard;
        #endif
        float opacity=fx.x==4. ? .22 : (fx.x==2.||fx.x==11. ? .045 : .009);
        gl_FragColor=vec4(.075,.76,1.27,opacity*plan);
      }`
  })
}
