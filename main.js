/* ============================================================
   TOHUI STUDIO — main.js
   ① 브랜드 설정  ② UI 인터랙션  ③ Three.js 3D 씬
   ============================================================ */

(function () {
  "use strict";

  /* ============================================================
     ① 브랜드 설정 — 이름·부제·한 줄 소개는 여기만 고치면 됩니다.
     ============================================================ */
  var BRAND = {
    name: "TOHUI",
    sub: "STUDIO",
    tagline: "1인 AI 자동화 스튜디오"
  };

  function applyBrand() {
    var i;
    var names = document.querySelectorAll("[data-brand-name]");
    for (i = 0; i < names.length; i++) names[i].textContent = BRAND.name;

    var subs = document.querySelectorAll("[data-brand-sub]");
    for (i = 0; i < subs.length; i++) subs[i].textContent = BRAND.sub;

    var tags = document.querySelectorAll("[data-brand-tagline]");
    for (i = 0; i < tags.length; i++) tags[i].textContent = BRAND.tagline;

    document.title = BRAND.name + " " + BRAND.sub + " — " + BRAND.tagline;
  }

  /* ============================================================
     ② UI 인터랙션
     ============================================================ */
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function initUI() {
    var head = document.getElementById("siteHead");
    var bar = document.getElementById("progressBar");
    var doc = document.documentElement;

    function onScroll() {
      var top = window.scrollY || window.pageYOffset;
      var max = Math.max(1, doc.scrollHeight - window.innerHeight);
      var p = Math.min(1, Math.max(0, top / max));
      if (bar) bar.style.width = (p * 100).toFixed(2) + "%";
      if (head) head.classList.toggle("is-scrolled", top > 24);
      document.body.classList.toggle("past-hero", top > 320);
      doc.style.setProperty("--scroll", String(p));
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    // 등장 애니메이션
    var reveals = document.querySelectorAll("[data-reveal]");
    if (reduceMotion || !("IntersectionObserver" in window)) {
      for (var i = 0; i < reveals.length; i++) reveals[i].classList.add("is-in");
    } else {
      var ro = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("is-in");
            ro.unobserve(en.target);
          }
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
      for (var j = 0; j < reveals.length; j++) ro.observe(reveals[j]);
    }

    // 카드 3D 틸트 (마우스가 있는 환경에서만)
    var hoverable = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (hoverable && !reduceMotion) {
      var cards = document.querySelectorAll(".tilt");
      Array.prototype.forEach.call(cards, function (card) {
        var resetTimer = null;
        card.addEventListener("pointermove", function (e) {
          if (e.pointerType === "touch") return;
          var r = card.getBoundingClientRect();
          var px = (e.clientX - r.left) / r.width;
          var py = (e.clientY - r.top) / r.height;
          card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
          card.style.setProperty("--my", (py * 100).toFixed(1) + "%");
          card.style.setProperty("--ry", ((px - 0.5) * 7).toFixed(2) + "deg");
          card.style.setProperty("--rx", (-(py - 0.5) * 6).toFixed(2) + "deg");
          card.classList.add("is-tilting");
          if (resetTimer) clearTimeout(resetTimer);
        });
        card.addEventListener("pointerleave", function () {
          resetTimer = setTimeout(function () {
            card.classList.remove("is-tilting");
            card.style.setProperty("--rx", "0deg");
            card.style.setProperty("--ry", "0deg");
          }, 40);
        });
      });
    }

    // 현재 섹션 표시
    var links = Array.prototype.slice.call(document.querySelectorAll("#nav a"));
    var sections = links.map(function (a) {
      return document.querySelector(a.getAttribute("href"));
    }).filter(Boolean);

    if (sections.length && "IntersectionObserver" in window) {
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          links.forEach(function (a) {
            var on = a.getAttribute("href") === "#" + en.target.id;
            if (on) a.setAttribute("aria-current", "true");
            else a.removeAttribute("aria-current");
          });
        });
      }, { rootMargin: "-45% 0px -50% 0px" });
      sections.forEach(function (s) { spy.observe(s); });
    }

    var year = document.getElementById("year");
    if (year) year.textContent = String(new Date().getFullYear());
  }

  /* ============================================================
     ③ Three.js 3D 씬
     ============================================================ */
  var PALETTE = [0x38bdf8, 0x818cf8, 0x34d399]; // 시안 · 퍼플 · 민트

  function loadThree() {
    return new Promise(function (resolve, reject) {
      if (window.THREE) return resolve(window.THREE);
      var s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js";
      s.async = true;
      s.onload = function () {
        window.THREE ? resolve(window.THREE) : reject(new Error("three missing"));
      };
      s.onerror = function () { reject(new Error("three cdn failed")); };
      document.head.appendChild(s);
    });
  }

  function makeEnvTexture(THREE) {
    var c = document.createElement("canvas");
    c.width = 1024; c.height = 512;
    var ctx = c.getContext("2d");

    var base = ctx.createLinearGradient(0, 0, 0, 512);
    base.addColorStop(0, "#1b2c4d");
    base.addColorStop(0.45, "#101a30");
    base.addColorStop(0.75, "#0a1120");
    base.addColorStop(1, "#070b14");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 1024, 512);

    function blob(x, y, r, color) {
      var g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // 스튜디오 소프트박스 — 금속 면에 밝은 반사 띠를 만든다
    blob(520, 60, 430, "rgba(255,255,255,0.62)");
    blob(150, 210, 300, "rgba(56,189,248,0.95)");
    blob(760, 150, 300, "rgba(129,140,248,0.9)");
    blob(520, 430, 360, "rgba(52,211,153,0.45)");
    blob(950, 420, 240, "rgba(236,72,153,0.2)");

    var tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeDotTexture(THREE) {
    var c = document.createElement("canvas");
    c.width = c.height = 64;
    var ctx = c.getContext("2d");
    var g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.35, "rgba(255,255,255,0.75)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    var t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function initScene(THREE) {
    var canvas = document.getElementById("scene");
    if (!canvas) return;

    var width = window.innerWidth;
    var height = window.innerHeight;
    var isSmall = width < 900;

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: !isSmall,
        alpha: true,
        powerPreference: "high-performance"
      });
    } catch (err) {
      document.documentElement.classList.add("no-webgl");
      return;
    }
    if (!renderer || !renderer.getContext()) {
      document.documentElement.classList.add("no-webgl");
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.setClearAlpha(0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    camera.position.set(0, 0, 7);

    // 환경 반사 (금속 코어에 색이 비치도록)
    var envTex = makeEnvTexture(THREE);
    var pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    var envRT = pmrem.fromEquirectangular(envTex);
    scene.environment = envRT.texture;
    envTex.dispose();
    pmrem.dispose();

    /* ---- 그룹 구조 ---- */
    var root = new THREE.Group();          // 배치·마우스 기울기
    var spin = new THREE.Group();          // 연속 회전
    var rings = new THREE.Group();
    var field = new THREE.Group();         // 파티클 필드
    root.add(spin);
    spin.add(rings);
    scene.add(root);
    scene.add(field);

    /* ---- 코어 (메탈릭 + 아이리데센트) ---- */
    var CORE_R = 1.06;
    var coreGeo = new THREE.IcosahedronGeometry(CORE_R, isSmall ? 1 : 2);

    // 면마다 색이 흐르는 홀로그램 그라데이션 (시안 → 퍼플 → 민트)
    (function paintCore() {
      var pos = coreGeo.attributes.position;
      var colors = new Float32Array(pos.count * 3);
      var cA = new THREE.Color(0x38bdf8);
      var cB = new THREE.Color(0x818cf8);
      var cC = new THREE.Color(0x34d399);
      var cT = new THREE.Color();
      for (var vi = 0; vi < pos.count; vi++) {
        var y = pos.getY(vi) / CORE_R;
        var x = pos.getX(vi) / CORE_R;
        var t = Math.min(1, Math.max(0, (y * 0.5 + 0.5) * 0.66 + (x * 0.5 + 0.5) * 0.34));
        if (t < 0.5) cT.copy(cA).lerp(cB, t / 0.5);
        else cT.copy(cB).lerp(cC, (t - 0.5) / 0.5);
        var k = 0.5 + Math.max(0, y) * 0.42;
        colors[vi * 3] = cT.r * k;
        colors[vi * 3 + 1] = cT.g * k;
        colors[vi * 3 + 2] = cT.b * k;
      }
      coreGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    })();

    var coreMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      vertexColors: true,
      metalness: 0.05,
      roughness: 0.85,
      flatShading: true,
      envMapIntensity: 0.12
    });
    var core = new THREE.Mesh(coreGeo, coreMat);
    spin.add(core);

    /* ---- 와이어프레임 껍질 ---- */

    // 지오데식 와이어 케이지 — 굵은 30모서리 + 흐린 세밀 메시
    var wireMat = new THREE.LineBasicMaterial({
      color: PALETTE[0],
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var wireGeo = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.62, 0));
    var wire = new THREE.LineSegments(wireGeo, wireMat);
    spin.add(wire);



    /* ---- 궤도 링 ---- */
    var ringDefs = [
      { r: 1.95, tube: 0.005, color: PALETTE[0], op: 0.45, rot: [1.25, 0.15, 0.35] },
      { r: 2.18, tube: 0.0035, color: PALETTE[1], op: 0.28, rot: [0.35, 1.15, -0.55] }
    ];
    var ringMeshes = ringDefs.map(function (d) {
      var geo = new THREE.TorusGeometry(d.r, d.tube, 8, 220);
      var mat = new THREE.MeshBasicMaterial({
        color: d.color,
        transparent: true,
        opacity: d.op,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      var m = new THREE.Mesh(geo, mat);
      m.rotation.set(d.rot[0], d.rot[1], d.rot[2]);
      rings.add(m);
      return m;
    });

    /* ---- 위성 점 3개 ---- */
    var satMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
    var satellites = [];
    for (var s = 0; s < 3; s++) {
      var sat = new THREE.Mesh(new THREE.IcosahedronGeometry(0.032, 0), satMat.clone());
      sat.material.color.setHex(PALETTE[s]);
      satellites.push(sat);
      spin.add(sat);
    }

    /* ---- 파티클 필드 (1,500+ / 모바일 900) ---- */
    var COUNT = isSmall ? 900 : 1800;
    var positions = new Float32Array(COUNT * 3);
    var colors = new Float32Array(COUNT * 3);
    var tmpColor = new THREE.Color();
    for (var i = 0; i < COUNT; i++) {
      var t = Math.random();
      var radius = 2.05 + Math.pow(t, 0.7) * 2.6;
      var theta = Math.random() * Math.PI * 2;
      var phi = Math.acos(2 * Math.random() - 1);
      var jitter = 0.86 + Math.random() * 0.28;

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta) * jitter;
      positions[i * 3 + 1] = radius * Math.cos(phi) * 0.72 * jitter;
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta) * jitter;

      var pick = Math.random();
      tmpColor.setHex(pick < 0.44 ? PALETTE[0] : pick < 0.78 ? PALETTE[1] : PALETTE[2]);
      var shade = 0.55 + Math.random() * 0.45;
      colors[i * 3] = tmpColor.r * shade;
      colors[i * 3 + 1] = tmpColor.g * shade;
      colors[i * 3 + 2] = tmpColor.b * shade;
    }
    var pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    pGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    var pMat = new THREE.PointsMaterial({
      size: isSmall ? 0.045 : 0.036,
      map: makeDotTexture(THREE),
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true
    });
    var points = new THREE.Points(pGeo, pMat);
    field.add(points);

    /* ---- 중앙 글로우 ---- */
    var glowCanvas = document.createElement("canvas");
    glowCanvas.width = glowCanvas.height = 256;
    var gctx = glowCanvas.getContext("2d");
    var gg = gctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    gg.addColorStop(0, "rgba(56,189,248,0.55)");
    gg.addColorStop(0.32, "rgba(129,140,248,0.22)");
    gg.addColorStop(1, "rgba(0,0,0,0)");
    gctx.fillStyle = gg;
    gctx.fillRect(0, 0, 256, 256);
    var glowTex = new THREE.CanvasTexture(glowCanvas);
    glowTex.colorSpace = THREE.SRGBColorSpace;
    var glowMat = new THREE.SpriteMaterial({
      map: glowTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.55
    });
    var glow = new THREE.Sprite(glowMat);
    glow.scale.set(6.4, 6.4, 1);
    glow.position.z = -3.2;   // 코어 뒤에 두어 앞면을 흐리지 않게
    spin.add(glow);

    /* ---- 조명 ---- */
    scene.add(new THREE.AmbientLight(0x2a3a5c, 0.9));
    var keyLight = new THREE.DirectionalLight(0xfff3e0, 1.9);
    keyLight.position.set(3.4, 4.2, 5);
    scene.add(keyLight);

    var lightA = new THREE.PointLight(PALETTE[0], 34, 26, 2);
    lightA.position.set(-3.2, 2.4, 3.6);
    scene.add(lightA);

    var lightB = new THREE.PointLight(PALETTE[1], 26, 26, 2);
    lightB.position.set(3.6, -2.2, 2.8);
    scene.add(lightB);

    var lightC = new THREE.PointLight(PALETTE[2], 18, 22, 2);
    lightC.position.set(0.5, -4.2, -2.5);
    scene.add(lightC);

    // 뒤에서 비추는 림 라이트 — 코어 외곽선이 살아난다
    var rimLight = new THREE.PointLight(0xbfe6ff, 38, 24, 2);
    rimLight.position.set(-2.4, 1.8, -4.2);
    scene.add(rimLight);

    /* ---- 배치 ---- */
    var baseY = 0;
    var baseScale = 1;
    var rootBaseX = 0;
    var driftX = 0;
    var driftY = 0;

    function layout() {
      var w = window.innerWidth;
      var h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);

      var vh = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
      var vw = vh * (w / h);

      if (w >= 900) {
        // 오른쪽에 크게
        rootBaseX = vw * (w < 1180 ? 0.27 : 0.235);
        baseY = 0.02;
        baseScale = Math.min(0.92, Math.max(0.7, vh * 0.16));
        driftX = vw * 0.34;
        driftY = vh * 0.5;
      } else {
        // 상단 중앙에 작게 — 히어로 텍스트는 그 아래에서 시작
        rootBaseX = 0;
        baseY = vh * 0.26;
        baseScale = 0.29;
        driftX = 0;
        driftY = vh * 0.5;
      }
      root.position.x = rootBaseX;
      root.position.y = baseY;
      root.scale.setScalar(baseScale);
      field.position.x = rootBaseX * 1.05;
      field.position.y = baseY;
      field.scale.setScalar(baseScale * 1.15);
    }
    layout();

    /* ---- 상태 ---- */
    var pointerX = 0, pointerY = 0;
    var smoothX = 0, smoothY = 0;
    var progress = 0;
    var paletteA = new THREE.Color(PALETTE[0]);
    var paletteB = new THREE.Color(PALETTE[1]);
    var paletteC = new THREE.Color(PALETTE[2]);
    var mixA = new THREE.Color();
    var mixB = new THREE.Color();

    function paletteAt(t, out) {
      if (t < 0.5) out.copy(paletteA).lerp(paletteB, t / 0.5);
      else out.copy(paletteB).lerp(paletteC, (t - 0.5) / 0.5);
      return out;
    }

    function readProgress() {
      var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      progress = Math.min(1, Math.max(0, window.scrollY / max));
    }

    window.addEventListener("pointermove", function (e) {
      pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });

    window.addEventListener("touchmove", function (e) {
      if (!e.touches || !e.touches[0]) return;
      pointerX = (e.touches[0].clientX / window.innerWidth - 0.5) * 2;
      pointerY = (e.touches[0].clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });

    var resizeTimer = null;
    window.addEventListener("resize", function () {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(layout, 120);
    }, { passive: true });

    /* ---- 프레임 루프 ---- */
    var clock = new THREE.Clock();
    var running = true;
    var frames = 0;
    var fpsTimer = 0;
    var fps = 0;

    function renderFrame() {
      var dt = Math.min(clock.getDelta(), 0.05);
      var time = clock.elapsedTime;

      smoothX += (pointerX - smoothX) * 0.05;
      smoothY += (pointerY - smoothY) * 0.05;
      readProgress();

      spin.rotation.y += dt * (0.26 + progress * 0.3);
      spin.rotation.x = Math.sin(time * 0.24) * 0.06 + progress * 0.5 + smoothY * 0.22;

      root.rotation.y += (smoothX * 0.42 - root.rotation.y) * 0.055;
      root.rotation.x += (-smoothY * 0.22 - root.rotation.x) * 0.045;

      var breathe = 1 + Math.sin(time * 0.9) * 0.018;
      core.scale.setScalar(breathe);
      // 스크롤하면 오브젝트가 살짝 비켜난다 (콘텐츠 가독성)
      root.position.x = rootBaseX + progress * driftX;
      root.position.y = baseY + progress * driftY + Math.sin(time * 0.7) * 0.05;

      rings.rotation.y = Math.sin(time * 0.32) * 0.1;
      ringMeshes[0].rotation.z += dt * 0.11;
      ringMeshes[1].rotation.z -= dt * 0.08;

      for (var k = 0; k < satellites.length; k++) {
        var a = time * (0.45 + k * 0.14) + k * 2.1;
        var rad = 2.3 + k * 0.35;
        satellites[k].position.set(
          Math.cos(a) * rad,
          Math.sin(a * 0.9 + k) * 0.55,
          Math.sin(a) * rad * 0.82
        );
      }

      field.rotation.y -= dt * 0.03;
      field.rotation.x = Math.sin(time * 0.18) * 0.05;

      paletteAt(progress, mixA);
      paletteAt((progress + 0.35) % 1, mixB);
      wireMat.color.copy(mixA);
      ringMeshes[0].material.color.copy(mixA);
      ringMeshes[1].material.color.copy(mixB);
      lightA.color.copy(mixA);
      lightB.color.copy(mixB);
      glowMat.color.copy(mixA);
      coreMat.emissive.copy(mixA).multiplyScalar(0.02);

      camera.position.z = 7 + progress * 3.2;
      camera.position.y = progress * 0.5;
      camera.lookAt(0, progress * 0.12, 0);

      var fadeMax = window.innerWidth < 900 ? 0.95 : 0.82;
      var fadeRate = window.innerWidth < 900 ? 9 : 3.4;
      canvas.style.opacity = (1 - Math.min(fadeMax, progress * fadeRate)).toFixed(3);

      renderer.render(scene, camera);

      // 성능 계측 (검증용)
      frames++;
      fpsTimer += dt;
      if (fpsTimer >= 1) {
        fps = Math.round(frames / fpsTimer);
        frames = 0;
        fpsTimer = 0;
      }
    }

    function loop() {
      if (!running) return;
      renderFrame();
      requestAnimationFrame(loop);
    }

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        running = false;
      } else if (!reduceMotion && !running) {
        running = true;
        clock.getDelta();
        loop();
      }
    });

    canvas.addEventListener("webglcontextlost", function (e) {
      e.preventDefault();
      running = false;
      document.documentElement.classList.add("no-webgl");
    });

    // 검증용 계측 훅
    window.__studioStats = function () {
      return {
        ready: true,
        fps: fps,
        drawCalls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        particles: COUNT,
        pixelRatio: renderer.getPixelRatio(),
        progress: Number(progress.toFixed(3))
      };
    };

    if (reduceMotion) {
      renderFrame();          // 움직이지 않는 한 장면
      window.addEventListener("resize", function () { renderFrame(); }, { passive: true });
    } else {
      loop();
    }
  }

  /* ============================================================
     부팅
     ============================================================ */
  function boot() {
    applyBrand();
    initUI();
    loadThree().then(initScene).catch(function (err) {
      document.documentElement.classList.add("no-webgl");
      window.__studioErrors && window.__studioErrors.push("3d: " + (err && err.message));
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
