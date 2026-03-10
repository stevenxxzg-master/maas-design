// Sirenian Dawn by nimitz (twitter: @stormoid)
// https://www.shadertoy.com/view/XsyGWV
// License Creative Commons Attribution-NonCommercial-ShareAlike 3.0 Unported License
//
// Ported from ShaderToy to standalone WebGL2 with ping-pong FBO for temporal AA.

const VERT = `#version 300 es
precision highp float;
in vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }
`

const BUFFER_A_FRAG = `#version 300 es
precision highp float;
precision highp int;

uniform vec3  iResolution;
uniform float iTime;
uniform float iTimeDelta;
uniform vec4  iMouse;
uniform sampler2D iChannel0; // noise texture
uniform sampler2D iChannel1; // previous frame (ping-pong)

out vec4 fragColor;

#define ITR 90
#define FAR 400.
#define time iTime

const vec3 lgt = vec3(-.523, .41, -.747);
mat2 m2 = mat2( 0.80,  0.60, -0.60,  0.80 );

vec3 noised( in vec2 x )
{
    vec2 p = floor(x);
    vec2 f = fract(x);
    vec2 u = f*f*(3.0-2.0*f);
    float a = textureLod(iChannel0,(p+vec2(0.5,0.5))/256.0,0.0).x;
    float b = textureLod(iChannel0,(p+vec2(1.5,0.5))/256.0,0.0).x;
    float c = textureLod(iChannel0,(p+vec2(0.5,1.5))/256.0,0.0).x;
    float d = textureLod(iChannel0,(p+vec2(1.5,1.5))/256.0,0.0).x;
    return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y,
                6.0*f*(1.0-f)*(vec2(b-a,c-a)+(a-b-c+d)*u.yx));
}

float terrain( in vec2 p)
{
    float rz = 0.;
    float z = 1.;
    vec2  d = vec2(0.0);
    float scl = 2.95;
    float zscl = -.4;
    float zz = 5.;
    for( int i=0; i<5; i++ )
    {
        vec3 n = noised(p);
        d += pow(abs(n.yz),vec2(zz));
        d -= smoothstep(-.5,1.5,n.yz);
        zz -= 1.;
        rz += z*n.x/(dot(d,d)+.85);
        z *= zscl;
        zscl *= .8;
        p = m2*p*scl;
    }
    rz /= smoothstep(1.5,-.5,rz)+.75;
    return rz;
}

float map(vec3 p)
{
    return p.y-(terrain(p.zx*0.07))*2.7-1.;
}

float march(in vec3 ro, in vec3 rd, out float itrc)
{
    float t = 0.;
    float d = map(rd*t+ro);
    float precis = 0.0001;
    for (int i=0;i<=ITR;i++)
    {
        if (abs(d) < precis || t > FAR) break;
        precis = t*0.0001;
        float rl = max(t*0.02,1.);
        t += d*rl;
        d = map(rd*t+ro)*0.7;
        itrc++;
    }
    return t;
}

vec3 normal(in vec3 p, in float ds)
{
    vec2 e = vec2(-1., 1.)*0.0005*pow(ds,1.);
    return normalize(e.yxx*map(p + e.yxx) + e.xxy*map(p + e.xxy) +
                     e.xyx*map(p + e.xyx) + e.yyy*map(p + e.yyy) );
}

float noise(in vec2 x){ return texture(iChannel0, x*.01).x; }
float fbm(in vec2 p)
{
    float z=.5;
    float rz = 0.;
    for (float i= 0.;i<3.;i++ )
    {
        rz+= (sin(noise(p)*5.)*0.5+0.5) *z;
        z *= 0.5;
        p = p*2.;
    }
    return rz;
}

float bnoise(in vec2 p){ return fbm(p*3.); }
vec3 bump(in vec3 p, in vec3 n, in float ds)
{
    vec2 e = vec2(0.005*ds,0);
    float n0 = bnoise(p.zx);
    vec3 d = vec3(bnoise(p.zx+e.xy)-n0, 1., bnoise(p.zx+e.yx)-n0)/e.x*0.025;
    d -= n*dot(n,d);
    n = normalize(n-d);
    return n;
}

float curv(in vec3 p, in float w)
{
    vec2 e = vec2(-1., 1.)*w;
    float t1 = map(p + e.yxx), t2 = map(p + e.xxy);
    float t3 = map(p + e.xyx), t4 = map(p + e.yyy);
    return .15/e.y *(t1 + t2 + t3 + t4 - 4. * map(p));
}

vec3 fog(vec3 ro, vec3 rd, vec3 col, float ds)
{
    vec3 pos = ro + rd*ds;
    float mx = (fbm(pos.zx*0.1-time*0.05)-0.5)*.2;
    const float b= 1.;
    float den = 0.3*exp(-ro.y*b)*(1.0-exp( -ds*rd.y*b ))/rd.y;
    float sdt = max(dot(rd, lgt), 0.);
    vec3  fogColor  = mix(vec3(0.10,0.11,0.16)*1.2, vec3(0.25,0.28,0.38)*1.3, pow(sdt,2.0)+mx*0.5);
    return mix( col, fogColor, clamp(den + mx,0.,1.) );
}

float linstep(in float mn, in float mx, in float x){
    return clamp((x - mn)/(mx - mn), 0., 1.);
}

vec3 scatter(vec3 ro, vec3 rd)
{
    float sd= max(dot(lgt, rd)*0.5+0.5,0.);
    float dtp = 13.-(ro + rd*(FAR)).y*3.5;
    float hori = (linstep(-1500., 0.0, dtp) - linstep(11., 500., dtp))*1.;
    hori *= pow(sd,.04);
    vec3 col = vec3(0);
    col += pow(hori, 200.)*vec3(0.75, 0.80, 0.90)*2.5;
    col += pow(hori, 25.)* vec3(0.45, 0.50, 0.60)*.3;
    col += pow(hori, 7.)* vec3(0.35, 0.40, 0.50)*.6;
    return col;
}

vec3 nmzHash33(vec3 q)
{
    uvec3 p = uvec3(ivec3(q));
    p = p*uvec3(374761393U, 1103515245U, 668265263U) + p.zxy + p.yzx;
    p = p.yzx*(p.zxy^(p >> 3U));
    return vec3(p^(p >> 16U))*(1.0/vec3(0xffffffffU));
}

vec3 stars(in vec3 p)
{
    vec3 c = vec3(0.);
    float res = iResolution.x*0.8;
    for (float i=0.;i<3.;i++)
    {
        vec3 q = fract(p*(.15*res))-0.5;
        vec3 id = floor(p*(.15*res));
        vec2 rn = nmzHash33(id).xy;
        float c2 = 1.-smoothstep(0.,.6,length(q));
        c2 *= step(rn.x,.0005+i*i*0.001);
        c += c2*(mix(vec3(0.70,0.72,0.80),vec3(0.88,0.90,0.94),rn.y)*0.25+0.75);
        p *= 1.4;
    }
    return c*c*.7;
}

void main()
{
    vec2 fragCoord = gl_FragCoord.xy;
    vec2 q = fragCoord.xy / iResolution.xy;
    vec2 p = q - 0.5;
    p.x*=iResolution.x/iResolution.y;
    vec2 mo = iMouse.xy / iResolution.xy-.5;
    mo = (mo==vec2(-.5))?mo=vec2(-.2,0.3):mo;
    mo.x *= 1.2;
    mo -= vec2(1.2,-0.1);
    mo.x *= iResolution.x/iResolution.y;
    mo.x += sin(time*0.15)*0.2;

    vec3 ro = vec3(650., sin(time*0.2)*0.25+10.,-time);
    vec3 eye = normalize(vec3(cos(mo.x),-0.5+mo.y,sin(mo.x)));
    vec3 right = normalize(vec3(cos(mo.x+1.5708),0.,sin(mo.x+1.5708)));
    vec3 up = normalize(cross(right, eye));
    vec3 rd = normalize((p.x*right + p.y*up)*1.05 + eye);
    rd.y += abs(p.x*p.x*0.015);
    rd = normalize(rd);

    float count = 0.;
    float rz = march(ro,rd, count);

    vec3 scatt = scatter(ro, rd);
    vec3 bg = stars(rd)*(1.0-clamp(dot(scatt, vec3(1.3)),0.,1.));
    vec3 col = bg;

    vec3 pos = ro+rz*rd;
    vec3 nor= normal( pos, rz );
    if ( rz < FAR )
    {
        nor = bump(pos,nor,rz);
        float amb = clamp( 0.5+0.5*nor.y, 0.0, 1.0 );
        float dif = clamp( dot( nor, lgt ), 0.0, 1.0 );
        float bac = clamp( dot( nor, normalize(vec3(-lgt.x,0.0,-lgt.z))), 0.0, 1.0 );
        float spe = pow(clamp( dot( reflect(rd,nor), lgt ), 0.0, 1.0 ),500.);
        float fre = pow( clamp(1.0+dot(nor,rd),0.0,1.0), 2.0 );
        vec3 brdf = 1.*amb*vec3(0.10,0.11,0.13);
        brdf += bac*vec3(0.05,0.06,0.09);
        brdf += 2.3*dif*vec3(0.40,0.44,0.52);
        col = vec3(0.24,0.26,0.30);
        float crv = curv(pos, 2.)*1.;
        float crv2 = curv(pos, .4)*2.5;
        col += clamp(crv*0.9,-1.,1.)*vec3(0.28,0.32,.42);
        col = col*brdf + col*spe*.1 +.1*fre*col;
        col *= crv*1.+1.;
        col *= crv2*1.+1.;
    }

    col = fog(ro, rd, col, rz);
    col = mix(col,bg,smoothstep(FAR-150., FAR, rz));
    col += scatt;

    col = pow( col, vec3(1.0,0.98,0.96) );
    col = mix(col, smoothstep(0.,1.,col), 0.2);
    col *= pow( 16.0*q.x*q.y*(1.0-q.x)*(1.0-q.y), 0.1)*0.9+0.1;

    vec4 past = texture(iChannel1, q);
    if (count/pow(rz, 0.65) > 3.3) col = mix(col, past.rgb, clamp(0.85-iTimeDelta*7.,0.,1.));

    fragColor = vec4(col, 1.0);
}
`

const IMAGE_FRAG = `#version 300 es
precision highp float;
uniform sampler2D iChannel0;
uniform vec3 iResolution;
out vec4 fragColor;
void main(){
    fragColor = vec4(texture(iChannel0, gl_FragCoord.xy/iResolution.xy).rgb, 1.0);
}
`

function createShader(gl, type, src) {
  const s = gl.createShader(type)
  gl.shaderSource(s, src)
  gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(s)
    gl.deleteShader(s)
    throw new Error(`Shader compile error: ${info}`)
  }
  return s
}

function createProgram(gl, vSrc, fSrc) {
  const vs = createShader(gl, gl.VERTEX_SHADER, vSrc)
  const fs = createShader(gl, gl.FRAGMENT_SHADER, fSrc)
  const prog = gl.createProgram()
  gl.attachShader(prog, vs)
  gl.attachShader(prog, fs)
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(prog)
    gl.deleteProgram(prog)
    throw new Error(`Program link error: ${info}`)
  }
  return prog
}

function createFBO(gl, w, h) {
  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)

  const fbo = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  return { fbo, tex }
}

function makeNoiseTexture(gl) {
  const size = 256
  const data = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const v = Math.random() * 255 | 0
    data[i * 4] = v
    data[i * 4 + 1] = v
    data[i * 4 + 2] = v
    data[i * 4 + 3] = 255
  }
  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, data)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT)
  gl.generateMipmap(gl.TEXTURE_2D)
  return tex
}

export function initShaderBackground(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: false })
  if (!gl) {
    throw new Error('WebGL2 not supported')
  }

  // Check for float rendering support
  const extColorFloat = gl.getExtension('EXT_color_buffer_half_float')
  if (!extColorFloat) {
    gl.getExtension('EXT_color_buffer_float')
  }

  const bufferAProg = createProgram(gl, VERT, BUFFER_A_FRAG)
  const imageProg = createProgram(gl, VERT, IMAGE_FRAG)

  // Full-screen quad
  const quad = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, quad)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)

  const setupAttrib = (prog) => {
    const loc = gl.getAttribLocation(prog, 'aPos')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  }

  const noiseTex = makeNoiseTexture(gl)

  let w = canvas.width
  let h = canvas.height
  let fboA = createFBO(gl, w, h)
  let fboB = createFBO(gl, w, h)

  // Uniform locations for Buffer A
  const bufALocs = {
    iResolution: gl.getUniformLocation(bufferAProg, 'iResolution'),
    iTime: gl.getUniformLocation(bufferAProg, 'iTime'),
    iTimeDelta: gl.getUniformLocation(bufferAProg, 'iTimeDelta'),
    iMouse: gl.getUniformLocation(bufferAProg, 'iMouse'),
    iChannel0: gl.getUniformLocation(bufferAProg, 'iChannel0'),
    iChannel1: gl.getUniformLocation(bufferAProg, 'iChannel1'),
  }

  // Uniform locations for Image pass
  const imgLocs = {
    iResolution: gl.getUniformLocation(imageProg, 'iResolution'),
    iChannel0: gl.getUniformLocation(imageProg, 'iChannel0'),
  }

  const mouse = { x: 0, y: 0, clicked: false }
  let startTime = performance.now() / 1000
  let lastTime = startTime
  let frame = 0

  function resize() {
    const dpr = Math.min(window.devicePixelRatio, 1.5)
    const newW = Math.floor(canvas.clientWidth * dpr)
    const newH = Math.floor(canvas.clientHeight * dpr)
    if (newW !== w || newH !== h) {
      w = newW
      h = newH
      canvas.width = w
      canvas.height = h
      gl.deleteTexture(fboA.tex)
      gl.deleteFramebuffer(fboA.fbo)
      gl.deleteTexture(fboB.tex)
      gl.deleteFramebuffer(fboB.fbo)
      fboA = createFBO(gl, w, h)
      fboB = createFBO(gl, w, h)
    }
  }

  function render() {
    const now = performance.now() / 1000
    const iTime = now - startTime
    const iTimeDelta = now - lastTime
    lastTime = now

    resize()

    gl.bindBuffer(gl.ARRAY_BUFFER, quad)

    // --- Buffer A pass (render to fboA, read fboB as previous frame) ---
    gl.bindFramebuffer(gl.FRAMEBUFFER, fboA.fbo)
    gl.viewport(0, 0, w, h)

    gl.useProgram(bufferAProg)
    setupAttrib(bufferAProg)

    gl.uniform3f(bufALocs.iResolution, w, h, 1)
    gl.uniform1f(bufALocs.iTime, iTime)
    gl.uniform1f(bufALocs.iTimeDelta, iTimeDelta)

    const mx = mouse.clicked ? mouse.x * w : 0
    const my = mouse.clicked ? mouse.y * h : 0
    gl.uniform4f(bufALocs.iMouse, mx, my, mouse.clicked ? mx : 0, mouse.clicked ? my : 0)

    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, noiseTex)
    gl.uniform1i(bufALocs.iChannel0, 0)

    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, fboB.tex)
    gl.uniform1i(bufALocs.iChannel1, 1)

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

    // --- Image pass (render to screen, read fboA) ---
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, w, h)

    gl.useProgram(imageProg)
    setupAttrib(imageProg)

    gl.uniform3f(imgLocs.iResolution, w, h, 1)

    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, fboA.tex)
    gl.uniform1i(imgLocs.iChannel0, 0)

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

    // Swap ping-pong
    const tmp = fboA
    fboA = fboB
    fboB = tmp

    frame++
    return requestAnimationFrame(render)
  }

  function onPointerMove(e) {
    mouse.x = e.clientX / canvas.clientWidth
    mouse.y = 1.0 - e.clientY / canvas.clientHeight
  }
  function onPointerDown() { mouse.clicked = true }
  function onPointerUp() { mouse.clicked = false }

  canvas.addEventListener('pointermove', onPointerMove)
  canvas.addEventListener('pointerdown', onPointerDown)
  canvas.addEventListener('pointerup', onPointerUp)

  const rafId = render()

  return function destroy() {
    cancelAnimationFrame(rafId)
    canvas.removeEventListener('pointermove', onPointerMove)
    canvas.removeEventListener('pointerdown', onPointerDown)
    canvas.removeEventListener('pointerup', onPointerUp)
  }
}
