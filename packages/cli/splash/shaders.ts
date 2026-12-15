// Vertex attributes follow the layout in particles.ts. Time controls assembly and
// dispersal while cycle drives continuous rain, glints and wing motion.
export const fieldVertex = `#version 300 es
precision highp float;
in vec3 pos;
in vec3 shape;
in vec3 rnd;
uniform vec2 screen;
uniform float zoom;
uniform float time;
uniform float cycle;
out vec3 tint;
out float stretch;
out float radius;
out float flare;
const float TAU = 6.283185307;
float bell(float x) { return exp(-x*x); }
void main(){
  float t = cycle/6.4;
  float a = TAU*t;
  vec2 p = pos.xy - vec2(128.,116.);
  float kind = pos.z;
  float k = shape.x, size = shape.y;
  float trail = 0.;
  flare = 0.;
  if(kind > 5.5 && kind<7.5){
    bool rain = kind > 6.5;
    float span = max(screen.y/zoom,420.) + 96.;
    float q = fract(pos.y+t*shape.z);
    p = vec2(pos.x, (q-.5)*span);
    float alpha = smoothstep(0.,.08,q)*smoothstep(0.,.1,1.-q);
    float twinkle = .55+.45*cos(a*5.+rnd.y*TAU);
    if(rain){
      float drops = .49 + .78*pow(.5+.5*cos(a+0.24),3.);
      k *= (.45+.55*twinkle)*drops;
      trail = (rnd.y>.55 ? 6.+rnd.z*27. : 1.+rnd.z*4.);
    }else{
      p.x += 3.*sin(a+rnd.z*TAU);
      k *= (.20+.68*twinkle)*(.45+smoothstep(70.,160.,length(p)));
      if (rnd.y>.82) trail = 1.8+6.*rnd.x;
    }
    tint = mix(vec3(.025,.25,1.),vec3(.16,.92,1.),rnd.y) * k * alpha;
  }else{
    bool text = kind==4.;
    bool face = kind>1.5 && kind<3.5;
    float side = smoothstep(50.,126.,abs(p.x-6.));
    float lane = floor((p.x+128.)/2.96);
    float delay = fract(sin(lane*17.73)*473.93);
    float lock = .54+.0057*pos.y+.36*delay+.43*rnd.x;
    if(face) lock=1.64+.12*rnd.x;
    if(text) lock=1.74+.003*(p.x+70.)+.3*rnd.x;
    float freeAt = 4.77+.0034*pos.y-.34*side+.39*delay+.30*rnd.y;
    if(text) freeAt-=.26;
    if(face) freeAt=5.19+.10*rnd.x;
    float before = max(0.,lock-time), after=max(0.,time-freeAt);
    float speed = 290.+310.*rnd.y;
    float travel = before*(speed*.45+before*speed)-after*(speed*.24+after*speed*1.55);
    float loose = smoothstep(0.,52.,abs(travel));
    float settle = smoothstep(0.,.09,abs(before+after));
    float peak = bell((time-lock)*8.2)+bell((time-freeAt)*8.2);
    float phase = a*2.-side*1.14;
    if(!text){
      p.y += 2.35*sin(phase) + side*(5.8*sin(phase)-3.*cos(phase)) + shape.z*cos(a*2.)*.96;
      p.x += .8*cos(a*2.)*(1.+shape.z)+side*1.3*sin(phase);
    }
    float sweep = bell((cycle-3.22-.006*p.x-.0015*p.y)*6.);
    float shine = pow(max(0.,cos(TAU*rnd.z+a*6.)),18.);
    vec3 ice = vec3(.22,.8,1.);
    vec3 blue = vec3(.025,.28,1.);
    vec3 color = mix(blue,ice,rnd.z*.64+shape.z*.25);
    if(kind<.5) color = mix(vec3(.085,.24,.92),vec3(.38,.91,1.),k*.92);
    if(kind==1.) color=mix(vec3(.024,.39,1.),vec3(.63,1.,1.),rnd.x*rnd.x);
    if(kind==2.) color=vec3(.55,1.,1.);
    if(kind==3.) color=mix(vec3(.43,.99,1.),vec3(.015,.30,1.),clamp((pos.y-86.)*.04,0.,1.));
    if(text) color = vec3(.76,.93,1.);
    color *= k * (1. + (text ? .14 : .46)*shine + sweep*.44);
    color += (text ? .12 : .24)*ice*peak + (text ? .02 : .16)*sweep*ice;
    if(text) color*=.79;
    float gate = max(0.,1.-abs(travel)/(320.+rnd.z*95.));
    float liquid = (rnd.z>.952 ? .9 : rnd.z>.76 ? .32 : .069)*gate;
    tint = mix(color, mix(blue,ice,rnd.x)*liquid,settle);
    size = mix(size*(1.+.25*peak+.12*sweep),.52+.59*rnd.x,settle);
    trail = settle*(rnd.z>.974 ? 9.+rnd.y*24. : rnd.z>.82 ? 2.+5.*rnd.y : .4);
    p.x = mix(p.x,(lane+.5)*2.96-128.,loose*(1.-smoothstep(0.,.18,after)));
    p.x += after*after*88.*(rnd.z-.5)+loose*(rnd.x-.5)*2.2;
    p.y -= travel;
    tint *= smoothstep(0.,.13,time)*smoothstep(0.,.18,6.4-time);
    if(kind==8.) {
      float flash = bell((cycle-1.74-.94*rnd.x)*8.) + bell((cycle-3.22-.006*p.x-.0015*p.y)*7.)
                  + bell((cycle-4.4-.47*rnd.y)*7.);
      size = 16.+12.*rnd.z;
      trail = 0.;
      flare = 1.;
      tint = vec3(.68,1.,1.)*flash*(1.-settle)*.92;
    }
  }
  radius = max(.44, .5*size*zoom);
  if (kind==4. && zoom < 2.) {
    float cover = 1.-smoothstep(1.0,2.,zoom);
    radius += .21*cover;
    tint *= 1.-.55*cover;
  }
  stretch = trail*zoom;
  gl_PointSize = ceil(2.*radius+stretch+2.);
  gl_Position = vec4(p*zoom*vec2(2.,-2.)/screen,0.,1.);
  if(max(tint.r,max(tint.g,tint.b))<.005) gl_Position.x=5.;
}`;

export const dotFragment = `#version 300 es
precision highp float;
in vec3 tint;
in float stretch;
in float radius;
in float flare;
out vec4 frag;
void main(){
  vec2 c = (gl_PointCoord-.5)*ceil(2.*radius+stretch+2.);
  if(flare > .5){
    vec2 d=abs(c)/radius;
    float xy = (exp(-d.x*5.-d.y*30.)+exp(-d.y*7.-d.x*38.));
    frag = vec4(tint*(xy+exp(-length(d)*7.)*.49),1.);
    return;
  }
  c.y -= stretch*.5;
  float tail = max(0.,-c.y)/max(stretch,.001);
  float dist = stretch<.001 ? length(c) : length(vec2(c.x,max(0.,c.y)));
  float alpha = 1.-smoothstep(radius-.62,radius+.47,dist);
  if(stretch>.001) alpha *= (1.-smoothstep(0.,1.,tail))*(.30+.70*exp(-tail*7.));
  frag = vec4(tint*alpha, 1.);
}`;

// Compose a soft glow from the smaller mip levels of the point pass.
export const finishFragment = `#version 300 es
precision highp float;
uniform sampler2D dots;
uniform vec2 screen;
uniform float zoom;
uniform float time;
out vec4 color;
vec3 bloom(vec2 uv, float lod){
  vec2 d = exp2(lod)*.45/screen;
  return .25*(textureLod(dots,uv+d,lod).rgb + textureLod(dots,uv-d,lod).rgb +
     textureLod(dots,uv+d*vec2(1,-1),lod).rgb + textureLod(dots,uv+d*vec2(-1,1),lod).rgb);
}
void main(){
  vec2 uv = gl_FragCoord.xy / screen;
  vec2 p = (gl_FragCoord.xy - .5*screen)/zoom;
  float level = clamp(log2(zoom),-.5,2.8);
  vec3 crisp = textureLod(dots,uv,0.).rgb;
  vec3 local = bloom(uv,1.0+level);
  vec3 glow = bloom(uv,2.95+level);
  vec3 fog = bloom(uv,5.05+level);
  vec3 rgb = crisp*1.13 + vec3(.4,.7,1.)*(local*.62+glow*.60+fog*.64);
  vec2 v = (p-vec2(0.,18.))*vec2(.0057,.0062);
  float halo = exp(-dot(v,v));
  rgb += vec3(.003,.010,.028)+vec3(0.,.028,.067)*halo;
  rgb += (fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583))))-.5)*.009;
  color = vec4(rgb,1.);
}`;
