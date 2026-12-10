import { Box, Grid3X3, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { DragEvent } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { Dropzone } from './Dropzone';
import { Badge } from './ui/badge';
import { Button } from './ui/button';

interface Viewer {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  loader: GLTFLoader;
  draco: DRACOLoader;
  ktx: KTX2Loader | null;
  grid: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  groups: [THREE.Object3D | null, THREE.Object3D | null];
  token: number[];
  updateRendering: () => void;
}

interface ViewportStats {
  meshes: number;
  vertices: number;
  triangles: number;
  textures: number;
}

interface Viewport3DProps {
  original: File | null;
  compressed: Blob | null;
  onFile: (file: File) => void;
  onStats: (stats: ViewportStats) => void;
}

function disposeModel(model: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  model.traverse(object => {
    const mesh = object as THREE.Mesh;
    if (mesh.geometry) {
      geometries.add(mesh.geometry);
    }
    if (mesh.material) {
      const materialList = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materialList) {
        materials.add(material);
      }
    }
  });

  for (const material of materials) {
    for (const value of Object.values(material)) {
      if (value instanceof THREE.Texture) {
        textures.add(value);
      }
    }
    material.dispose();
  }

  const sources = new Set<THREE.Source>();
  for (const texture of textures) {
    sources.add(texture.source);
    texture.dispose();
  }
  for (const source of sources) {
    (source.data as { close?: () => void } | undefined)?.close?.();
  }

  for (const geometry of geometries) {
    geometry.dispose();
  }
}

function applyWireframe(group: THREE.Object3D, enabled: boolean): void {
  group.traverse(object => {
    const mesh = object as THREE.Mesh;
    if (!mesh.material) return;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials) {
      if ('wireframe' in material) {
        (material as THREE.MeshStandardMaterial).wireframe = enabled;
      }
    }
  });
}

async function hasBasis(blob: Blob): Promise<boolean> {
  const header = await blob.slice(0, 20).arrayBuffer();
  if (header.byteLength < 20) return false;
  const view = new DataView(header);
  const size = view.getUint32(12, true);
  if (view.getUint32(16, true) !== 0x4e4f534a || size > blob.size - 20) {
    return false;
  }
  const json = JSON.parse(await blob.slice(20, 20 + size).text());
  return (json.extensionsUsed ?? []).includes('KHR_texture_basisu');
}

export function Viewport3D({ original, compressed, onFile, onStats }: Viewport3DProps) {
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<Viewer | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const fileErrorTimer = useRef<number | null>(null);

  const [active, setActive] = useState<0 | 1>(0);
  const [wire, setWire] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const activeRef = useRef(active);
  const wireRef = useRef(wire);
  const statsRef = useRef(onStats);
  activeRef.current = active;
  wireRef.current = wire;
  statsRef.current = onStats;

  useEffect(() => {
    return () => {
      if (fileErrorTimer.current !== null) {
        window.clearTimeout(fileErrorTimer.current);
      }
    };
  }, []);

  const choose = (candidate?: File) => {
    if (!candidate) return;
    if (!/\.glb$/i.test(candidate.name)) {
      setFileError('仅支持 .glb 格式文件');
      if (fileErrorTimer.current !== null) {
        window.clearTimeout(fileErrorTimer.current);
      }
      fileErrorTimer.current = window.setTimeout(() => setFileError(null), 3500);
      return;
    }
    setFileError(null);
    onFile(candidate);
  };

  useEffect(() => {
    const isFileDrag = (event: globalThis.DragEvent) =>
      Boolean(event.dataTransfer && Array.from(event.dataTransfer.types).includes('Files'));

    const reset = () => {
      dragDepth.current = 0;
      setDragging(false);
    };

    const onDragEnter = (event: globalThis.DragEvent) => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
      dragDepth.current += 1;
      setDragging(true);
    };

    const onDragOver = (event: globalThis.DragEvent) => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = 'copy';
      }
    };

    const onDragLeave = (event: globalThis.DragEvent) => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
      dragDepth.current = Math.max(0, dragDepth.current - 1);
      if (dragDepth.current === 0) {
        reset();
      }
    };

    const onDrop = (event: globalThis.DragEvent) => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
      reset();
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    window.addEventListener('dragend', reset);
    window.addEventListener('blur', reset);

    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
      window.removeEventListener('dragend', reset);
      window.removeEventListener('blur', reset);
    };
  }, []);

  const handleViewportDrop = (event: DragEvent) => {
    if (!Array.from(event.dataTransfer.types).includes('Files')) return;
    event.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    choose(event.dataTransfer.files[0]);
  };

  const openPicker = () => fileInput.current?.click();

  useEffect(() => {
    const container = host.current!;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.01, 10000);
    camera.position.set(0, 3.2, 6.8);

    const grid = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uCellSize: { value: 0.07 } },
      vertexShader: `varying vec2 vPosition;
        void main() { vPosition = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying vec2 vPosition;
        uniform float uCellSize;
        void main() {
          vec2 coord = vPosition / uCellSize;
          vec2 width = max(fwidth(coord), vec2(0.0001));
          vec2 lines = abs(fract(coord - 0.5) - 0.5) / width;
          float line = 1.0 - min(min(lines.x, lines.y), 1.0);
          float axis = 1.0 - min(min(abs(coord.x) / width.x, abs(coord.y) / width.y), 1.0);
          float fade = 1.0 - smoothstep(0.18, 0.5, length(vPosition));
          gl_FragColor = vec4(0.12, 0.78, 0.50, (line * 0.28 + axis * 0.12) * fade);
        }`,
    }));
    grid.rotation.x = -Math.PI / 2;
    grid.scale.setScalar(12);
    scene.add(grid);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x6b7f7b, 2.2));
    const light = new THREE.DirectionalLight(0xffffff, 2.4);
    light.position.set(5, 8, 6);
    scene.add(light);
    const fillLight = new THREE.DirectionalLight(0xdff5ee, 1.1);
    fillLight.position.set(-5, 3, -4);
    scene.add(fillLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    const draco = new DRACOLoader();
    draco.setDecoderPath(`${import.meta.env.BASE_URL}wasm/draco/`);
    const loader = new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);

    const state: Viewer = {
      scene,
      camera,
      renderer,
      controls,
      loader,
      draco,
      ktx: null,
      grid,
      groups: [null, null],
      token: [0, 0],
      updateRendering: () => {},
    };
    viewer.current = state;

    const resize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      state.updateRendering();
    };
    let frame = 0;
    const animate = () => {
      frame = 0;
      if (document.hidden || !state.groups.some(Boolean)) return;
      frame = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    state.updateRendering = () => {
      if (document.hidden || !state.groups.some(Boolean)) {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        if (!state.groups.some(Boolean)) {
          renderer.render(scene, camera);
        }
      } else if (!frame) {
        frame = requestAnimationFrame(animate);
      }
    };
    document.addEventListener('visibilitychange', state.updateRendering);
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();

    return () => {
      state.token[0]++;
      state.token[1]++;
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', state.updateRendering);
      observer.disconnect();
      for (const group of state.groups) {
        if (group) disposeModel(group);
      }
      controls.dispose();
      grid.geometry.dispose();
      grid.material.dispose();
      draco.dispose();
      state.ktx?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      viewer.current = null;
    };
  }, []);

  useEffect(() => {
    setActive(0);
  }, [original]);

  useEffect(() => {
    if (!compressed) setActive(0);
  }, [compressed]);

  useEffect(() => {
    const state = viewer.current;
    if (!state) return;
    state.groups.forEach((group, index) => {
      if (group) group.visible = index === active;
    });
    state.updateRendering();
  }, [active, original, compressed]);

  useEffect(() => {
    const state = viewer.current;
    if (!state) return;
    state.grid.visible = showGrid;
    state.updateRendering();
  }, [showGrid]);

  useEffect(() => {
    const state = viewer.current;
    if (!state) return;
    state.groups.forEach(group => {
      if (group) applyWireframe(group, wire);
    });
    state.updateRendering();
  }, [wire, active, original, compressed]);

  const load = (blob: Blob | null, index: 0 | 1) => {
    const state = viewer.current;
    if (!state) return;

    const token = ++state.token[index];
    const oldGroup = state.groups[index];
    if (oldGroup) {
      state.scene.remove(oldGroup);
      disposeModel(oldGroup);
      state.groups[index] = null;
      state.updateRendering();
    }

    if (!blob) return;

    void (async () => {
      let url: string | null = null;
      try {
        if (await hasBasis(blob)) {
          if (!state.ktx) {
            const { KTX2Loader } = await import('three/examples/jsm/loaders/KTX2Loader.js');
            if (!state.ktx) {
              state.ktx = new KTX2Loader()
                .setTranscoderPath(`${import.meta.env.BASE_URL}wasm/basis/`)
                .detectSupport(state.renderer);
              state.loader.setKTX2Loader(state.ktx);
            }
          }
        }

        if (token !== state.token[index]) return;

        url = URL.createObjectURL(blob);
        const gltf = await state.loader.loadAsync(url);
        const group = gltf.scene;

        if (token !== state.token[index]) {
          disposeModel(group);
          return;
        }

        applyWireframe(group, wireRef.current);
        state.groups[index] = group;
        group.visible = index === activeRef.current;
        state.scene.add(group);
        state.updateRendering();

        if (index === 0) {
          let meshes = 0;
          let vertices = 0;
          let triangles = 0;
          const textures = new Set<THREE.Source>();

          group.traverse(object => {
            const mesh = object as THREE.Mesh;
            if (!mesh.isMesh) return;
            meshes++;
            const geometry = mesh.geometry;
            const count = geometry.getAttribute('position')?.count ?? 0;
            vertices += count;
            triangles += Math.floor((geometry.index?.count ?? count) / 3);

            const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            for (const material of materials) {
              for (const value of Object.values(material)) {
                if (value instanceof THREE.Texture) {
                  textures.add(value.source);
                }
              }
            }
          });

          statsRef.current({ meshes, vertices, triangles, textures: textures.size });

          const box = new THREE.Box3().setFromObject(group);
          const center = box.getCenter(new THREE.Vector3());
          const size = box.getSize(new THREE.Vector3());
          const radius = Math.max(size.x, size.y, size.z) || 1;

          state.grid.position.set(center.x, box.min.y - radius * 0.002, center.z);
          state.grid.scale.setScalar(radius * 6);
          const cell = Math.pow(10, Math.floor(Math.log10(radius)));
          state.grid.material.uniforms.uCellSize.value = cell * 0.7 / (radius * 6);

          state.controls.target.copy(center);
          state.camera.position.copy(center).add(new THREE.Vector3(radius * 1.4, radius, radius * 1.4));
          state.camera.near = radius / 1000;
          state.camera.far = radius * 1000;
          state.camera.updateProjectionMatrix();
          state.controls.update();
        }

        setError(null);
      } catch (err) {
        if (token === state.token[index]) {
          setError(err instanceof Error ? err.message : String(err));
        }
      } finally {
        if (url) URL.revokeObjectURL(url);
      }
    })();

    return () => {
      state.token[index]++;
    };
  };

  useEffect(() => load(original, 0), [original]);
  useEffect(() => load(compressed, 1), [compressed]);

  return (
    <section className="viewport-shell" onDrop={handleViewportDrop}>
      <input
        ref={fileInput}
        type="file"
        accept=".glb"
        hidden
        onChange={event => {
          choose(event.target.files?.[0]);
          event.currentTarget.value = '';
        }}
      />

      <div className="viewport-toolbar">
        <div>
          <Button
            variant="ghost"
            className={active === 0 ? 'selected' : ''}
            onClick={() => setActive(0)}
          >
            原模型
          </Button>
          <Button
            variant="ghost"
            className={active === 1 ? 'selected' : ''}
            disabled={!compressed}
            onClick={() => setActive(1)}
          >
            压缩后
          </Button>
        </div>

        <div className="viewport-toolbar-right">
          <Button
            type="button"
            variant="ghost"
            className="viewport-replace-btn"
            onClick={openPicker}
            title={original ? '更换 GLB 模型' : '选择本地 GLB 模型'}
          >
            <Upload size={13} />
            <span>{original ? '更换模型' : '上传模型'}</span>
          </Button>

          <div className="viewport-display-toggle" role="group" aria-label="视图显示">
            <Button variant="ghost" aria-label="网格" title="网格" aria-pressed={showGrid} className={showGrid ? 'selected' : ''} onClick={() => setShowGrid(value => !value)}><Grid3X3 size={14} /></Button>
            <Button variant="ghost" aria-label="线框" title="线框" aria-pressed={wire} className={wire ? 'selected' : ''} onClick={() => setWire(value => !value)}><Box size={14} /></Button>
          </div>
        </div>
      </div>

      <div ref={host} className="viewport-canvas" />

      {!original && !dragging && (
        <div className="viewport-placeholder">
          <button
            type="button"
            className="viewport-empty-card"
            onClick={openPicker}
          >
            <span className="viewport-empty-inner">
            <span className="viewport-empty-icon" aria-hidden="true">
              <Upload size={20} />
            </span>
            <strong className="viewport-empty-title">上传 GLB 模型，开始预览</strong>
            <small className="viewport-empty-subtitle">点击选择本地文件，或直接拖入 .glb</small>
            </span>
          </button>
        </div>
      )}

      {dragging && <Dropzone hasFile={Boolean(original)} />}

      {fileError && !dragging && (
        <div className="viewport-toast" role="alert">
          {fileError}
        </div>
      )}

      {original && original.size > 200 * 1024 * 1024 && (
        <div className="viewport-notice">
          <Badge>大文件</Badge> 建议将纹理上限设为 2048 或更低
        </div>
      )}

      {error && <div className="viewport-error">预览失败：{error}</div>}
      {original && <div className="viewport-hint">拖动旋转 · 右键平移 · 滚轮缩放</div>}
    </section>
  );
}
