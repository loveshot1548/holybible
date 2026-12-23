// src/components/BlossomThreeCore.js
// 블라썸토퍼 아틀리에 Pro v20.0 — Zero-Install Three.js WebGL PBR 엔진 커널 + 0.5mm 초정밀 CAD 스냅/베지어/SDF 커널
// - npm install three 없이도 로컬/Vercel/모바일 Safari에서 즉시 Three.js WebGL PBR 가동 (멀티 CDN 캐시 로더)
// - 공용 360° 오빗 + 휠/핀치 줌 + 스튜디오 3점 조명 + ACES 필르믹 톤매핑
// - 공용 0.5mm 그리드/끝점/중점/교차점 자석 스냅 · 베지어 De Casteljau 분할 · 곡률 반경 R(mm) 계산
// - 공용 SDF(Signed Distance Field) 매끈한 무톱니 실루엣 Weld 엔진 (토퍼·슈링클스 공용)
import { useEffect, useRef, useState } from 'react';

let threeLoadPromise = null;

export function loadThree() {
  if (typeof window === 'undefined') return Promise.reject(new Error('SSR'));
  if (window.THREE && window.THREE.WebGLRenderer) return Promise.resolve(window.THREE);
  if (threeLoadPromise) return threeLoadPromise;

  const urls = [
    'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js',
    'https://unpkg.com/three@0.128.0/build/three.min.js'
  ];

  threeLoadPromise = new Promise((resolve, reject) => {
    const tryLoad = (idx) => {
      if (idx >= urls.length) {
        threeLoadPromise = null;
        reject(new Error('Three.js WebGL 엔진을 불러오지 못했습니다.'));
        return;
      }
      const script = document.createElement('script');
      script.src = urls[idx];
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.onload = () => {
        if (window.THREE && window.THREE.WebGLRenderer) resolve(window.THREE);
        else tryLoad(idx + 1);
      };
      script.onerror = () => {
        script.remove();
        tryLoad(idx + 1);
      };
      document.head.appendChild(script);
    };
    tryLoad(0);
  });
  return threeLoadPromise;
}

export function disposeObject3D(obj) {
  if (!obj) return;
  obj.traverse((child) => {
    if (child.geometry) child.geometry.dispose();
    if (child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => {
        ['map', 'emissiveMap', 'bumpMap', 'roughnessMap', 'normalMap', 'alphaMap'].forEach((k) => {
          if (m[k] && typeof m[k].dispose === 'function') m[k].dispose();
        });
        if (typeof m.dispose === 'function') m.dispose();
      });
    }
  });
}


// =====================================================================
// 스튜디오 소프트박스 PMREM 환경 반사맵 생성기 (유리·황동·호일·UV레진 실사 광택!)
// =====================================================================
function buildStudioSoftboxEnv(THREE, renderer, isDark = false) {
  if (!THREE.PMREMGenerator) return null;
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader?.();
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(isDark ? '#181A20' : '#EAE6DF');

    const addPanel = (w, h, color, pos, rot) => {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
      );
      mesh.position.set(...pos);
      mesh.rotation.set(...rot);
      envScene.add(mesh);
    };

    // 천장 대형 디퓨저 소프트박스 (제품 상단 하이라이트)
    addPanel(14, 14, isDark ? '#FFF6EA' : '#FFFFFF', [0, 8.5, 0], [Math.PI / 2, 0, 0]);
    // 좌측 웜 키 소프트박스
    addPanel(9, 7, '#FFF4E0', [-8.5, 3.5, 4.5], [0, Math.PI / 3, 0]);
    // 우측 쿨 림 소프트박스 (유리/금속 엣지 라인)
    addPanel(8, 7, '#DCEEFF', [8.5, 2.8, -3.5], [0, -Math.PI * 0.65, 0]);
    // 정면 필 반사판
    addPanel(10, 5, isDark ? '#2B303A' : '#F6F2EB', [0, 1.5, 9.5], [0, Math.PI, 0]);
    // 바닥 바운스
    addPanel(18, 18, isDark ? '#141518' : '#D8CFC4', [0, -6, 0], [-Math.PI / 2, 0, 0]);

    const rt = pmrem.fromScene(envScene, 0.04);
    envScene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
    pmrem.dispose();
    return rt;
  } catch (_) {
    return null;
  }
}

// =====================================================================
// 공용 Three.js 3D PBR 뷰포트 훅 (360° 드래그 오빗 · 휠 줌 · 턴테이블 · 리사이즈 자동대응)
// =====================================================================
export function useThreeViewport({
  containerRef,
  active = true,
  isDark = false,
  bgHex = null,
  autoRotate = false,
  initialYaw = 0.45,
  initialPitch = 0.36,
  initialDist = 5.4,
  onSceneBuild,
  onAnimate,
  onPartDrag,
  deps = []
}) {
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const orbitRef = useRef({
    yaw: initialYaw,
    pitch: initialPitch,
    dist: initialDist,
    dragging: false,
    lx: 0,
    ly: 0,
    autoRotate
  });
  const sceneBundleRef = useRef(null);
  const onSceneBuildRef = useRef(onSceneBuild);
  const onAnimateRef = useRef(onAnimate);
  const onPartDragRef = useRef(onPartDrag);
  onSceneBuildRef.current = onSceneBuild;
  onAnimateRef.current = onAnimate;
  onPartDragRef.current = onPartDrag;

  useEffect(() => {
    orbitRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    if (!active) return undefined;
    const host = containerRef.current;
    if (!host) return undefined;

    let cancelled = false;
    let rafId = 0;
    let ro = null;

    loadThree()
      .then((THREE) => {
        if (cancelled || !host) return;

        // 기존 캔버스 정리
        host.innerHTML = '';
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
        renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.12;
        if ('outputEncoding' in renderer && THREE.sRGBEncoding) {
          renderer.outputEncoding = THREE.sRGBEncoding;
        }
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        renderer.domElement.style.display = 'block';
        renderer.domElement.style.touchAction = 'none';
        host.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        scene.background = new THREE.Color(bgHex || (isDark ? '#141312' : '#F4EFE9'));

        // 스튜디오 소프트박스 환경 반사맵 (PMREM -> 유리·금속·레진·호일 실사 광택)
        const envRT = buildStudioSoftboxEnv(THREE, renderer, isDark);
        if (envRT && envRT.texture) {
          scene.environment = envRT.texture;
        }

        const w = Math.max(200, host.clientWidth || 640);
        const h = Math.max(200, host.clientHeight || 480);
        renderer.setSize(w, h, false);

        const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 80);

        // 스튜디오 4점 소프트 PBR 조명
        const hemi = new THREE.HemisphereLight('#FFFDF9', isDark ? '#1F1E22' : '#D9CFC4', isDark ? 0.52 : 0.88);
        scene.add(hemi);

        const keyLight = new THREE.DirectionalLight('#FFF8EE', isDark ? 1.18 : 1.32);
        keyLight.position.set(4.2, 7.2, 5.0);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(2048, 2048);
        keyLight.shadow.bias = -0.00035;
        scene.add(keyLight);

        const fillLight = new THREE.DirectionalLight('#DCEBFF', isDark ? 0.42 : 0.55);
        fillLight.position.set(-5.0, 3.2, -3.5);
        scene.add(fillLight);

        const rimLight = new THREE.DirectionalLight('#FFE7CC', 0.45);
        rimLight.position.set(0.5, 4.0, -5.5);
        scene.add(rimLight);

        // 스튜디오 바닥 그림자 수신 원판
        const floorGeo = new THREE.CircleGeometry(7.5, 48);
        const floorMat = new THREE.ShadowMaterial({ opacity: isDark ? 0.42 : 0.16 });
        const floor = new THREE.Mesh(floorGeo, floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -1.65;
        floor.receiveShadow = true;
        scene.add(floor);

        const contentRoot = new THREE.Group();
        scene.add(contentRoot);

        sceneBundleRef.current = { THREE, renderer, scene, camera, contentRoot, keyLight, hemi, floor };

        if (typeof onSceneBuildRef.current === 'function') {
          onSceneBuildRef.current(THREE, contentRoot, sceneBundleRef.current);
        }

        // 포인터 오빗 & 3D 파츠 직접 드래그(Raycast) & 휠 줌 바인딩
        const dom = renderer.domElement;
        const raycaster = new THREE.Raycaster();
        const ndc = new THREE.Vector2();
        const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        const hitPt = new THREE.Vector3();
        let activeDragPart = null;

        const updateNdc = (e) => {
          const rect = dom.getBoundingClientRect();
          ndc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
          ndc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
        };

        const findDraggableRoot = (obj) => {
          let cur = obj;
          while (cur && cur !== contentRoot) {
            if (cur.userData && cur.userData.dragPartId) return cur;
            cur = cur.parent;
          }
          return null;
        };

        const onDown = (e) => {
          if (typeof onPartDragRef.current === 'function') {
            updateNdc(e);
            raycaster.setFromCamera(ndc, camera);
            const hits = raycaster.intersectObjects(contentRoot.children, true);
            for (let i = 0; i < hits.length; i++) {
              const dr = findDraggableRoot(hits[i].object);
              if (dr) {
                const planeY = typeof dr.userData.dragPlaneY === 'number' ? dr.userData.dragPlaneY : dr.position.y;
                dragPlane.set(new THREE.Vector3(0, 1, 0), -planeY);
                if (raycaster.ray.intersectPlane(dragPlane, hitPt)) {
                  activeDragPart = {
                    obj: dr,
                    partId: dr.userData.dragPartId,
                    offsetX: dr.position.x - hitPt.x,
                    offsetZ: dr.position.z - hitPt.z
                  };
                  dom.style.cursor = 'grabbing';
                  dom.setPointerCapture?.(e.pointerId);
                  onPartDragRef.current('start', dr.userData.dragPartId, dr.position.x, dr.position.z);
                  return;
                }
              }
            }
          }
          orbitRef.current.dragging = true;
          orbitRef.current.lx = e.clientX;
          orbitRef.current.ly = e.clientY;
          dom.setPointerCapture?.(e.pointerId);
        };
        const onMove = (e) => {
          if (activeDragPart) {
            updateNdc(e);
            raycaster.setFromCamera(ndc, camera);
            if (raycaster.ray.intersectPlane(dragPlane, hitPt)) {
              const nx = Math.max(-1.6, Math.min(1.6, hitPt.x + activeDragPart.offsetX));
              const nz = Math.max(-1.2, Math.min(1.2, hitPt.z + activeDragPart.offsetZ));
              activeDragPart.obj.position.x = nx;
              activeDragPart.obj.position.z = nz;
              if (typeof onPartDragRef.current === 'function') {
                onPartDragRef.current('move', activeDragPart.partId, nx, nz);
              }
            }
            return;
          }
          if (!orbitRef.current.dragging) return;
          const dx = e.clientX - orbitRef.current.lx;
          const dy = e.clientY - orbitRef.current.ly;
          orbitRef.current.lx = e.clientX;
          orbitRef.current.ly = e.clientY;
          orbitRef.current.yaw -= dx * 0.0085;
          orbitRef.current.pitch = Math.max(-0.55, Math.min(1.25, orbitRef.current.pitch + dy * 0.0075));
        };
        const onUp = () => {
          if (activeDragPart) {
            const p = activeDragPart;
            activeDragPart = null;
            dom.style.cursor = 'grab';
            if (typeof onPartDragRef.current === 'function') {
              onPartDragRef.current('end', p.partId, p.obj.position.x, p.obj.position.z);
            }
          }
          orbitRef.current.dragging = false;
        };
        const onWheel = (e) => {
          e.preventDefault();
          orbitRef.current.dist = Math.max(2.4, Math.min(11.5, orbitRef.current.dist + e.deltaY * 0.0032));
        };

        dom.addEventListener('pointerdown', onDown);
        dom.addEventListener('pointermove', onMove);
        dom.addEventListener('pointerup', onUp);
        dom.addEventListener('pointercancel', onUp);
        dom.addEventListener('wheel', onWheel, { passive: false });

        if (typeof ResizeObserver !== 'undefined') {
          ro = new ResizeObserver((entries) => {
            const rect = entries[0]?.contentRect;
            if (!rect || rect.width < 10 || rect.height < 10) return;
            camera.aspect = rect.width / rect.height;
            camera.updateProjectionMatrix();
            renderer.setSize(Math.round(rect.width), Math.round(rect.height), false);
          });
          ro.observe(host);
        }

        const clock = new THREE.Clock();
        const tick = () => {
          if (cancelled) return;
          rafId = requestAnimationFrame(tick);
          const dt = clock.getDelta();
          const t = clock.elapsedTime;
          const ob = orbitRef.current;
          if (ob.autoRotate && !ob.dragging) ob.yaw += dt * 0.42;

          camera.position.set(
            Math.sin(ob.yaw) * Math.cos(ob.pitch) * ob.dist,
            Math.sin(ob.pitch) * ob.dist + 0.18,
            Math.cos(ob.yaw) * Math.cos(ob.pitch) * ob.dist
          );
          camera.lookAt(0, 0.05, 0);

          if (typeof onAnimateRef.current === 'function') {
            onAnimateRef.current(t, dt, sceneBundleRef.current);
          }
          renderer.render(scene, camera);
        };
        setStatus('ready');
        tick();

        sceneBundleRef.current._cleanup = () => {
          dom.removeEventListener('pointerdown', onDown);
          dom.removeEventListener('pointermove', onMove);
          dom.removeEventListener('pointerup', onUp);
          dom.removeEventListener('pointercancel', onUp);
          dom.removeEventListener('wheel', onWheel);
          disposeObject3D(contentRoot);
          if (envRT && typeof envRT.dispose === 'function') envRT.dispose();
          floorGeo.dispose();
          floorMat.dispose();
          renderer.dispose();
        };
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      if (sceneBundleRef.current?._cleanup) {
        sceneBundleRef.current._cleanup();
        sceneBundleRef.current = null;
      }
    };
  }, [active]);

  // 씬 내용만 실시간 갱신 (WebGL 컨텍스트 재생성 없이 60fps 즉시 반영!)
  useEffect(() => {
    const bundle = sceneBundleRef.current;
    if (!bundle || status !== 'ready') return;
    const { THREE, scene, contentRoot } = bundle;
    if (bgHex || isDark !== undefined) {
      scene.background = new THREE.Color(bgHex || (isDark ? '#141312' : '#F4EFE9'));
    }
    disposeObject3D(contentRoot);
    while (contentRoot.children.length > 0) contentRoot.remove(contentRoot.children[0]);
    if (typeof onSceneBuildRef.current === 'function') {
      onSceneBuildRef.current(THREE, contentRoot, bundle);
    }
  }, [status, isDark, bgHex, ...deps]);

  const capturePng = () => {
    const dom = sceneBundleRef.current?.renderer?.domElement;
    if (!dom) return '';
    try {
      return dom.toDataURL('image/png');
    } catch (_) {
      return '';
    }
  };

  const resetOrbit = (yaw = initialYaw, pitch = initialPitch, dist = initialDist) => {
    orbitRef.current.yaw = yaw;
    orbitRef.current.pitch = pitch;
    orbitRef.current.dist = dist;
  };

  return { status, capturePng, resetOrbit };
}

// =====================================================================
// 공용 0.5mm 초정밀 CAD 스냅 · 베지어 분할 · 곡률 반경 · 교차점 엔진
// =====================================================================
export function snapStep(v, step = 0.5) {
  if (!step || step <= 0) return Number(v.toFixed(2));
  return Number((Math.round(v / step) * step).toFixed(2));
}

export function evalQuadBezier(p0, cp, p1, t) {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * cp.x + t * t * p1.x,
    y: mt * mt * p0.y + 2 * mt * t * cp.y + t * t * p1.y
  };
}

export function splitQuadBezier(seg) {
  const p0 = { x: seg.x1, y: seg.y1 };
  const p1 = { x: seg.x2, y: seg.y2 };
  const cp = seg.kind === 'quad' ? { x: seg.cx, y: seg.cy } : { x: (seg.x1 + seg.x2) / 2, y: (seg.y1 + seg.y2) / 2 };
  const q0 = { x: (p0.x + cp.x) / 2, y: (p0.y + cp.y) / 2 };
  const q1 = { x: (cp.x + p1.x) / 2, y: (cp.y + p1.y) / 2 };
  const mid = { x: (q0.x + q1.x) / 2, y: (q0.y + q1.y) / 2 };
  return [
    { ...seg, x2: snapStep(mid.x, 0.5), y2: snapStep(mid.y, 0.5), cx: snapStep(q0.x, 0.5), cy: snapStep(q0.y, 0.5) },
    { ...seg, x1: snapStep(mid.x, 0.5), y1: snapStep(mid.y, 0.5), cx: snapStep(q1.x, 0.5), cy: snapStep(q1.y, 0.5) }
  ];
}

export function measureSegmentLengthMm(seg) {
  if (seg.kind !== 'quad') return Number(Math.hypot(seg.x2 - seg.x1, seg.y2 - seg.y1).toFixed(1));
  const p0 = { x: seg.x1, y: seg.y1 };
  const cp = { x: seg.cx, y: seg.cy };
  const p1 = { x: seg.x2, y: seg.y2 };
  let len = 0;
  let prev = p0;
  for (let i = 1; i <= 24; i++) {
    const cur = evalQuadBezier(p0, cp, p1, i / 24);
    len += Math.hypot(cur.x - prev.x, cur.y - prev.y);
    prev = cur;
  }
  return Number(len.toFixed(1));
}

export function estimateQuadMinRadiusMm(seg) {
  if (seg.kind !== 'quad') return 999;
  const p0 = { x: seg.x1, y: seg.y1 };
  const cp = { x: seg.cx, y: seg.cy };
  const p1 = { x: seg.x2, y: seg.y2 };
  let minR = 999;
  for (let i = 1; i < 20; i++) {
    const t = i / 20;
    const dx = 2 * (1 - t) * (cp.x - p0.x) + 2 * t * (p1.x - cp.x);
    const dy = 2 * (1 - t) * (cp.y - p0.y) + 2 * t * (p1.y - cp.y);
    const ddx = 2 * (p1.x - 2 * cp.x + p0.x);
    const ddy = 2 * (p1.y - 2 * cp.y + p0.y);
    const cross = Math.abs(dx * ddy - dy * ddx);
    if (cross > 0.001) {
      const r = Math.pow(dx * dx + dy * dy, 1.5) / cross;
      if (r < minR) minR = r;
    }
  }
  return Number(minR.toFixed(1));
}

export function lineSegIntersection(a, b) {
  const x1 = a.x1, y1 = a.y1, x2 = a.x2, y2 = a.y2;
  const x3 = b.x1, y3 = b.y1, x4 = b.x2, y4 = b.y2;
  const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  if (Math.abs(denom) < 0.0001) return null;
  const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / denom;
  const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / denom;
  if (t >= 0.02 && t <= 0.98 && u >= 0.02 && u <= 0.98) {
    return { x: Number((x1 + t * (x2 - x1)).toFixed(2)), y: Number((y1 + t * (y2 - y1)).toFixed(2)) };
  }
  return null;
}

export function findMagneticSnap(rawX, rawY, segments = [], gridStep = 0.5, radiusMm = 4.5, ignoreId = null) {
  let best = { x: snapStep(rawX, gridStep), y: snapStep(rawY, gridStep), type: 'grid', dist: radiusMm };
  const pts = [];
  segments.forEach((s) => {
    if (s.id === ignoreId) return;
    pts.push({ x: s.x1, y: s.y1, type: 'endpoint' });
    pts.push({ x: s.x2, y: s.y2, type: 'endpoint' });
    const mid = s.kind === 'quad' ? evalQuadBezier({ x: s.x1, y: s.y1 }, { x: s.cx, y: s.cy }, { x: s.x2, y: s.y2 }, 0.5) : { x: (s.x1 + s.x2) / 2, y: (s.y1 + s.y2) / 2 };
    pts.push({ x: mid.x, y: mid.y, type: 'midpoint' });
  });
  for (let i = 0; i < segments.length; i++) {
    if (segments[i].id === ignoreId) continue;
    for (let j = i + 1; j < segments.length; j++) {
      if (segments[j].id === ignoreId) continue;
      const ix = lineSegIntersection(segments[i], segments[j]);
      if (ix) pts.push({ x: ix.x, y: ix.y, type: 'intersection' });
    }
  }
  pts.forEach((p) => {
    const d = Math.hypot(p.x - rawX, p.y - rawY);
    if (d < best.dist) best = { x: Number(p.x.toFixed(2)), y: Number(p.y.toFixed(2)), type: p.type, dist: d };
  });
  return best;
}

// =====================================================================
// 공용 SDF(Signed Distance Field) 초매끄러운 무톱니 윤곽선 오프셋 엔진 (토퍼·슈링클스)
// - 24방향 스탬핑의 톱니 깨짐 100% 제거 -> 2-Pass Chamfer Distance Transform + Anti-Aliased Alpha Threshold
// =====================================================================
export function renderSdfSmoothWeldCanvas(sourceCanvas, padPx, fillColor = '#1B1A19', paperNoise = true) {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const sctx = sourceCanvas.getContext('2d');
  const srcData = sctx.getImageData(0, 0, w, h).data;
  const INF = 1e6;
  const dist = new Float32Array(w * h);

  for (let i = 0; i < w * h; i++) {
    dist[i] = srcData[i * 4 + 3] > 28 ? 0 : INF;
  }

  // Forward pass (3-4 Chamfer -> 원형에 매우 가까운 부드러운 거리장)
  const d1 = 1.0;
  const d2 = 1.4142;
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const idx = row + x;
      let v = dist[idx];
      if (v === 0) continue;
      if (x > 0) v = Math.min(v, dist[idx - 1] + d1);
      if (y > 0) {
        v = Math.min(v, dist[idx - w] + d1);
        if (x > 0) v = Math.min(v, dist[idx - w - 1] + d2);
        if (x < w - 1) v = Math.min(v, dist[idx - w + 1] + d2);
      }
      dist[idx] = v;
    }
  }
  // Backward pass
  for (let y = h - 1; y >= 0; y--) {
    const row = y * w;
    for (let x = w - 1; x >= 0; x--) {
      const idx = row + x;
      let v = dist[idx];
      if (v === 0) continue;
      if (x < w - 1) v = Math.min(v, dist[idx + 1] + d1);
      if (y < h - 1) {
        v = Math.min(v, dist[idx + w] + d1);
        if (x < w - 1) v = Math.min(v, dist[idx + w + 1] + d2);
        if (x > 0) v = Math.min(v, dist[idx + w - 1] + d2);
      }
      dist[idx] = v;
    }
  }

  const outC = document.createElement('canvas');
  outC.width = w;
  outC.height = h;
  const octx = outC.getContext('2d');
  const outImg = octx.createImageData(w, h);
  const od = outImg.data;

  const cHex = String(fillColor).replace('#', '');
  const full = cHex.length === 3 ? cHex.split('').map((x) => x + x).join('') : cHex.padEnd(6, '1').slice(0, 6);
  const n = parseInt(full, 16);
  const br = (n >> 16) & 255;
  const bg = (n >> 8) & 255;
  const bb = n & 255;

  const r = Math.max(2, padPx);
  for (let i = 0; i < w * h; i++) {
    const d = dist[i];
    if (d <= r + 1.1) {
      // 서브픽셀 안티앨리어싱 경계 (톱니 0%)
      const alpha = d <= r - 0.6 ? 255 : Math.max(0, Math.min(255, Math.round(((r + 1.1 - d) / 1.7) * 255)));
      const o = i * 4;
      const grain = paperNoise ? (((i * 2654435761) >>> 24) & 7) - 3 : 0;
      od[o] = Math.max(0, Math.min(255, br + grain));
      od[o + 1] = Math.max(0, Math.min(255, bg + grain));
      od[o + 2] = Math.max(0, Math.min(255, bb + grain));
      od[o + 3] = alpha;
    }
  }
  octx.putImageData(outImg, 0, 0);
  return outC;
}

// =====================================================================
// 공용 실측 mm 눈금자(Top + Left Ruler) 오버레이 헬퍼 (2D CAD 뷰포트 공용)
// =====================================================================
export function drawCadRulersAndGrid(ctx, W, H, offX, offY, scale, boardW, boardH, opts = {}) {
  const { isDark = false, rulerSize = 22, gridStepMm = 5, accent = '#C47B6A' } = opts;
  ctx.save();
  // 보드 배경 & 0.5mm / 5mm / 10mm 정밀 CAD 모눈
  ctx.fillStyle = isDark ? '#1B1917' : '#FFFFFF';
  ctx.fillRect(offX, offY, boardW * scale, boardH * scale);

  for (let gx = 0; gx <= boardW; gx += gridStepMm) {
    const px = offX + gx * scale;
    const isMajor = gx % 10 === 0;
    ctx.strokeStyle = isDark
      ? isMajor ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.045)'
      : isMajor ? 'rgba(40,35,30,0.12)' : 'rgba(40,35,30,0.045)';
    ctx.lineWidth = isMajor ? 0.9 : 0.6;
    ctx.beginPath(); ctx.moveTo(px, offY); ctx.lineTo(px, offY + boardH * scale); ctx.stroke();
  }
  for (let gy = 0; gy <= boardH; gy += gridStepMm) {
    const py = offY + gy * scale;
    const isMajor = gy % 10 === 0;
    ctx.strokeStyle = isDark
      ? isMajor ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.045)'
      : isMajor ? 'rgba(40,35,30,0.12)' : 'rgba(40,35,30,0.045)';
    ctx.lineWidth = isMajor ? 0.9 : 0.6;
    ctx.beginPath(); ctx.moveTo(offX, py); ctx.lineTo(offX + boardW * scale, py); ctx.stroke();
  }

  // 보드 외곽 테두리
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.28)' : 'rgba(44,38,35,0.28)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(offX, offY, boardW * scale, boardH * scale);

  // 상단 mm 눈금자 바
  ctx.fillStyle = isDark ? '#141210' : '#F3EFE9';
  ctx.fillRect(0, 0, W, rulerSize);
  ctx.fillRect(0, 0, rulerSize, H);
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.14)' : '#D9CFC4';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, rulerSize); ctx.lineTo(W, rulerSize);
  ctx.moveTo(rulerSize, 0); ctx.lineTo(rulerSize, H);
  ctx.stroke();

  ctx.fillStyle = isDark ? '#A89F98' : '#645952';
  ctx.font = '700 8.5px ui-monospace, monospace';
  ctx.textAlign = 'center';
  for (let x = 0; x <= boardW; x += 5) {
    const px = offX + x * scale;
    if (px < rulerSize || px > W) continue;
    const maj = x % 20 === 0;
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.32)' : '#8A7E75';
    ctx.beginPath(); ctx.moveTo(px, rulerSize); ctx.lineTo(px, rulerSize - (maj ? 9 : 4.5)); ctx.stroke();
    if (maj) ctx.fillText(String(x), px, 10);
  }
  for (let y = 0; y <= boardH; y += 5) {
    const py = offY + y * scale;
    if (py < rulerSize || py > H) continue;
    const maj = y % 20 === 0;
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.32)' : '#8A7E75';
    ctx.beginPath(); ctx.moveTo(rulerSize, py); ctx.lineTo(rulerSize - (maj ? 9 : 4.5), py); ctx.stroke();
    if (maj) {
      ctx.save();
      ctx.translate(9, py);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText(String(y), 0, 0);
      ctx.restore();
    }
  }
  // 좌상단 mm 단위 배지
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, rulerSize, rulerSize);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 8px ui-monospace, monospace';
  ctx.fillText('mm', rulerSize / 2, 13.5);
  ctx.restore();
}


// =====================================================================
// 공용 SDF 통합 실루엣(Weld) -> 진짜 1:1 mm 벡터 외곽선 추출기 (Moore-Neighbor + RDP)
// - 실루엣 스튜디오 SVG/DXF 출력 시 겹친 사각형(<rect>) 대신 실제 통합 용접 윤곽선을 출력!
// =====================================================================
function rdpPolySimplify(pts, eps = 0.7) {
  if (!pts || pts.length <= 3) return pts || [];
  let maxD = 0;
  let idx = 0;
  const a = pts[0];
  const b = pts[pts.length - 1];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy || 1;
  for (let i = 1; i < pts.length - 1; i++) {
    const t = Math.max(0, Math.min(1, ((pts[i].x - a.x) * dx + (pts[i].y - a.y) * dy) / lenSq));
    const px = a.x + t * dx;
    const py = a.y + t * dy;
    const d = Math.hypot(pts[i].x - px, pts[i].y - py);
    if (d > maxD) {
      maxD = d;
      idx = i;
    }
  }
  if (maxD > eps) {
    const l = rdpPolySimplify(pts.slice(0, idx + 1), eps);
    const r = rdpPolySimplify(pts.slice(idx), eps);
    return [...l.slice(0, -1), ...r];
  }
  return [a, b];
}

export function extractSdfContourPolygons(sdfCanvas, boardW, boardH, offX, offY, scale) {
  if (!sdfCanvas) return [];
  const w = sdfCanvas.width;
  const h = sdfCanvas.height;
  const data = sdfCanvas.getContext('2d').getImageData(0, 0, w, h).data;
  const mask = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    mask[i] = data[i * 4 + 3] > 120 ? 1 : 0;
  }

  // Moore-Neighbor 8방향 시계방향 윤곽 추적 (주요 외곽 루프 최대 8개 추출)
  const visited = new Uint8Array(w * h);
  const dirs = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const loops = [];

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (mask[idx] === 1 && mask[idx - 1] === 0 && !visited[idx]) {
        const rawPts = [];
        let cx = x;
        let cy = y;
        let backDir = 4; // 왼쪽(배경)에서 진입
        let guard = 0;
        const maxSteps = w * h;
        while (guard++ < maxSteps) {
          visited[cy * w + cx] = 1;
          rawPts.push({
            x: Number(((cx - offX) / Math.max(0.01, scale)).toFixed(2)),
            y: Number(((cy - offY) / Math.max(0.01, scale)).toFixed(2))
          });
          let found = false;
          for (let k = 1; k <= 8; k++) {
            const dIdx = (backDir + k) % 8;
            const nx = cx + dirs[dIdx][0];
            const ny = cy + dirs[dIdx][1];
            if (nx >= 0 && nx < w && ny >= 0 && ny < h && mask[ny * w + nx] === 1) {
              cx = nx;
              cy = ny;
              backDir = (dIdx + 4) % 8;
              found = true;
              break;
            }
          }
          if (!found || (cx === x && cy === y && rawPts.length > 3)) break;
        }
        if (rawPts.length >= 16) {
          // 2픽셀 간격 다운샘플 + RDP 정밀 단순화 (0.45mm 오차 이내)
          const sub = rawPts.filter((_, i) => i % 2 === 0);
          const simp = rdpPolySimplify([...sub, sub[0]], 0.45).slice(0, -1);
          if (simp.length >= 4) {
            // 면적 계산(너무 작은 잡티 제외)
            let area2 = 0;
            for (let i = 0; i < simp.length; i++) {
              const p1 = simp[i];
              const p2 = simp[(i + 1) % simp.length];
              area2 += p1.x * p2.y - p2.x * p1.y;
            }
            if (Math.abs(area2) * 0.5 > 25) {
              loops.push(simp);
              if (loops.length >= 8) break;
            }
          }
        }
      }
    }
    if (loops.length >= 8) break;
  }
  return loops;
}

// =====================================================================
// 공용 진짜 폴리곤 법선 오프셋 엔진 (오목/볼록 도형 모두 균일한 +/- mm 두께 오프셋!)
// =====================================================================
export function offsetPolygonNodes(nodes, deltaMm = 4.0, closed = true) {
  if (!nodes || nodes.length < 3) return nodes || [];
  const n = nodes.length;
  // 부호 있는 면적(Signed Area)으로 감김 방향(CW/CCW) 자동 판별
  let signedArea = 0;
  for (let i = 0; i < n; i++) {
    const a = nodes[i];
    const b = nodes[(i + 1) % n];
    signedArea += a.x * b.y - b.x * a.y;
  }
  // 화면 좌표계(Y 아래 증가): signedArea > 0이면 시계방향(CW), 외곽 법선은 (dy, -dx)
  const orient = signedArea >= 0 ? 1 : -1;

  const getNormal = (a, b) => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    return { x: (orient * dy) / len, y: (-orient * dx) / len };
  };

  const out = [];
  for (let i = 0; i < n; i++) {
    const prev = nodes[(i - 1 + n) % n];
    const cur = nodes[i];
    const next = nodes[(i + 1) % n];
    const n1 = getNormal(prev, cur);
    const n2 = getNormal(cur, next);
    let bx = n1.x + n2.x;
    let by = n1.y + n2.y;
    const blen = Math.hypot(bx, by);
    let shiftX = 0;
    let shiftY = 0;
    if (blen < 0.001) {
      shiftX = n1.x * deltaMm;
      shiftY = n1.y * deltaMm;
    } else {
      bx /= blen;
      by /= blen;
      const dot = Math.max(0.38, bx * n1.x + by * n1.y); // Miter Limit 2.6x 클램핑 (뾰족 뿔 방지)
      const dist = deltaMm / dot;
      shiftX = bx * dist;
      shiftY = by * dist;
    }
    out.push({
      x: Number((cur.x + shiftX).toFixed(2)),
      y: Number((cur.y + shiftY).toFixed(2)),
      cpIn: cur.cpIn ? { x: Number((cur.cpIn.x + shiftX).toFixed(2)), y: Number((cur.cpIn.y + shiftY).toFixed(2)) } : undefined,
      cpOut: cur.cpOut ? { x: Number((cur.cpOut.x + shiftX).toFixed(2)), y: Number((cur.cpOut.y + shiftY).toFixed(2)) } : undefined
    });
  }
  void closed;
  return out;
}
