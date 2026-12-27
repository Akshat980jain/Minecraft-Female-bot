import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface ArchitectCodex3DProps {
  open: boolean;
  pageTitle: string;
  pageNumber: number;
  totalPages: number;
  onToggleOpen: () => void;
}

function makeCoverTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 640;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#19334a';
    ctx.fillRect(0, 0, 512, 640);
    // Brass border
    ctx.strokeStyle = '#DFB252';
    ctx.lineWidth = 14;
    ctx.strokeRect(24, 24, 464, 592);
    ctx.lineWidth = 4;
    ctx.strokeRect(46, 46, 420, 548);
    // Drafting compass emblem
    ctx.beginPath();
    ctx.arc(256, 250, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(256, 152);
    ctx.lineTo(196, 336);
    ctx.moveTo(256, 152);
    ctx.lineTo(316, 336);
    ctx.lineWidth = 10;
    ctx.stroke();
    // Title
    ctx.fillStyle = '#F4F1EA';
    ctx.font = 'bold 42px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('ARCHITECT', 256, 430);
    ctx.fillStyle = '#DFB252';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillText('CODEX · 26.2', 256, 476);
    ctx.fillStyle = '#c8d6e3';
    ctx.font = '18px sans-serif';
    ctx.fillText('10-PAGE FIELD MANUAL', 256, 536);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePageTexture(title: string, num: number, total: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 640;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f4f1ea';
    ctx.fillRect(0, 0, 512, 640);
    ctx.fillStyle = '#1F3F5B';
    ctx.fillRect(0, 0, 512, 16);
    ctx.fillStyle = '#DFB252';
    ctx.fillRect(0, 16, 512, 6);
    ctx.fillStyle = '#1F3F5B';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(title.slice(0, 26), 36, 86);
    ctx.fillStyle = '#8B7E68';
    ctx.font = '20px monospace';
    ctx.fillText(`Page ${num} / ${total}`, 36, 124);
    ctx.strokeStyle = '#d4cbb8';
    ctx.lineWidth = 3;
    for (let y = 170; y < 560; y += 38) {
      ctx.beginPath();
      ctx.moveTo(36, y);
      ctx.lineTo(476, y);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function ArchitectCodex3D({
  open,
  pageTitle,
  pageNumber,
  totalPages,
  onToggleOpen,
}: ArchitectCodex3DProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const openRef = useRef<boolean>(open);
  const pageMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const requestAnimRef = useRef<() => void>(() => {});

  useEffect(() => {
    openRef.current = open;
    requestAnimRef.current();
  }, [open]);

  useEffect(() => {
    const mat = pageMatRef.current;
    if (!mat) return;
    const oldMap = mat.map;
    mat.map = makePageTexture(pageTitle, pageNumber, totalPages);
    mat.needsUpdate = true;
    if (oldMap) oldMap.dispose();
    requestAnimRef.current();
  }, [pageTitle, pageNumber, totalPages]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#dfe7ef');

    const width = Math.max(200, host.clientWidth);
    const height = Math.max(180, host.clientHeight);
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0.2, 1.4, 5.2);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight('#ffffff', '#6d6253', 1.1));
    const key = new THREE.DirectionalLight('#fff2da', 1.4);
    key.position.set(4, 6, 5);
    scene.add(key);

    const bookGroup = new THREE.Group();
    bookGroup.rotation.x = -0.35;
    bookGroup.rotation.y = 0.25;
    scene.add(bookGroup);

    const navyMat = new THREE.MeshStandardMaterial({ color: '#19334a', roughness: 0.65, metalness: 0.12 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#dfb252', roughness: 0.3, metalness: 0.8 });
    const coverTex = makeCoverTexture();
    const frontCoverMat = new THREE.MeshStandardMaterial({ map: coverTex, roughness: 0.55, metalness: 0.15 });
    const pageTex = makePageTexture(pageTitle, pageNumber, totalPages);
    const pageMat = new THREE.MeshStandardMaterial({ map: pageTex, roughness: 0.85, metalness: 0.0 });
    pageMatRef.current = pageMat;
    const edgeMat = new THREE.MeshStandardMaterial({ color: '#e5dfd1', roughness: 0.9 });

    // Back cover & block of pages
    const backCover = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.6, 0.1), navyMat);
    backCover.position.set(0, 0, -0.22);
    bookGroup.add(backCover);

    const pageBlock = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.48, 0.32), [
      edgeMat, edgeMat, edgeMat, edgeMat, pageMat, edgeMat,
    ]);
    pageBlock.position.set(0.02, 0, -0.02);
    bookGroup.add(pageBlock);

    // Spine
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.6, 0.5), brassMat);
    spine.position.set(-1.02, 0, -0.02);
    bookGroup.add(spine);

    // Hinged front cover
    const coverPivot = new THREE.Group();
    coverPivot.position.set(-1.0, 0, 0.16);
    const frontCover = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.6, 0.1), [
      navyMat, navyMat, navyMat, navyMat, frontCoverMat, navyMat,
    ]);
    frontCover.position.set(1.05, 0, 0);
    coverPivot.add(frontCover);
    bookGroup.add(coverPivot);

    let currentAngle = openRef.current ? -2.35 : 0;
    coverPivot.rotation.y = currentAngle;

    let rafId = 0;
    const tick = () => {
      rafId = 0;
      const target = openRef.current ? -2.35 : 0;
      const diff = target - currentAngle;
      if (Math.abs(diff) > 0.01) {
        currentAngle += diff * 0.18;
        coverPivot.rotation.y = currentAngle;
        renderer.render(scene, camera);
        rafId = requestAnimationFrame(tick);
      } else {
        currentAngle = target;
        coverPivot.rotation.y = currentAngle;
        renderer.render(scene, camera);
      }
    };
    const startAnim = () => {
      if (!rafId) rafId = requestAnimationFrame(tick);
    };
    requestAnimRef.current = startAnim;
    renderer.render(scene, camera);

    const ro = new ResizeObserver(() => {
      const w = Math.max(180, host.clientWidth);
      const h = Math.max(160, host.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(scene, camera);
    });
    ro.observe(host);

    return () => {
      ro.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
      coverTex.dispose();
      pageMat.map?.dispose();
      navyMat.dispose();
      brassMat.dispose();
      frontCoverMat.dispose();
      pageMat.dispose();
      edgeMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
      pageMatRef.current = null;
    };
  }, []);

  return (
    <div
      data-testid="architect-codex-3d"
      className="relative rounded-xl overflow-hidden border border-morning-border dark:border-dusk-border bg-[#dfe7ef]"
      style={{ height: '240px' }}
    >
      <div ref={hostRef} className="w-full h-full" />
      <button
        type="button"
        onClick={onToggleOpen}
        className="absolute bottom-2.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-lg text-[11px] font-semibold bg-[#1F3F5B] text-[#F4F1EA] hover:bg-[#163047] cursor-pointer"
      >
        {open ? 'Close Codex' : 'Open Codex'}
      </button>
    </div>
  );
}
