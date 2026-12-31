// Skies 404: small satellites circling a turning Earth, looking for a lost signal. The globe, stars and satellites are
// one fragment shader on a full-screen triangle; the orbits are worked out here. Maps are NASA Earth Observatory imagery:
// Blue Marble (July 2004 surface and 2002 clouds) and Black Marble (2012 city lights).
import { loadImage, startScene } from './scene';
import day from '../../assets/skies/earth-day.webp?url';
import night from '../../assets/skies/earth-night.webp?url';
import clouds from '../../assets/skies/earth-clouds.webp?url';

const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAGMENT = `
precision highp float;
uniform sampler2D dayMap,nightMap,cloudMap;
uniform float t,radius,unit;
uniform vec2 center;
// Each satellite: position in canvas pixels and heading.
uniform vec3 sats[COUNT];
float hash(vec2 v){return fract(sin(dot(v,vec2(12.9898,78.233)))*43758.5453);}
vec2 uv(vec3 v,float shift){return vec2(fract(atan(v.x,v.z)/6.28318+shift),.5-asin(clamp(v.y,-1.,1.))/3.14159);}
void main(){
  vec2 q=(gl_FragCoord.xy-center)/radius;
  float r=length(q);
  // Off to the right and low, so the day–night line crosses the visible cap: city lights on the left, day on the right.
  vec3 sun=normalize(vec3(.85,.3,.38));
  vec2 cell=floor(gl_FragCoord.xy/2.);
  float star=step(.998,hash(cell))*hash(cell+1.)*(.75+.25*sin(t*1.5+hash(cell+2.)*6.28));
  vec3 col=vec3(.008,.015,.04)+star;
  if(r<1.){
    vec3 n=vec3(q,sqrt(1.-r*r));
    // Tip the globe so the northern half faces us.
    vec3 v=vec3(n.x,n.y*.85-n.z*.527,n.y*.527+n.z*.85);
    float l=dot(n,sun);
    float light=smoothstep(-.12,.3,l);
    float spin=.27+t*.006;
    float cloud=texture2D(cloudMap,uv(v,.27+t*.0075)).r;
    vec3 lit=mix(texture2D(dayMap,uv(v,spin)).rgb*1.15,vec3(1.),cloud*.85)*(.12+1.05*max(l,0.));
    vec3 dark=texture2D(nightMap,uv(v,spin)).rgb*1.25*(1.-cloud*.7);
    col=mix(dark,lit,light)+vec3(.25,.5,1.)*pow(1.-n.z,2.5)*(.15+.8*light);
  }else{
    col+=vec3(.25,.55,1.)*exp(-(r-1.)*60.)*smoothstep(-.4,.6,dot(vec3(q/r,0.),sun));
  }
  for(int i=0;i<COUNT;i++){
    vec2 d=(gl_FragCoord.xy-sats[i].xy)/(unit*1.2);
    if(dot(d,d)>100.)continue;
    float c=cos(sats[i].z),s=sin(sats[i].z);
    vec2 p=abs(vec2(c*d.x+s*d.y,c*d.y-s*d.x));
    float body=1.-smoothstep(1.,2.,max(p.x,p.y));
    float panels=(1.-smoothstep(.6,1.4,p.y))*step(2.5,p.x)*(1.-smoothstep(5.5,6.5,p.x));
    col=mix(col,vec3(.8,.84,.92),body*.85+panels*.5);
  }
  gl_FragColor=vec4(col,1.);
}`;

const COUNT = 36;

// Circles around the Earth's center, in Earth radii, each in its own plane: flat, diagonal or up over the poles.
// `a` and `b` span the plane (x right, y up, z toward us), `speed` is in radians a second.
const ORBITS = Array.from({ length: COUNT }, (_, i) => {
  // Spread evenly but unrepetitively, and the same on every visit.
  const at = (k: number) => (i * k) % 1;
  // The plane's normal. Its height stays under 0.75, or the orbit would never climb into view.
  const ny = at(0.618) * 0.75;
  const around = i * 2.4;
  const nx = Math.cos(around) * Math.sqrt(1 - ny * ny);
  const nz = Math.sin(around) * Math.sqrt(1 - ny * ny);
  const flat = Math.hypot(nx, nz);
  const a = [nz / flat, 0, -nx / flat];
  return {
    a,
    // normal × a, which points at the orbit's highest point.
    b: [ny * a[2], nz * a[0] - nx * a[2], -ny * a[0]],
    far: 1.04 + at(0.414) * 0.4,
    speed: (i % 2 ? -1 : 1) * (0.035 + at(0.236) * 0.04),
    start: at(0.732) * Math.PI * 2,
  };
});

startScene('satellite', 8, async (canvas, stage) => {
  const gl = canvas.getContext('webgl');
  if (!gl) throw new Error('No WebGL');

  const images = await Promise.all([day, night, clouds].map(loadImage));

  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT.replaceAll('COUNT', String(COUNT))],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'Shader');
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const limit = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
  ['dayMap', 'nightMap', 'cloudMap'].forEach((name, unit) => {
    let source: TexImageSource = images[unit];
    if (images[unit].width > limit) {
      const small = Object.assign(document.createElement('canvas'), { width: limit, height: limit / 2 });
      small.getContext('2d')!.drawImage(images[unit], 0, 0, small.width, small.height);
      source = small;
    }
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
    for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
    for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
    gl.uniform1i(uniform(name), unit);
  });

  stage.innerHTML = '<p class="signal"><span>404</span> Signal lost</p>';
  const sats = uniform('sats');
  const positions = new Float32Array(COUNT * 3);
  let globe = { x: 0, y: 0, r: 1 };
  const time = uniform('t');
  const center = uniform('center');
  const radius = uniform('radius');

  // Back to the still artwork if the browser takes the graphics context away.
  canvas.addEventListener('webglcontextlost', () => {
    delete document.documentElement.dataset.scene;
    canvas.remove();
    stage.hidden = true;
  });

  return {
    resize(width, height, box) {
      gl.viewport(0, 0, width, height);
      // The horizon crosses the lower part of the stage, so the satellite hangs against space above it.
      const r = Math.max(width, box.h) * 0.75;
      const horizon = box.y + box.h * 0.66;
      globe = { x: box.x + box.w * 0.6, y: height - horizon - r, r };
      gl.uniform2f(center, globe.x, globe.y);
      gl.uniform1f(radius, r);
      gl.uniform1f(uniform('unit'), width / canvas.clientWidth);
    },
    draw(t) {
      gl.uniform1f(time, t);
      ORBITS.forEach(({ a, b, far, speed, start }, i) => {
        const angle = start + t * speed;
        const cos = Math.cos(angle) * far;
        const sin = Math.sin(angle) * far;
        const [x, y, z] = [0, 1, 2].map((k) => a[k] * cos + b[k] * sin);
        const hidden = z < 0 && Math.hypot(x, y) < 1;
        // Heading along the orbit, as seen on screen.
        const heading = Math.atan2(speed * (b[1] * cos - a[1] * sin), speed * (b[0] * cos - a[0] * sin));
        positions.set([hidden ? -1e4 : globe.x + x * globe.r, globe.y + y * globe.r, heading], i * 3);
      });
      gl.uniform3fv(sats, positions);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
});
