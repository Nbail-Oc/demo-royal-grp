(() => {
  'use strict';

  const params = new URLSearchParams(location.search);
  const amenity = params.get('amenity');
  const outdoors = amenity === 'mandir' || amenity === 'pool';
  const tour = outdoors ? {
    title: 'Royal Estate',
    start: amenity,
    unit: 'amenities',
    camera: { horizontal_fov: 98, max_vertical_fov: 75 },
    scenes: [
      { id: 'mandir', name: 'Garden Courtyard', view: [0.49, 0.465], links: [{ to: 'pool' }],
        photo: './amenities/mandir.webp', thumb: './amenities/mandir-thumb.webp' },
      { id: 'pool', name: 'Pool & Clubhouse', view: [0.52, 0.51], links: [{ to: 'mandir' }],
        photo: './amenities/pool.webp', thumb: './amenities/pool-thumb.webp' },
    ],
  } : JSON.parse(document.querySelector('#tour-data').textContent);
  const backLink = document.querySelector('#back-to-plan');
  if (outdoors) {
    backLink.href = '/?explore=1';
    backLink.textContent = '← Back to project overview';
    backLink.hidden = params.get('embed') === '1';
    document.querySelector('.property span').textContent = 'Outdoor amenities';
    document.querySelector('#views-heading').textContent = 'Amenities';
    document.querySelector('#share').lastChild.textContent = ' Share view';
    document.querySelector('#share-title').textContent = 'Share view';
    document.querySelector('#room-url').setAttribute('aria-label', 'View link');
    document.querySelector('#map').hidden = true;
    document.querySelector('#walkthrough').hidden = true;
    document.querySelector('#room-title').textContent = tour.scenes.find(scene => scene.id === amenity).name;
  } else {
    const back = new URL('/residences', location.origin);
    back.search = location.search;
    if (!back.searchParams.has('unit')) back.searchParams.set('unit', 'b-plan-06');
    back.searchParams.set('plan', 'iso');
    backLink.href = back.pathname + back.search;
    document.querySelector('#plan-artwork').setAttribute('href', './map.svg');
  }

  const walkthrough = document.querySelector('#walkthrough-dialog');
  const walkthroughButton = document.querySelector('#walkthrough');
  const video = walkthrough.querySelector('video');
  const player = document.querySelector('#walkthrough-screen');
  const controls = document.querySelector('#walkthrough-controls');
  const walkthroughStatus = document.querySelector('#walkthrough-status');
  const progress = document.querySelector('#walkthrough-progress');
  const playButton = document.querySelector('#walkthrough-play');
  const soundButton = document.querySelector('#walkthrough-sound');
  const fullscreenButton = document.querySelector('#walkthrough-fullscreen');
  const backFive = document.querySelector('#walkthrough-back');
  const forwardFive = document.querySelector('#walkthrough-forward');
  const time = document.querySelector('#walkthrough-time');
  fullscreenButton.hidden = !document.fullscreenEnabled || !player.requestFullscreen;

  function formatTime(seconds) {
    const whole = Math.floor(seconds);
    return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
  }

  function updateWalkthroughControls() {
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    progress.disabled = backFive.disabled = forwardFive.disabled = !duration;
    progress.max = duration;
    progress.value = video.currentTime;
    progress.setAttribute('aria-valuetext', formatTime(video.currentTime) + ' of ' + formatTime(duration));
    time.textContent = formatTime(video.currentTime) + ' / ' + formatTime(duration);
    playButton.textContent = video.ended ? 'Replay' : video.paused ? 'Play' : 'Pause';
    soundButton.textContent = video.muted ? 'Unmute' : 'Mute';
  }

  function playWalkthrough() {
    void video.play().catch(() => {
      if (!video.hasAttribute('src') || !walkthrough.open) return;
      if (video.error) showUnavailable();
      else walkthroughStatus.textContent = 'Press Play to start the walkthrough.';
    });
  }

  walkthroughButton.addEventListener('click', () => {
    walkthrough.showModal();
    walkthroughStatus.textContent = 'Loading walkthrough…';
    video.hidden = false;
    controls.hidden = false;
    if (!video.hasAttribute('src')) video.src = './walkthrough.mp4';
    video.muted = false;
    updateWalkthroughControls();
    playWalkthrough();
    if (!fullscreenButton.hidden) void player.requestFullscreen().catch(() => {});
  });

  function showUnavailable() {
    video.hidden = true;
    controls.hidden = true;
    video.removeAttribute('src');
    video.load();
    walkthroughStatus.textContent = 'The walkthrough video is coming soon.';
  }
  video.addEventListener('error', showUnavailable);
  video.addEventListener('playing', () => { walkthroughStatus.textContent = ''; });
  for (const event of ['loadedmetadata', 'timeupdate', 'play', 'pause', 'ended', 'volumechange']) {
    video.addEventListener(event, updateWalkthroughControls);
  }
  function togglePlayback() {
    if (video.paused) playWalkthrough();
    else video.pause();
  }
  function seek(seconds) {
    if (Number.isFinite(video.duration)) {
      video.currentTime = Math.min(video.duration, Math.max(0, seconds));
      updateWalkthroughControls();
    }
  }
  playButton.addEventListener('click', togglePlayback);
  video.addEventListener('click', togglePlayback);
  progress.addEventListener('input', () => seek(Number(progress.value)));
  backFive.addEventListener('click', () => seek(video.currentTime - 5));
  forwardFive.addEventListener('click', () => seek(video.currentTime + 5));
  soundButton.addEventListener('click', () => { video.muted = !video.muted; });
  fullscreenButton.addEventListener('click', () => {
    if (document.fullscreenElement === player) void document.exitFullscreen().catch(() => {});
    else void player.requestFullscreen().catch(() => {});
  });
  document.addEventListener('fullscreenchange', () => {
    fullscreenButton.textContent = document.fullscreenElement === player ? 'Exit full screen' : 'Full screen';
  });
  walkthrough.addEventListener('close', async () => {
    video.pause();
    if (document.fullscreenElement === player) await document.exitFullscreen().catch(() => {});
    if (!walkthrough.open) walkthroughButton.focus({ preventScroll: true });
  });

  const scenes = new Map(tour.scenes.map(scene => [scene.id, scene]));
  const canvas = document.querySelector('#panorama');
  const hotspots = document.querySelector('#hotspots');
  const status = document.querySelector('#status');
  const stage = document.querySelector('#stage');
  const roomTitle = document.querySelector('#room-title');
  const carousel = document.querySelector('#room-carousel');
  const railControls = document.querySelector('#rail-controls');
  const previousCards = document.querySelector('#previous-cards');
  const nextCards = document.querySelector('#next-cards');
  const sideRail = window.matchMedia('(min-width: 840px)');
  const portalIcon = document.querySelector('#portal-icon');
  const preview = document.querySelector('#hotspot-preview');
  const previewImage = document.querySelector('#preview-image');
  const surface = document.createElement('canvas');
  surface.style.width = surface.style.height = '100%';
  canvas.append(surface);
  const gl = surface.getContext('webgl', { alpha: false, antialias: false, depth: false });
  const { horizontal_fov, max_vertical_fov } = tour.camera;
  const minZoom = .85;
  const tau = 2 * Math.PI;
  const radians = degrees => degrees * Math.PI / 180;
  const clamp = (value, lower, upper) => Math.max(lower, Math.min(upper, value));

  function message(text = '') {
    status.textContent = text;
    status.classList.toggle('message', Boolean(text));
  }

  if (!gl) {
    message('This browser needs WebGL to display the 360 tour.');
    return;
  }

  function shader(kind, source) {
    const item = gl.createShader(kind);
    gl.shaderSource(item, source);
    gl.compileShader(item);
    if (!gl.getShaderParameter(item, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(item));
    return item;
  }

  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, `
    attribute vec2 point;
    void main() { gl_Position = vec4(point, 0.0, 1.0); }
  `));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `
    precision highp float;
    uniform vec2 resolution;
    uniform vec3 cameraRight, cameraUp, cameraForward;
    uniform float horizontalScale, halfTexel;
    uniform sampler2D photo;
    const float PI = 3.141592653589793;
    void main() {
      vec2 p = (gl_FragCoord.xy / resolution * 2.0 - 1.0) * horizontalScale;
      p.y *= resolution.y / resolution.x;
      vec3 direction = normalize(cameraForward + cameraRight*p.x + cameraUp*p.y);
      vec2 uv = vec2(fract(0.5 + atan(direction.x, direction.z) / (2.0 * PI)),
        0.5 - asin(clamp(direction.y, -1.0, 1.0)) / PI);
      vec3 color = texture2D(photo, uv).rgb;
      float edge = min(uv.x, 1.0 - uv.x);
      if (edge < halfTexel) {
        float oppositeX = uv.x < 0.5 ? 1.0 - halfTexel : halfTexel;
        vec3 opposite = texture2D(photo, vec2(oppositeX, uv.y)).rgb;
        color = mix(color, opposite, 0.5 * (1.0 - edge / halfTexel));
      }
      gl_FragColor = vec4(color, 1.0);
    }
  `));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const vertices = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  const point = gl.getAttribLocation(program, 'point');
  gl.enableVertexAttribArray(point);
  gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);
  const uniforms = Object.fromEntries(
    ['resolution', 'cameraRight', 'cameraUp', 'cameraForward', 'horizontalScale', 'halfTexel']
      .map(name => [name, gl.getUniformLocation(program, name)])
  );
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.uniform1i(gl.getUniformLocation(program, 'photo'), 0);

  let scene = null;
  let yaw = 0, pitch = 0, zoom = minZoom;
  let loading = null, loadVersion = 0, drawPending = false;
  let markers = [], previewMark = null;
  const contacts = new Map();
  const decoded = new Map();
  const cacheLimit = 4;
  let preloadVersion = 0;

  function loadPhoto(target) {
    let pending = decoded.get(target.id);
    if (pending) {
      decoded.delete(target.id);
      decoded.set(target.id, pending);
      return pending;
    }
    const photo = new Image();
    photo.src = target.photo;
    pending = photo.decode().then(() => photo);
    decoded.set(target.id, pending);
    if (decoded.size > cacheLimit) decoded.delete(decoded.keys().next().value);
    pending.catch(() => {
      if (decoded.get(target.id) === pending) decoded.delete(target.id);
    });
    return pending;
  }

  function preload(target) {
    if (target && target.id !== scene?.id) loadPhoto(target).catch(() => {});
  }

  function warmNeighbors() {
    const version = ++preloadVersion;
    const targets = scene.links.slice(0, 2).map(link => scenes.get(link.to));
    const idle = window.requestIdleCallback || (callback => setTimeout(callback, 120));
    (function next(index) {
      if (version !== preloadVersion || index >= targets.length) return;
      idle(() => {
        if (version !== preloadVersion || loading) return;
        loadPhoto(targets[index]).catch(() => {}).finally(() => next(index + 1));
      });
    })(0);
  }

  function spherePoint([x, y]) {
    const a = (x - .5) * tau;
    const b = (.5 - y) * Math.PI;
    return [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)];
  }

  function dot(a, b) {
    return a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
  }

  function horizontalScale() {
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    return Math.min(Math.tan(radians(horizontal_fov / 2)),
      Math.tan(radians(max_vertical_fov / 2)) * aspect) / zoom;
  }

  function repaint() {
    if (drawPending) return;
    drawPending = true;
    requestAnimationFrame(() => {
      drawPending = false;
      if (!scene) return;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      const dpr = Math.min(devicePixelRatio || 1, 1.75);
      const pixelWidth = Math.round(width*dpr), pixelHeight = Math.round(height*dpr);
      if (surface.width !== pixelWidth || surface.height !== pixelHeight) {
        surface.width = pixelWidth;
        surface.height = pixelHeight;
      }
      gl.viewport(0, 0, pixelWidth, pixelHeight);
      const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch), sinP = Math.sin(pitch);
      const right = [cosY, 0, -sinY];
      const up = [-sinY*sinP, cosP, -cosY*sinP];
      const forward = [sinY*cosP, sinP, cosY*cosP];
      const scale = horizontalScale();
      if (scene.plan) drawBearing(scale);
      gl.uniform2f(uniforms.resolution, pixelWidth, pixelHeight);
      gl.uniform3fv(uniforms.cameraRight, right);
      gl.uniform3fv(uniforms.cameraUp, up);
      gl.uniform3fv(uniforms.cameraForward, forward);
      gl.uniform1f(uniforms.horizontalScale, scale);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      for (const mark of markers) {
        const side = dot(mark.direction, right);
        const depth = dot(mark.direction, forward);
        const x = width/2 + width/2 * side/(depth*scale);
        const y = height/2 - width/2 * dot(mark.direction, up)/(depth*scale);
        const hidden = depth <= 0 || !Number.isFinite(x + y) || x < 15 || x > width - 15 || y < 24 || y > height - 24;
        mark.button.hidden = hidden;
        if (!hidden) {
          const margin = mark.button.offsetWidth/2 + 5;
          mark.x = clamp(x, margin, width - margin);
          mark.y = y;
          mark.button.style.transform = `translate(${mark.x}px,${y}px)`;
        }
        if (hidden && document.activeElement === mark.button) canvas.focus({ preventScroll: true });
      }
      if (previewMark?.button.hidden) setPreview(null);
      else placePreview();
    });
  }

  function placePreview() {
    if (!previewMark) return;
    const { button, mapPin } = previewMark;
    let { x, y } = previewMark;
    if (mapPin) {
      const pin = button.getBoundingClientRect();
      const viewport = canvas.getBoundingClientRect();
      x = pin.left + pin.width / 2 - viewport.left;
      y = pin.top + pin.height / 2 - viewport.top;
    }
    const halfWidth = preview.offsetWidth/2;
    const distance = button.offsetHeight/2 + 8;
    const top = y - distance - preview.offsetHeight;
    const below = y + distance;
    const margin = halfWidth + 8;
    const previewTop = top < 9 && below + preview.offsetHeight < canvas.clientHeight ? below : Math.max(9, top);
    preview.style.left = `${canvas.offsetLeft + clamp(x, margin, canvas.clientWidth - margin)}px`;
    preview.style.top = `${canvas.offsetTop + previewTop}px`;
  }

  function setPreview(mark) {
    if (previewMark === mark) return;
    previewMark?.button.classList.remove('is-previewing');
    previewMark = mark;
    preview.hidden = !mark;
    preview.classList.toggle('is-map-preview', Boolean(mark?.mapPin));
    if (!mark) return;
    mark.button.classList.add('is-previewing');
    previewImage.src = mark.target.thumb;
    preload(mark.target);
    placePreview();
  }

  function makeMarker(link) {
    const target = scenes.get(link.to);
    const name = link.label || target.name;
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.destination = link.to;
    button.className = 'hotspot';
    button.hidden = true;
    button.append(name, portalIcon.content.cloneNode(true));
    const mark = { button, target, direction: spherePoint(link.point) };
    bindPreview(mark);
    button.addEventListener('click', () => open(link.to, 'push', true));
    return mark;
  }

  function bindPreview(mark) {
    const { button } = mark;
    button.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') setPreview(mark);
    });
    button.addEventListener('pointerleave', () => {
      if (previewMark === mark && !button.matches(':focus-visible')) setPreview(null);
    });
    button.addEventListener('focus', () => {
      if (button.matches(':focus-visible')) setPreview(mark);
    });
    button.addEventListener('blur', () => {
      if (previewMark === mark && !button.matches(':hover')) setPreview(null);
    });
  }

  function updateArrows() {
    const vertical = sideRail.matches;
    const offset = vertical ? carousel.scrollTop : carousel.scrollLeft;
    const visible = vertical ? carousel.clientHeight : carousel.clientWidth;
    const length = vertical ? carousel.scrollHeight : carousel.scrollWidth;
    railControls.style.visibility = length > visible + 1 ? '' : 'hidden';
    previousCards.disabled = offset <= 1;
    nextCards.disabled = offset + visible >= length - 1;
  }

  function browseCards(direction) {
    const vertical = sideRail.matches;
    const visible = vertical ? carousel.clientHeight : carousel.clientWidth;
    carousel.scrollBy({ [vertical ? 'top' : 'left']: direction * Math.max(130, visible * .78) });
  }

  function revealCard(button) {
    if (!button) return;
    const card = button.getBoundingClientRect();
    const rail = carousel.getBoundingClientRect();
    const vertical = sideRail.matches;
    const start = vertical ? card.top - rail.top : card.left - rail.left;
    const extent = vertical ? card.height : card.width;
    const visible = vertical ? rail.height : rail.width;
    if (start < 0 || start + extent > visible) {
      carousel.scrollBy({ [vertical ? 'top' : 'left']: start + (extent - visible)/2 });
    }
  }

  for (const item of tour.scenes) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'room-card';
    button.dataset.scene = item.id;
    const image = document.createElement('img');
    image.src = item.thumb;
    image.alt = '';
    const caption = document.createElement('span');
    caption.textContent = item.name;
    button.append(image, caption);
    button.addEventListener('pointerenter', () => preload(item));
    button.addEventListener('focus', () => preload(item));
    button.addEventListener('click', () => open(item.id, 'push'));
    carousel.append(button);
  }

  const plan = document.querySelector('#plan');
  const map = document.querySelector('#map');
  const {width: planWidth, height: planHeight} = plan.querySelector('svg').viewBox.baseVal;
  const fullPlan = document.querySelector('#full-plan');
  document.querySelector('#expand-plan').addEventListener('click', () => {
    fullPlan.querySelector('img').src = document.querySelector('#plan-artwork').getAttribute('href');
    fullPlan.showModal();
  });
  const bearing = document.querySelector('#bearing');
  const cone = document.querySelector('#cone');
  const share = document.querySelector('#share');
  const dialog = document.querySelector('#sharing');
  const roomUrl = document.querySelector('#room-url');
  const feedback = document.querySelector('#feedback');
  map.open = !outdoors && sideRail.matches && innerHeight > 560;
  map.addEventListener('toggle', () => {
    if (!map.open && previewMark?.mapPin) setPreview(null);
  });
  for (const item of scenes.values()) {
    if (!item.plan) continue;
    const [x, y] = item.plan;
    const button = document.createElement('button');
    button.dataset.scene = item.id;
    button.title = item.name;
    button.setAttribute('aria-label', item.name);
    button.style.left = x / planWidth * 100 + '%';
    button.style.top = y / planHeight * 100 + '%';
    bindPreview({ button, target: item, mapPin: true });
    button.addEventListener('click', () => {
      setPreview(null);
      if (!sideRail.matches) map.open = false;
      open(item.id, 'push', true);
    });
    plan.append(button);
  }
  function drawBearing(scale) {
    const [x, y, heading] = scene.plan;
    const angle = heading + yaw * 360 / tau;
    bearing.setAttribute('transform', `translate(${x} ${y}) rotate(${angle})`);
    const half = Math.atan(scale);
    const radius = 190;
    const dx = radius * Math.sin(half);
    const dy = -radius * Math.cos(half);
    cone.setAttribute('d', `M0 0 L${-dx} ${dy} A${radius} ${radius} 0 0 1 ${dx} ${dy} Z`);
  }
  function roomHash(id) {
    return '#' + tour.unit + '/' + id;
  }
  share.addEventListener('click', () => {
    const url = new URL(location.href);
    url.hash = roomHash(scene.id);
    url.searchParams.delete('embed');
    roomUrl.value = url.href;
    document.querySelector('#share-room').textContent = [tour.title, outdoors ? 'Amenities' : 'B–06', scene.name].join(' · ');
    feedback.textContent = '';
    dialog.showModal();
  });
  roomUrl.addEventListener('click', () => roomUrl.select());
  document.querySelector('#copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(roomUrl.value);
      feedback.textContent = 'Link copied';
    } catch {
      roomUrl.select();
      feedback.textContent = 'Link selected. Use Copy to copy it.';
    }
  });

  function updateScene() {
    share.disabled = false;
    plan.querySelector('[aria-current]')?.removeAttribute('aria-current');
    plan.querySelector(`[data-scene="${scene.id}"]`)?.setAttribute('aria-current', 'location');
    roomTitle.textContent = scene.name;
    document.title = `${scene.name} | ${tour.title} 360 tour`;
    document.querySelector('#tour').dataset.scene = scene.id;
    carousel.querySelector('[aria-current]')?.removeAttribute('aria-current');
    const active = carousel.querySelector(`[data-scene="${scene.id}"]`);
    active.setAttribute('aria-current', 'location');
    revealCard(active);
    updateArrows();
    setPreview(null);
    markers = scene.links.filter(link => link.point).map(makeMarker);
    hotspots.replaceChildren(...markers.map(mark => mark.button));
    yaw = (scene.view[0] - .5) * tau;
    pitch = (.5 - scene.view[1]) * Math.PI;
    zoom = minZoom;
    repaint();
  }

  async function open(id, historyMode, focus = false) {
    if (id === loading) return;
    if (id === scene?.id) {
      loadVersion++;
      loading = null;
      message();
      if (focus) canvas.focus({ preventScroll: true });
      return;
    }
    const target = scenes.get(id);
    if (!target) return;
    const version = ++loadVersion;
    loading = id;
    preloadVersion++;
    message(`Opening ${target.name}…`);
    try {
      const photo = await loadPhoto(target);
      if (version !== loadVersion) return;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, photo);
      if (gl.getError() !== gl.NO_ERROR) throw new Error('Panorama texture upload failed.');
      gl.uniform1f(uniforms.halfTexel, .5/photo.naturalWidth);
      scene = target;
      updateScene();
      if (historyMode) history[historyMode + 'State'](null, '', roomHash(scene.id));
      if (focus) canvas.focus({ preventScroll: true });
      message();
      warmNeighbors();
    } catch (error) {
      if (version === loadVersion) {
        message(`Could not open ${target.name}. Choose a view to retry.`);
        console.error(error);
      }
    } finally {
      if (version === loadVersion) loading = null;
    }
  }

  function rotate(x, y) {
    yaw = ((yaw + x) % tau + tau) % tau;
    pitch = clamp(pitch + y, -radians(89.5), radians(89.5));
    repaint();
  }
  function changeZoom(factor) {
    zoom = clamp(zoom * factor, minZoom, 2.5);
    repaint();
  }
  function locationChanged() {
    const fragment = location.hash.slice(1);
    const prefix = tour.unit + '/';
    const id = fragment.startsWith(prefix) ? fragment.slice(prefix.length) : fragment;
    open(scenes.has(id) ? id : tour.start, scenes.has(id) ? undefined : 'replace');
  }
  canvas.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    contacts.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    const previous = contacts.get(event.pointerId);
    if (!previous || !scene) return;
    const current = { x: event.clientX, y: event.clientY };
    contacts.set(event.pointerId, current);
    if (contacts.size === 1) {
      const sensitivity = 2 * Math.atan(horizontalScale()) / canvas.clientWidth;
      rotate((previous.x - event.clientX)*sensitivity, (event.clientY - previous.y)*sensitivity);
    } else if (contacts.size === 2) {
      const other = [...contacts.entries()].find(([id]) => id !== event.pointerId)[1];
      const oldDistance = Math.hypot(previous.x - other.x, previous.y - other.y);
      const newDistance = Math.hypot(current.x - other.x, current.y - other.y);
      if (oldDistance > 0 && newDistance > 0) changeZoom(newDistance / oldDistance);
    }
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, event => contacts.delete(event.pointerId));
  }
  canvas.addEventListener('wheel', event => {
    event.preventDefault();
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1);
    changeZoom(Math.exp(-delta * .002));
  }, { passive: false });
  canvas.addEventListener('keydown', event => {
    const offsets = { ArrowLeft: [-.115,0], ArrowRight: [.115,0], ArrowUp: [0,.115], ArrowDown: [0,-.115] };
    if (!offsets[event.key]) return;
    rotate(...offsets[event.key]);
    event.preventDefault();
  });
  previousCards.addEventListener('click', () => browseCards(-1));
  nextCards.addEventListener('click', () => browseCards(1));
  carousel.addEventListener('scroll', updateArrows, { passive: true });
  sideRail.addEventListener('change', () => revealCard(carousel.querySelector('[aria-current]')));
  previewImage.addEventListener('load', placePreview);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') setPreview(null);
  });
  window.addEventListener('hashchange', locationChanged);
  new ResizeObserver(() => {
    updateArrows();
    repaint();
  }).observe(stage);
  locationChanged();
})();
