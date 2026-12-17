import { useEffect, useRef, useState } from 'react';
import type { MotionValue } from 'motion/react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  LightPreset,
  LogbookEntry,
  StageViewMode,
} from '../data/dossiers';
import type { MediaLogBook } from '../data/mediaLogBooks';
import { computeBookPageCurl } from '../lib/pressbook';
import {
  createContactShadowTexture,
  createLinenBumpTexture,
  createMediaBookSpreadTexture,
  createMediaCoverTexture,
  createMediaSpineTexture,
  createPaperEdgeTexture,
  drawMediaBookSpreadToCanvas,
  drawMediaCoverToCanvas,
} from '../scene/bookTextures';

interface BookStage3DProps {
  mediaBooks: MediaLogBook[];
  filteredIds: string[];
  selectedId: string;
  viewMode: StageViewMode;
  pageIndex: number;
  lightPreset: LightPreset;
  reducedMotion: boolean;
  pageTurnNonce: number;
  logbookEntries: LogbookEntry[];
  scrollRevealProgress?: MotionValue<number>;
  onSelectFromShelf: (id: string) => void;
  onOpenSelected: () => void;
  onTurnPage: (delta: number) => void;
  onStepSelection: (delta: number) => void;
}

interface BookRuntimeData {
  id: string;
  index: number;
  frontPivot: THREE.Group;
  flipPivot: THREE.Group;
  flipMesh: THREE.Mesh;
  flipGeom: THREE.PlaneGeometry;
  flipBasePositions: Float32Array;
  coverCanvas: HTMLCanvasElement;
  coverTex: THREE.CanvasTexture;
  leftPagePlane: THREE.Mesh;
  rightPagePlane: THREE.Mesh;
  detailMeshes: THREE.Object3D[];
  fadeMaterials: THREE.Material[];
  opacity: number;
  targetOpacity: number;
  hingeAngle: number;
  targetPos: THREE.Vector3;
  targetRot: THREE.Euler;
  targetScale: number;
  shouldRender: boolean;
  flipActive: boolean;
  flipProgress: number;
}

const LIGHT_CONFIGS: Record<
  LightPreset,
  {
    keyColor: number;
    keyIntensity: number;
    hemiSky: number;
    hemiGround: number;
    hemiIntensity: number;
    rimColor: number;
    rimIntensity: number;
    exposure: number;
  }
> = {
  daylight: {
    keyColor: 0xfbf4e9,
    keyIntensity: 1.52,
    hemiSky: 0xefe3d3,
    hemiGround: 0x3b1319,
    hemiIntensity: 0.5,
    rimColor: 0xc6b39a,
    rimIntensity: 0.72,
    exposure: 1.0,
  },
  warm: {
    keyColor: 0xf5e2c6,
    keyIntensity: 1.62,
    hemiSky: 0xedd9be,
    hemiGround: 0x3b1319,
    hemiIntensity: 0.46,
    rimColor: 0xd6b892,
    rimIntensity: 0.78,
    exposure: 0.96,
  },
  dusk: {
    keyColor: 0xe6c8b6,
    keyIntensity: 1.38,
    hemiSky: 0xb98a84,
    hemiGround: 0x280b0f,
    hemiIntensity: 0.42,
    rimColor: 0xc6b39a,
    rimIntensity: 0.76,
    exposure: 0.92,
  },
};

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Signed circular horizontal offset around the active selected book so all 16
 * media books glide cleanly left-to-right in a continuous horizontal carousel.
 */
function getCircularHorizontalOffset(
  index: number,
  activeIndex: number,
  total: number,
): number {
  if (total <= 1) return 0;
  let rel = index - activeIndex;
  const half = total / 2;
  if (rel > half) rel -= total;
  if (rel < -half) rel += total;
  return rel;
}

const _scratchKeyColor = new THREE.Color();
const _scratchSkyColor = new THREE.Color();
const _scratchGroundColor = new THREE.Color();
const _scratchRimColor = new THREE.Color();
const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();

export function BookStage3D({
  mediaBooks,
  filteredIds,
  selectedId,
  viewMode,
  pageIndex,
  lightPreset,
  reducedMotion,
  pageTurnNonce,
  logbookEntries,
  onSelectFromShelf,
  onOpenSelected,
  onTurnPage,
  onStepSelection,
}: BookStage3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const propsRef = useRef({
    mediaBooks,
    filteredIds,
    selectedId,
    viewMode,
    pageIndex,
    lightPreset,
    reducedMotion,
    logbookEntries,
    onSelectFromShelf,
    onOpenSelected,
    onTurnPage,
    onStepSelection,
  });

  propsRef.current = {
    mediaBooks,
    filteredIds,
    selectedId,
    viewMode,
    pageIndex,
    lightPreset,
    reducedMotion,
    logbookEntries,
    onSelectFromShelf,
    onOpenSelected,
    onTurnPage,
    onStepSelection,
  };

  const triggerRenderRef = useRef<() => void>(() => {});
  const triggerFlipRef = useRef<() => void>(() => {});
  const redrawPagesRef = useRef<() => void>(() => {});
  const redrawCoversRef = useRef<() => void>(() => {});

  useEffect(() => {
    redrawCoversRef.current();
    triggerRenderRef.current();
  }, [mediaBooks]);

  useEffect(() => {
    redrawPagesRef.current();
    triggerRenderRef.current();
  }, [selectedId, pageIndex, logbookEntries, mediaBooks]);

  useEffect(() => {
    triggerRenderRef.current();
  }, [filteredIds, viewMode, lightPreset, reducedMotion]);

  useEffect(() => {
    if (pageTurnNonce > 0) {
      triggerFlipRef.current();
    }
  }, [pageTurnNonce]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure =
      LIGHT_CONFIGS[propsRef.current.lightPreset].exposure;
    renderer.setPixelRatio(
      isSoftwareGl ? 1.5 : Math.min(window.devicePixelRatio || 1, 2),
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.touchAction = 'pan-y';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.dataset.testid = 'book-stage-canvas';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 50);
    camera.position.set(0, 0.02, 2.75);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const initialLight = LIGHT_CONFIGS[propsRef.current.lightPreset];
    const keyLight = new THREE.DirectionalLight(
      initialLight.keyColor,
      initialLight.keyIntensity,
    );
    keyLight.position.set(1.8, 2.5, 3.4);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(
      initialLight.hemiSky,
      initialLight.hemiGround,
      initialLight.hemiIntensity,
    );
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(
      initialLight.rimColor,
      initialLight.rimIntensity,
    );
    rimLight.position.set(-2.2, 1.8, -2.4);
    scene.add(rimLight);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const linenBumpTex = createLinenBumpTexture();
    const paperEdgeTex = createPaperEdgeTexture(maxAnisotropy);
    const contactShadowTex = createContactShadowTexture();

    // Shared single pair of archival spread textures across all 16 books
    // (cuts GPU memory by ~80% while keeping open spreads ultra-sharp!)
    const initialBook =
      propsRef.current.mediaBooks.find(
        (b) => b.id === propsRef.current.selectedId,
      ) || propsRef.current.mediaBooks[0];
    const initialFirstJ = initialBook?.journalists[0];
    const initialLogs = initialFirstJ
      ? propsRef.current.logbookEntries.filter(
          (e) => e.dossierId === initialFirstJ.id,
        )
      : [];

    const sharedLeftBundle = createMediaBookSpreadTexture(
      initialBook?.name || 'PressBook',
      initialBook?.journalists || [],
      'left',
      maxAnisotropy,
      0,
      initialLogs,
    );
    const sharedRightBundle = createMediaBookSpreadTexture(
      initialBook?.name || 'PressBook',
      initialBook?.journalists || [],
      'right',
      maxAnisotropy,
      0,
      initialLogs,
    );

    const disposables: Array<{ dispose: () => void }> = [
      envTarget,
      linenBumpTex,
      paperEdgeTex,
      contactShadowTex,
      sharedLeftBundle.texture,
      sharedRightBundle.texture,
    ];

    const sharedPaperMat = new THREE.MeshStandardMaterial({
      map: paperEdgeTex,
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.0,
    });
    const sharedGoldBandMat = new THREE.MeshStandardMaterial({
      color: 0xd9be8a,
      roughness: 0.28,
      metalness: 0.78,
    });
    const sharedShadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    const sharedLeftPageMat = new THREE.MeshStandardMaterial({
      map: sharedLeftBundle.texture,
      color: 0xffffff,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.1,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const sharedRightPageMat = new THREE.MeshStandardMaterial({
      map: sharedRightBundle.texture,
      color: 0xffffff,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.1,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const sharedFlipMat = new THREE.MeshStandardMaterial({
      color: 0xf5f0e4,
      roughness: 0.92,
      side: THREE.DoubleSide,
    });

    disposables.push(
      sharedPaperMat,
      sharedGoldBandMat,
      sharedShadowMat,
      sharedLeftPageMat,
      sharedRightPageMat,
      sharedFlipMat,
    );

    const bookGroups: THREE.Group[] = [];
    const hitTargets: THREE.Object3D[] = [];
    const bookW = 0.74;
    const bookH = 1.06;
    const boardT = 0.016;

    // Shared geometries reused across all 16 books for fast setup and low memory
    const sharedBackGeom = new THREE.BoxGeometry(bookW, bookH, boardT);
    const sharedFrontGeom = new THREE.BoxGeometry(bookW, bookH, boardT);
    const sharedPagePlaneGeom = new THREE.PlaneGeometry(
      bookW - 0.038,
      bookH - 0.038,
    );
    const sharedRibbonGeom = new THREE.PlaneGeometry(0.022, 0.09);
    const sharedShadowGeom = new THREE.CircleGeometry(0.58, 24);
    disposables.push(
      sharedBackGeom,
      sharedFrontGeom,
      sharedPagePlaneGeom,
      sharedRibbonGeom,
      sharedShadowGeom,
    );

    propsRef.current.mediaBooks.forEach((book, idx) => {
      const group = new THREE.Group();
      const t = book.thickness;

      const coverBundle = createMediaCoverTexture(book, maxAnisotropy);
      const spineTex = createMediaSpineTexture(book, maxAnisotropy);
      disposables.push(coverBundle.texture, spineTex);

      const coverMat = new THREE.MeshStandardMaterial({
        map: coverBundle.texture,
        bumpMap: linenBumpTex,
        bumpScale: 0.004,
        color: 0xffffff,
        roughness: 0.8,
        metalness: 0.06,
        envMapIntensity: 0.28,
      });
      const clothMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(book.theme.coverBg),
        bumpMap: linenBumpTex,
        bumpScale: 0.003,
        roughness: 0.86,
        metalness: 0.04,
        envMapIntensity: 0.24,
      });
      const spineMat = new THREE.MeshStandardMaterial({
        map: spineTex,
        bumpMap: linenBumpTex,
        bumpScale: 0.004,
        color: 0xffffff,
        roughness: 0.78,
        metalness: 0.08,
        envMapIntensity: 0.28,
      });
      const ribbonMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(book.theme.foil),
        roughness: 0.48,
        metalness: 0.22,
        envMapIntensity: 0.5,
        side: THREE.DoubleSide,
      });
      disposables.push(coverMat, clothMat, spineMat, ribbonMat);

      // 1. Spine
      const spineGeom = new THREE.BoxGeometry(boardT * 1.15, bookH, t);
      const spineMesh = new THREE.Mesh(spineGeom, [
        clothMat,
        spineMat,
        clothMat,
        clothMat,
        clothMat,
        clothMat,
      ]);
      spineMesh.position.set(-bookW / 2, 0, 0);
      group.add(spineMesh);
      disposables.push(spineGeom);

      // 2. Gilt head & tail bands
      const bandGeom = new THREE.BoxGeometry(boardT * 1.3, 0.018, t - 0.012);
      const headBand = new THREE.Mesh(bandGeom, sharedGoldBandMat);
      headBand.position.set(-bookW / 2 + 0.003, bookH / 2 - 0.012, 0);
      const tailBand = new THREE.Mesh(bandGeom, sharedGoldBandMat);
      tailBand.position.set(-bookW / 2 + 0.003, -bookH / 2 + 0.012, 0);
      group.add(headBand, tailBand);
      disposables.push(bandGeom);

      // 3. Back hardcover board
      const backMesh = new THREE.Mesh(sharedBackGeom, clothMat);
      backMesh.position.set(0, 0, -t / 2 + boardT / 2);
      group.add(backMesh);

      // 4. Inner archival paper block
      const blockGeom = new THREE.BoxGeometry(
        bookW - 0.028,
        bookH - 0.032,
        t - boardT * 2,
      );
      const pageBlock = new THREE.Mesh(blockGeom, sharedPaperMat);
      pageBlock.position.set(0.006, 0, 0);
      group.add(pageBlock);
      disposables.push(blockGeom);

      // 5. Silk ribbon bookmark tail
      const ribbonMesh = new THREE.Mesh(sharedRibbonGeom, ribbonMat);
      ribbonMesh.position.set(0.08, -bookH / 2 - 0.022, 0.002);
      ribbonMesh.rotation.z = 0.06;
      group.add(ribbonMesh);

      // 6. Right inner spread page ("Riwayat Liputan")
      const rightPagePlane = new THREE.Mesh(
        sharedPagePlaneGeom,
        sharedRightPageMat,
      );
      rightPagePlane.position.set(0.008, 0, t / 2 - boardT + 0.002);
      rightPagePlane.visible = false;
      rightPagePlane.userData.bookId = book.id;
      rightPagePlane.userData.pageSide = 'right';
      group.add(rightPagePlane);

      // 7. Hinged Front Board pivoted cleanly at spine edge
      const frontPivot = new THREE.Group();
      frontPivot.position.set(-bookW / 2, 0, t / 2 - boardT / 2);

      const frontMesh = new THREE.Mesh(sharedFrontGeom, [
        clothMat,
        clothMat,
        clothMat,
        clothMat,
        coverMat,
        clothMat,
      ]);
      frontMesh.position.set(bookW / 2, 0, 0);
      frontPivot.add(frontMesh);

      // Left inner spread page ("Foto Jurnalis & Profil") mounted on inside of front board
      const leftPagePlane = new THREE.Mesh(
        sharedPagePlaneGeom,
        sharedLeftPageMat,
      );
      leftPagePlane.rotation.y = Math.PI;
      leftPagePlane.position.set(bookW / 2, 0, -boardT / 2 - 0.002);
      leftPagePlane.visible = false;
      leftPagePlane.userData.bookId = book.id;
      leftPagePlane.userData.pageSide = 'left';
      frontPivot.add(leftPagePlane);

      group.add(frontPivot);

      // 8. Segmented turning page mesh
      const flipPivot = new THREE.Group();
      flipPivot.position.set(-bookW / 2 + 0.016, 0, t / 2 - boardT + 0.005);
      const flipGeom = new THREE.PlaneGeometry(
        bookW - 0.04,
        bookH - 0.04,
        24,
        1,
      );
      flipGeom.translate((bookW - 0.04) / 2, 0, 0);
      const flipMesh = new THREE.Mesh(flipGeom, sharedFlipMat);
      flipMesh.visible = false;
      flipPivot.add(flipMesh);
      group.add(flipPivot);
      disposables.push(flipGeom);

      // 9. Grounded radial contact shadow beneath book
      const shadowMesh = new THREE.Mesh(sharedShadowGeom, sharedShadowMat);
      shadowMesh.rotation.x = -Math.PI / 2;
      shadowMesh.position.set(0, -bookH / 2 - 0.055, 0);
      group.add(shadowMesh);

      const isInitiallySelected = book.id === propsRef.current.selectedId;
      group.position.set(isInitiallySelected ? 0 : 2.6, 0, 0);
      group.rotation.set(0.02, -0.14, 0);

      const data: BookRuntimeData = {
        id: book.id,
        index: idx,
        frontPivot,
        flipPivot,
        flipMesh,
        flipGeom,
        flipBasePositions: Float32Array.from(flipGeom.attributes.position.array),
        coverCanvas: coverBundle.canvas,
        coverTex: coverBundle.texture,
        leftPagePlane,
        rightPagePlane,
        detailMeshes: [pageBlock, headBand, tailBand, shadowMesh],
        fadeMaterials: [coverMat, clothMat, spineMat, ribbonMat],
        opacity: 1,
        targetOpacity: 1,
        hingeAngle: 0,
        targetPos: group.position.clone(),
        targetRot: group.rotation.clone(),
        targetScale: 1,
        shouldRender: true,
        flipActive: false,
        flipProgress: 0,
      };
      group.userData = data;
      spineMesh.userData.bookId = book.id;
      frontMesh.userData.bookId = book.id;
      hitTargets.push(spineMesh, frontMesh, leftPagePlane, rightPagePlane);

      scene.add(group);
      bookGroups.push(group);
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let hoveredId: string | null = null;
    let pointerOffsetX = 0;
    let pointerOffsetY = 0;

    // Horizontal swipe/drag carousel offset (left <-> right)
    let dragVisualX = 0;
    let targetDragVisualX = 0;
    let isDraggingStage = false;
    let dragStartX = 0;
    let dragAccumX = 0;
    let dragMoved = false;
    let wheelAccumX = 0;
    let lastWheelStepTime = 0;

    let targetCameraZ = 2.9;
    let targetCameraY = 0.02;

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    let lastTimestamp = performance.now();

    function syncCameraSize() {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }

    function computeTargets() {
      const {
        filteredIds: activeFilteredIds,
        selectedId: activeId,
        viewMode: mode,
      } = propsRef.current;

      const aspect = Math.max(0.65, camera.aspect);
      const filteredSet = new Set(activeFilteredIds);
      const visibleBooks = bookGroups.filter((g) =>
        filteredSet.has((g.userData as BookRuntimeData).id),
      );
      const count = visibleBooks.length;
      const activeVisIndex = Math.max(
        0,
        visibleBooks.findIndex(
          (g) => (g.userData as BookRuntimeData).id === activeId,
        ),
      );

      // Camera framing tailored cleanly to horizontal carousel or full-box readable open spread
      const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(17));
      if (mode === 'reader') {
        // Fill ~90% of viewport width & height comfortably so inner typography is razor-sharp
        const spreadZ = 0.16;
        const fitWidthZ = 1.62 / (2 * tanHalfFov * aspect) + spreadZ;
        const fitHeightZ = 1.18 / (2 * tanHalfFov) + spreadZ;
        targetCameraZ = Math.max(2.02, Math.min(3.45, Math.max(fitWidthZ, fitHeightZ)));
        targetCameraY = 0.0;
      } else if (mode === 'shelf') {
        // Horizontal 5-book gallery window (center + 2 left + 2 right)
        const desiredSpan = aspect < 1.1 ? 2.35 : 3.7;
        const fitShelfZ = desiredSpan / (2 * tanHalfFov * aspect);
        targetCameraZ = Math.max(2.92, Math.min(4.45, fitShelfZ));
        targetCameraY = 0.01;
      } else {
        // Featured horizontal Cover-Flow carousel (prominent center + left/right neighbors)
        const desiredSpan = aspect < 1.1 ? 2.15 : 3.45;
        const fitFeaturedZ = desiredSpan / (2 * tanHalfFov * aspect);
        targetCameraZ = Math.max(3.08, Math.min(4.1, fitFeaturedZ));
        targetCameraY = 0.01;
      }

      const maxNeighbors = aspect < 1.0 ? 2 : 3;

      bookGroups.forEach((group) => {
        const d = group.userData as BookRuntimeData;
        const isSelected = d.id === activeId;
        const visIndex = visibleBooks.indexOf(group);

        if (mode === 'reader') {
          if (isSelected) {
            d.shouldRender = true;
            // Selected book emerges forward toward reader while front board swings open
            d.targetPos.set(bookW * 0.5, 0.0, 0.16);
            d.targetRot.set(0.015, 0, 0);
            d.targetScale = 1.04;
            d.targetOpacity = 1;
          } else {
            const rel =
              visIndex === -1
                ? 1
                : getCircularHorizontalOffset(visIndex, activeVisIndex, count);
            const absRel = Math.abs(rel);
            const side = rel < 0 ? -1 : 1;
            d.shouldRender = false;
            // Sibling books smoothly recede backwards (-Z) and fade out cleanly
            d.targetPos.set(
              rel * 0.95 + side * 0.35,
              -0.06,
              -2.25 - Math.min(absRel, 3) * 0.25,
            );
            d.targetRot.set(0.04, side * -0.32, 0);
            d.targetScale = 0.68;
            d.targetOpacity = 0;
          }
          return;
        }

        if (visIndex === -1) {
          d.shouldRender = false;
          d.targetPos.set(4.5, 0, -2.2);
          d.targetRot.set(0, 0, 0);
          d.targetScale = 0.6;
          d.targetOpacity = 0;
          return;
        }

        const rel = getCircularHorizontalOffset(
          visIndex,
          activeVisIndex,
          count,
        );
        const absRel = Math.abs(rel);
        const isHovered = d.id === hoveredId;

        if (absRel > maxNeighbors) {
          const edgeSign = rel < 0 ? -1 : 1;
          d.shouldRender = false;
          d.targetPos.set(edgeSign * (maxNeighbors + 1.1) * 0.86, 0, -1.65);
          d.targetRot.set(0.02, edgeSign * -0.45, 0);
          d.targetScale = 0.62;
          d.targetOpacity = 0;
          return;
        }

        d.shouldRender = true;
        d.targetOpacity = 1;

        if (mode === 'shelf') {
          // Clean horizontal side-by-side shelf strip (purely left <-> right)
          const spacing = 0.78;
          const x = rel * spacing + dragVisualX;
          const z = isSelected ? 0.16 : isHovered ? 0.12 : -absRel * 0.07;
          const rotY = isSelected
            ? -0.1
            : rel > 0
              ? -0.22
              : 0.14;
          d.targetPos.set(x, isHovered ? 0.035 : 0, z);
          d.targetRot.set(0.02, rotY, 0);
          d.targetScale = isSelected
            ? 0.84
            : isHovered
              ? 0.8
              : Math.max(0.68, 0.78 - absRel * 0.03);
        } else {
          // Featured Horizontal Interactive Cover-Flow Carousel (center prominent, siblings flanking left & right)
          const spacing = aspect < 1.0 ? 0.76 : 0.88;
          const x = rel * spacing + dragVisualX;
          const z = isSelected
            ? 0.34
            : -0.14 - (absRel - 1) * 0.24 + (isHovered ? 0.1 : 0);
          const rotY = isSelected
            ? -0.09 + dragVisualX * 0.18
            : rel > 0
              ? -0.34
              : 0.26;
          d.targetPos.set(x, isHovered && !isSelected ? 0.03 : 0, z);
          d.targetRot.set(0.02, rotY, 0);
          d.targetScale = isSelected
            ? 0.96
            : Math.max(0.62, 0.82 - (absRel - 1) * 0.09) +
              (isHovered ? 0.04 : 0);
        }
      });
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 32);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      let attempts = 0;
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        attempts += 1;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED && attempts < 4) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 24);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    function stepAndRender(now: number): boolean {
      const maxDt = isSoftwareGl ? 0.16 : 0.05;
      const rawDt = Math.min(
        maxDt,
        Math.max(0.004, (now - lastTimestamp) / 1000),
      );
      lastTimestamp = now;

      const {
        selectedId: activeId,
        viewMode: mode,
        lightPreset: presetKey,
        reducedMotion: reduced,
      } = propsRef.current;

      const lambda = reduced ? 60 : isSoftwareGl ? 16 : 10.5;
      let stillMoving = false;

      const nextDragX = THREE.MathUtils.damp(
        dragVisualX,
        targetDragVisualX,
        lambda * 1.15,
        rawDt,
      );
      if (Math.abs(nextDragX - targetDragVisualX) > 0.001) stillMoving = true;
      dragVisualX = reduced ? targetDragVisualX : nextDragX;

      computeTargets();

      const nextCamZ = reduced
        ? targetCameraZ
        : THREE.MathUtils.damp(camera.position.z, targetCameraZ, lambda, rawDt);
      if (Math.abs(nextCamZ - targetCameraZ) > 0.002) stillMoving = true;
      camera.position.z = nextCamZ;

      const nextCamY = reduced
        ? targetCameraY
        : THREE.MathUtils.damp(camera.position.y, targetCameraY, lambda, rawDt);
      if (Math.abs(nextCamY - targetCameraY) > 0.001) stillMoving = true;
      camera.position.y = nextCamY;

      const targetL = LIGHT_CONFIGS[presetKey];
      _scratchKeyColor.setHex(targetL.keyColor);
      _scratchSkyColor.setHex(targetL.hemiSky);
      _scratchGroundColor.setHex(targetL.hemiGround);
      _scratchRimColor.setHex(targetL.rimColor);

      const lightAlpha = reduced ? 1 : 1 - Math.exp(-6 * rawDt);
      const readerLightScale = mode === 'reader' ? 0.58 : 1;
      const targetKeyIntensity = targetL.keyIntensity * readerLightScale;
      const targetExposure =
        mode === 'reader' ? targetL.exposure * 0.9 : targetL.exposure;
      keyLight.color.lerp(_scratchKeyColor, lightAlpha);
      keyLight.intensity = THREE.MathUtils.damp(
        keyLight.intensity,
        targetKeyIntensity,
        6,
        rawDt,
      );
      hemiLight.color.lerp(_scratchSkyColor, lightAlpha);
      hemiLight.groundColor.lerp(_scratchGroundColor, lightAlpha);
      hemiLight.intensity = THREE.MathUtils.damp(
        hemiLight.intensity,
        targetL.hemiIntensity,
        6,
        rawDt,
      );
      rimLight.color.lerp(_scratchRimColor, lightAlpha);
      rimLight.intensity = THREE.MathUtils.damp(
        rimLight.intensity,
        targetL.rimIntensity,
        6,
        rawDt,
      );
      const nextExp = THREE.MathUtils.damp(
        renderer.toneMappingExposure,
        targetExposure,
        6,
        rawDt,
      );
      if (Math.abs(nextExp - targetExposure) > 0.003) stillMoving = true;
      renderer.toneMappingExposure = reduced ? targetExposure : nextExp;

      bookGroups.forEach((group) => {
        const d = group.userData as BookRuntimeData;
        const isSelected = d.id === activeId;

        if (reduced) {
          group.position.copy(d.targetPos);
        } else {
          // If a book is entering from off-stage (invisible), teleport near its entry edge
          // so it glides smoothly in from the left/right instead of streaking across center
          if (!group.visible && d.shouldRender && group.scale.x < 0.05) {
            group.position.set(
              d.targetPos.x + Math.sign(d.targetPos.x || 1) * 0.55,
              d.targetPos.y,
              d.targetPos.z - 0.3,
            );
          }
          group.position.x = THREE.MathUtils.damp(
            group.position.x,
            d.targetPos.x,
            lambda,
            rawDt,
          );
          group.position.y = THREE.MathUtils.damp(
            group.position.y,
            d.targetPos.y,
            lambda,
            rawDt,
          );
          group.position.z = THREE.MathUtils.damp(
            group.position.z,
            d.targetPos.z,
            lambda,
            rawDt,
          );
        }

        if (
          d.shouldRender &&
          group.position.distanceToSquared(d.targetPos) > 0.0001
        ) {
          stillMoving = true;
        }

        const rx =
          d.targetRot.x +
          (mode !== 'reader' && isSelected && !reduced ? -pointerOffsetY : 0);
        const ry =
          d.targetRot.y +
          (mode !== 'reader' && isSelected && !reduced ? pointerOffsetX : 0);

        if (reduced) {
          group.rotation.x = rx;
          group.rotation.y = ry;
        } else {
          group.rotation.x = THREE.MathUtils.damp(
            group.rotation.x,
            rx,
            lambda,
            rawDt,
          );
          group.rotation.y = THREE.MathUtils.damp(
            group.rotation.y,
            ry,
            lambda,
            rawDt,
          );
        }

        if (
          d.shouldRender &&
          (Math.abs(group.rotation.x - rx) > 0.002 ||
            Math.abs(group.rotation.y - ry) > 0.002)
        ) {
          stillMoving = true;
        }

        const nextScale = reduced
          ? d.targetScale
          : THREE.MathUtils.damp(group.scale.x, d.targetScale, lambda, rawDt);
        group.scale.set(nextScale, nextScale, nextScale);
        if (Math.abs(nextScale - d.targetScale) > 0.002) stillMoving = true;

        // Smooth recede fade-out for non-selected books when opening a book
        const fadeLambda = d.targetOpacity === 0 ? lambda * 1.15 : lambda * 0.9;
        const nextOpacity = reduced
          ? d.targetOpacity
          : THREE.MathUtils.damp(d.opacity, d.targetOpacity, fadeLambda, rawDt);
        d.opacity = nextOpacity;
        if (Math.abs(nextOpacity - d.targetOpacity) > 0.008) stillMoving = true;

        const isTransparent = nextOpacity < 0.985;
        d.fadeMaterials.forEach((mat) => {
          mat.transparent = isTransparent;
          mat.opacity = Math.max(0, Math.min(1, nextOpacity));
          mat.depthWrite = !isTransparent;
        });
        const showDetails = nextOpacity > 0.35;
        d.detailMeshes.forEach((mesh) => {
          mesh.visible = showDetails;
        });

        group.visible = d.shouldRender || nextOpacity > 0.025;

        const targetHinge =
          mode === 'reader' && isSelected ? -Math.PI * 0.965 : 0;
        const hingeLambda = isSoftwareGl
          ? 14
          : targetHinge === 0
            ? lambda * 1.4
            : lambda * 0.85;
        const nextHinge = reduced
          ? targetHinge
          : THREE.MathUtils.damp(d.hingeAngle, targetHinge, hingeLambda, rawDt);
        d.hingeAngle = nextHinge;
        d.frontPivot.rotation.y = nextHinge;
        const pagesVisible = isSelected && nextHinge < -0.04;
        d.leftPagePlane.visible = pagesVisible;
        d.rightPagePlane.visible = pagesVisible;
        if (Math.abs(nextHinge - targetHinge) > 0.004) stillMoving = true;

        if (mode !== 'reader' && (d.flipActive || d.flipMesh.visible)) {
          d.flipActive = false;
          d.flipProgress = 0;
          d.flipMesh.visible = false;
          d.flipPivot.rotation.y = 0;
        }

        if (d.flipActive && mode === 'reader') {
          stillMoving = true;
          d.flipProgress += reduced ? 1 : rawDt * 2.4;
          const t = Math.min(1, d.flipProgress);
          d.flipPivot.rotation.y = -Math.PI * t;

          const posAttr = d.flipGeom.attributes.position;
          const base = d.flipBasePositions;
          const width = bookW - 0.04;
          for (let i = 0; i < posAttr.count; i++) {
            const bx = base[i * 3];
            const bz = base[i * 3 + 2];
            const curl = computeBookPageCurl(bx, width, t, 0.09);
            posAttr.setZ(i, bz + curl);
          }
          posAttr.needsUpdate = true;
          d.flipGeom.computeVertexNormals();

          if (t >= 1) {
            d.flipActive = false;
            d.flipMesh.visible = false;
          }
        }
      });

      renderer.render(scene, camera);
      return stillMoving;
    }

    function requestRender() {
      if (disposed || document.hidden) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const keepAnimating = stepAndRender(now);
        const done = () => {
          if (disposed) return;
          renderBusy = false;
          if (renderDirty || keepAnimating) {
            requestRender();
          }
        };
        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    }

    redrawCoversRef.current = () => {
      const { mediaBooks: activeBooks } = propsRef.current;
      bookGroups.forEach((grp) => {
        const d = grp.userData as BookRuntimeData;
        const matchingBook = activeBooks.find((b) => b.id === d.id);
        if (matchingBook) {
          drawMediaCoverToCanvas(d.coverCanvas, matchingBook);
          d.coverTex.needsUpdate = true;
        }
      });
    };

    redrawPagesRef.current = () => {
      const {
        mediaBooks: activeBooks,
        selectedId: activeId,
        pageIndex: activePage,
        logbookEntries: activeLogs,
      } = propsRef.current;

      const book = activeBooks.find((b) => b.id === activeId);
      if (!book) return;

      const safeIdx = Math.max(
        0,
        Math.min(book.journalists.length - 1, activePage),
      );
      const activeJournalist = book.journalists[safeIdx];
      const related = activeJournalist
        ? activeLogs.filter((e) => e.dossierId === activeJournalist.id)
        : [];
      drawMediaBookSpreadToCanvas(
        sharedLeftBundle.canvas,
        book.name,
        book.journalists,
        'left',
        safeIdx,
        related,
      );
      drawMediaBookSpreadToCanvas(
        sharedRightBundle.canvas,
        book.name,
        book.journalists,
        'right',
        safeIdx,
        related,
      );
      sharedLeftBundle.texture.needsUpdate = true;
      sharedRightBundle.texture.needsUpdate = true;
    };

    triggerRenderRef.current = () => {
      lastTimestamp = performance.now();
      requestRender();
    };

    triggerFlipRef.current = () => {
      const target = bookGroups.find(
        (b) => (b.userData as BookRuntimeData).id === propsRef.current.selectedId,
      );
      if (!target || propsRef.current.reducedMotion) return;
      const d = target.userData as BookRuntimeData;
      d.flipActive = true;
      d.flipProgress = 0;
      d.flipMesh.visible = true;
      lastTimestamp = performance.now();
      requestRender();
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      const mode = propsRef.current.viewMode;

      if (
        !propsRef.current.reducedMotion &&
        mode !== 'reader' &&
        !isDraggingStage
      ) {
        pointerOffsetX = _pointer.x * 0.065;
        pointerOffsetY = _pointer.y * 0.028;
        requestRender();
      }

      if (isDraggingStage && mode !== 'reader') {
        const dx = e.clientX - dragStartX;
        dragStartX = e.clientX;
        dragAccumX += dx;
        if (Math.abs(dragAccumX) > 6) dragMoved = true;

        // Live horizontal left <-> right tracking while dragging
        targetDragVisualX = Math.max(
          -0.42,
          Math.min(0.42, dragAccumX * 0.0045),
        );

        // Step seamlessly to previous/next book once dragged past horizontal threshold
        if (Math.abs(dragAccumX) >= 54) {
          const dir = dragAccumX < 0 ? 1 : -1;
          dragAccumX = 0;
          targetDragVisualX = 0;
          propsRef.current.onStepSelection(dir);
        }
        requestRender();
      }

      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster
        .intersectObjects(hitTargets, false)
        .filter((h) => {
          const bId = h.object.userData.bookId as string | undefined;
          const parentBook = bookGroups.find(
            (g) => (g.userData as BookRuntimeData).id === bId,
          );
          if (!parentBook?.visible) return false;
          if (mode === 'reader' && bId !== propsRef.current.selectedId) {
            return false;
          }
          return true;
        });

      const hitId =
        hits.length > 0 ? (hits[0].object.userData.bookId as string) : null;
      if (hitId !== hoveredId) {
        hoveredId = hitId;
        requestRender();
      }
      canvas.style.cursor =
        isDraggingStage && mode !== 'reader'
          ? 'grabbing'
          : hitId
            ? 'pointer'
            : mode !== 'reader'
              ? 'grab'
              : 'default';
    };

    const onPointerDown = (e: PointerEvent) => {
      const mode = propsRef.current.viewMode;
      if (mode !== 'reader') {
        isDraggingStage = true;
        dragMoved = false;
        dragStartX = e.clientX;
        dragAccumX = 0;
        targetDragVisualX = 0;
        canvas.style.cursor = 'grabbing';
      }
    };

    const onPointerUp = () => {
      if (isDraggingStage && propsRef.current.viewMode !== 'reader') {
        // Gentle release flick also steps horizontally if user swiped >= 28px
        if (Math.abs(dragAccumX) >= 28) {
          const dir = dragAccumX < 0 ? 1 : -1;
          propsRef.current.onStepSelection(dir);
        }
        dragAccumX = 0;
        targetDragVisualX = 0;
        requestRender();
      }
      isDraggingStage = false;
    };

    const onPointerLeave = () => {
      pointerOffsetX = 0;
      pointerOffsetY = 0;
      hoveredId = null;
      if (!isDraggingStage) {
        targetDragVisualX = 0;
      }
      requestRender();
    };

    const onClick = (e: MouseEvent) => {
      if (dragMoved) {
        dragMoved = false;
        return;
      }
      const rect = canvas.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      const mode = propsRef.current.viewMode;

      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster
        .intersectObjects(hitTargets, false)
        .filter((h) => {
          const bId = h.object.userData.bookId as string | undefined;
          const parentBook = bookGroups.find(
            (g) => (g.userData as BookRuntimeData).id === bId,
          );
          if (!parentBook?.visible) return false;
          if (mode === 'reader' && bId !== propsRef.current.selectedId) {
            return false;
          }
          return true;
        });
      if (hits.length === 0) return;

      const hitObj = hits[0].object;
      const bookId = hitObj.userData.bookId as string | undefined;
      if (!bookId) return;

      if (mode === 'reader' && bookId === propsRef.current.selectedId) {
        const side = hitObj.userData.pageSide as 'left' | 'right' | undefined;
        if (side === 'right') {
          propsRef.current.onTurnPage(1);
        } else if (side === 'left') {
          propsRef.current.onTurnPage(-1);
        }
      } else if (bookId === propsRef.current.selectedId) {
        propsRef.current.onOpenSelected();
      } else {
        propsRef.current.onSelectFromShelf(bookId);
      }
    };

    // Purely horizontal wheel/trackpad gesture (geser kanan kiri); vertical scroll passes freely to page
    const onWheel = (e: WheelEvent) => {
      const mode = propsRef.current.viewMode;
      if (mode === 'reader') return;
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 3) {
        return;
      }
      e.preventDefault();
      const now = performance.now();
      wheelAccumX += e.deltaX;
      if (Math.abs(wheelAccumX) >= 34 && now - lastWheelStepTime >= 200) {
        const stepDir = wheelAccumX > 0 ? 1 : -1;
        wheelAccumX = 0;
        lastWheelStepTime = now;
        propsRef.current.onStepSelection(stepDir);
      } else if (now - lastWheelStepTime >= 320) {
        wheelAccumX *= 0.82;
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };

    const onResize = () => {
      syncCameraSize();
      requestRender();
    };

    const onVisibilityChange = () => {
      if (!document.hidden) {
        lastTimestamp = performance.now();
        requestRender();
      }
    };

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('click', onClick);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('webglcontextlost', onContextLost);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibilityChange);

    const resizeObserver = new ResizeObserver(() => {
      syncCameraSize();
      requestRender();
    });
    resizeObserver.observe(container);

    syncCameraSize();
    computeTargets();
    camera.position.z = targetCameraZ;
    camera.position.y = targetCameraY;
    const mountedInReader = propsRef.current.viewMode === 'reader';
    const reducedOnMount = propsRef.current.reducedMotion;
    bookGroups.forEach((group) => {
      const d = group.userData as BookRuntimeData;
      d.opacity = d.targetOpacity;
      d.fadeMaterials.forEach((mat) => {
        mat.transparent = d.opacity < 0.985;
        mat.opacity = d.opacity;
        mat.depthWrite = d.opacity >= 0.985;
      });
      if (mountedInReader && d.id === propsRef.current.selectedId) {
        if (reducedOnMount) {
          group.position.copy(d.targetPos);
          group.rotation.copy(d.targetRot);
          group.scale.set(d.targetScale, d.targetScale, d.targetScale);
          d.hingeAngle = -Math.PI * 0.965;
        } else {
          // Physical emerge-and-open entrance when arriving from tiered bookshelf
          group.position.set(bookW * 0.28, -0.05, -0.34);
          group.rotation.set(0.05, -0.22, 0);
          group.scale.set(0.86, 0.86, 0.86);
          d.hingeAngle = -0.36;
        }
        d.frontPivot.rotation.y = d.hingeAngle;
        d.leftPagePlane.visible = true;
        d.rightPagePlane.visible = true;
        group.visible = true;
      } else {
        group.position.copy(d.targetPos);
        group.rotation.copy(d.targetRot);
        group.scale.set(d.targetScale, d.targetScale, d.targetScale);
        group.visible = d.shouldRender;
      }
    });
    redrawPagesRef.current?.();
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('click', onClick);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      disposables.forEach((item) => item.dispose());
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, [mediaBooks.length]);

  const activeBook =
    mediaBooks.find((b) => b.id === selectedId) || mediaBooks[0];
  const activeJournalist =
    activeBook?.journalists[
      Math.max(0, Math.min((activeBook?.journalists.length ?? 1) - 1, pageIndex))
    ] ?? activeBook?.journalists[0];

  return (
    <div
      className="relative w-full h-full"
      data-testid="book-stage-root"
      data-view={viewMode}
      data-selected-id={selectedId}
      data-light={lightPreset}
      data-page={pageIndex}
      data-interaction="horizontal"
    >
      <div
        ref={mountRef}
        className={`w-full h-full ${webglUnavailable ? 'hidden' : 'block'}`}
      />

      {/* Accessible 2D Fallback when WebGL is unavailable */}
      {webglUnavailable && activeBook && (
        <div className="absolute inset-0 flex items-center justify-center p-6">
          {viewMode === 'reader' && activeJournalist ? (
            <div className="w-full max-w-2xl bg-archival-paper text-[#1D1A16] border border-[#C9B8A0]/40 grid grid-cols-1 sm:grid-cols-2 shadow-2xl">
              <div className="p-6 border-b sm:border-b-0 sm:border-r border-[#1D1A16]/15 space-y-2">
                <p className="font-mono-ui text-[11px] uppercase tracking-widest text-[#7A6146]">
                  Katalog: {activeBook.name} · {activeJournalist.code}
                </p>
                <p className="font-display italic text-3xl">
                  {activeJournalist.name}
                </p>
                <p className="text-sm">
                  {activeJournalist.ph} · Terverifikasi TMC
                </p>
                <p className="font-mono-ui text-xs text-[#6A6053]">
                  {activeJournalist.tags.join(' ')}
                </p>
                <p className="text-xs text-[#4A433B] pt-2">
                  {activeJournalist.pov}
                </p>
              </div>
              <div className="p-6 flex flex-col justify-between space-y-3">
                <div>
                  <p className="font-mono-ui text-[11px] uppercase tracking-widest text-[#7A6146]">
                    Riwayat Liputan
                  </p>
                  <ul className="mt-2 space-y-2 text-xs">
                    {activeJournalist.coverage.slice(0, 3).map((c) => (
                      <li key={c.id} className="border-l-2 border-[#8D3A3C] pl-2">
                        <p className="font-semibold">{c.title}</p>
                        <p className="text-[#6A6053]">{c.date}</p>
                      </li>
                    ))}
                  </ul>
                </div>
                <p className="font-mono-ui text-[11px] text-[#7A6146]">
                  Jurnalis {String(pageIndex + 1).padStart(2, '0')} /{' '}
                  {String(activeBook.journalists.length).padStart(2, '0')}
                </p>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenSelected}
              className="group relative w-72 aspect-[0.71] rounded-[6px] p-7 text-center flex flex-col justify-between transition-transform duration-300 hover:-translate-y-1.5 border border-[#DFC79A]/50 shadow-2xl cursor-pointer"
              style={{
                backgroundColor: activeBook.theme.coverBg,
                color: activeBook.theme.coverFg,
              }}
              aria-label={`Buka Log Book Media ${activeBook.name}`}
            >
              <div>
                <p
                  className="font-mono-ui text-[11px] tracking-[0.22em] uppercase"
                  style={{ color: activeBook.theme.foil }}
                >
                  PRESSBOOK
                </p>
              </div>
              <div>
                <p className="font-display font-bold text-3xl leading-tight">
                  {activeBook.name}
                </p>
                <p className="font-mono-ui text-xs uppercase tracking-widest mt-3">
                  {activeBook.journalists.length} Jurnalis
                </p>
              </div>
              <div
                className="pt-3 border-t font-mono-ui text-[10px] tracking-[0.14em] uppercase"
                style={{ borderColor: `${activeBook.theme.foil}66`, color: activeBook.theme.foil }}
              >
                MEDIA DIRECTORY
              </div>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
