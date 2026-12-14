"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type * as THREE from "three";

type CertificateRevealProps = {
  src: string;
  alt: string;
};

const planeVertexShader = `
varying vec2 vUv;
uniform float uProgress;
uniform vec2 uZoomScale;

void main() {
  vUv = uv;
  vec3 pos = position;
  float wave = cos(uProgress * 1.5707963);
  float ripple = sin(length(uv - 0.5) * 15.0 + uProgress * 12.0) * 0.5 + 0.5;
  pos.xy *= mix(vec2(1.0), uZoomScale + wave * ripple, uProgress);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`;

const planeFragmentShader = `
uniform sampler2D uTexture;
uniform vec2 uFrameSize;
uniform vec2 uImageSize;
uniform float uProgress;
varying vec2 vUv;

vec2 coverUv(vec2 uv, vec2 frameSize, vec2 imageSize) {
  float frameRatio = frameSize.x / frameSize.y;
  float imageRatio = imageSize.x / imageSize.y;
  vec2 scaledSize = frameRatio < imageRatio
    ? vec2(imageSize.x * frameSize.y / imageSize.y, frameSize.y)
    : vec2(frameSize.x, imageSize.y * frameSize.x / imageSize.x);
  vec2 offset = frameRatio < imageRatio
    ? vec2((scaledSize.x - frameSize.x) * 0.5, 0.0) / scaledSize
    : vec2(0.0, (scaledSize.y - frameSize.y) * 0.5) / scaledSize;
  return uv * frameSize / scaledSize + offset;
}

void main() {
  vec2 uv = coverUv(vUv, uFrameSize, uImageSize);
  vec2 direction = uv - 0.5;
  float split = sin(uProgress * 3.14159265) * 0.025;
  float red = texture2D(uTexture, uv + direction * split).r;
  float green = texture2D(uTexture, uv).g;
  float blue = texture2D(uTexture, uv - direction * split).b;
  gl_FragColor = vec4(red, green, blue, 1.0);
}
`;

const postVertexShader = `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const postFragmentShader = `
uniform sampler2D uScene;
uniform float uThickness;
varying vec2 vUv;

void main() {
  vec2 direction = vUv - 0.5;
  vec4 red = texture2D(uScene, vUv + direction * uThickness * 0.06);
  vec4 green = texture2D(uScene, vUv + direction * uThickness * 0.02);
  vec4 blue = texture2D(uScene, vUv - direction * uThickness * 0.06);
  gl_FragColor = vec4(red.r, green.g, blue.b, max(red.a, max(green.a, blue.a)));
}
`;

export default function CertificateReveal({
  src,
  alt,
}: CertificateRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [animationReady, setAnimationReady] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const previewContainer: HTMLDivElement = container;

    let disposed = false;
    let frameId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let texture: THREE.Texture | null = null;
    let planeGeometry: THREE.PlaneGeometry | null = null;
    let planeMaterial: THREE.ShaderMaterial | null = null;
    let postGeometry: THREE.PlaneGeometry | null = null;
    let postMaterial: THREE.ShaderMaterial | null = null;
    let renderTarget: THREE.WebGLRenderTarget | null = null;
    let observer: ResizeObserver | null = null;
    let width = 0;
    let height = 0;
    let textureLoaded = false;
    let animationStarted = false;
    let progress = 0;

    async function initialize() {
      let THREE: typeof import("three");
      try {
        THREE = await import("three");
      } catch (error) {
        if (!disposed) {
          console.error("Unable to load the certificate animation.", error);
        }
        return;
      }

      if (disposed) return;

      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        });
      } catch (error) {
        console.error(
          "Unable to initialize WebGL for the certificate animation.",
          error,
        );
        return;
      }

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 0);

      const canvas = renderer.domElement;
      canvas.setAttribute("aria-hidden", "true");
      Object.assign(canvas.style, {
        position: "absolute",
        inset: "0",
        width: "100%",
        height: "100%",
        pointerEvents: "none",
      });
      previewContainer.appendChild(canvas);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000);
      camera.position.z = 5;

      const uniforms = {
        uTexture: { value: null as THREE.Texture | null },
        uProgress: { value: 0 },
        uZoomScale: { value: new THREE.Vector2(1, 1) },
        uFrameSize: { value: new THREE.Vector2(1, 1) },
        uImageSize: { value: new THREE.Vector2(1, 1) },
      };
      planeGeometry = new THREE.PlaneGeometry(1, 1, 30, 30);
      planeMaterial = new THREE.ShaderMaterial({
        vertexShader: planeVertexShader,
        fragmentShader: planeFragmentShader,
        uniforms,
        transparent: true,
      });
      const plane = new THREE.Mesh(planeGeometry, planeMaterial);
      scene.add(plane);

      renderTarget = new THREE.WebGLRenderTarget(1, 1, {
        depthBuffer: true,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
      });
      postGeometry = new THREE.PlaneGeometry(2, 2);
      postMaterial = new THREE.ShaderMaterial({
        vertexShader: postVertexShader,
        fragmentShader: postFragmentShader,
        uniforms: {
          uScene: { value: renderTarget.texture },
          uThickness: { value: 0 },
        },
        transparent: true,
        depthTest: false,
        depthWrite: false,
      });
      const postScene = new THREE.Scene();
      const postCamera = new THREE.Camera();
      const postPlane = new THREE.Mesh(postGeometry, postMaterial);
      postPlane.frustumCulled = false;
      postScene.add(postPlane);

      const closedSize = new THREE.Vector2();
      const openedSize = new THREE.Vector2();
      const frameSize = new THREE.Vector2();
      const viewportHeight =
        2 * Math.tan((75 * Math.PI) / 360) * camera.position.z;

      const render = (amount: number) => {
        if (!renderer || !renderTarget || !postMaterial) return;
        progress = amount;
        uniforms.uProgress.value = amount;
        frameSize.copy(closedSize).lerp(openedSize, amount);
        uniforms.uFrameSize.value.copy(frameSize);
        postMaterial.uniforms.uThickness.value =
          Math.sin(amount * Math.PI) * 1.5;

        renderer.setRenderTarget(renderTarget);
        renderer.clear();
        renderer.render(scene, camera);
        renderer.setRenderTarget(null);
        renderer.clear();
        renderer.render(postScene, postCamera);
      };

      const startAnimation = () => {
        if (!textureLoaded || animationStarted || !width || !height) return;
        animationStarted = true;

        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          render(1);
          setAnimationReady(true);
          return;
        }

        const startTime = performance.now();
        render(0);
        setAnimationReady(true);

        const animate = (now: number) => {
          const amount = Math.min((now - startTime) / 1500, 1);
          render(1 - Math.pow(1 - amount, 3));
          if (amount < 1) {
            frameId = window.requestAnimationFrame(animate);
          }
        };

        frameId = window.requestAnimationFrame(animate);
      };

      const resize = () => {
        if (!renderer || !renderTarget) return;
        const bounds = previewContainer.getBoundingClientRect();
        width = Math.round(bounds.width);
        height = Math.round(bounds.height);
        if (!width || !height) return;

        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        const pixelRatio = renderer.getPixelRatio();
        renderTarget.setSize(
          Math.round(width * pixelRatio),
          Math.round(height * pixelRatio),
        );

        const worldPerPixel = viewportHeight / height;
        const closedWidth = Math.min(width * 0.46, 360);
        const closedHeight = Math.min(height * 0.46, 220);
        closedSize.set(
          closedWidth * worldPerPixel,
          closedHeight * worldPerPixel,
        );
        openedSize.set(
          Math.max(1, width - 24) * worldPerPixel,
          Math.max(1, height - 24) * worldPerPixel,
        );
        uniforms.uZoomScale.value.set(
          openedSize.x / closedSize.x,
          openedSize.y / closedSize.y,
        );
        plane.scale.set(closedSize.x, closedSize.y, 1);

        if (textureLoaded && !animationStarted) {
          startAnimation();
        } else if (textureLoaded) {
          render(progress);
        }
      };

      observer = new ResizeObserver(resize);
      observer.observe(previewContainer);
      resize();

      const loader = new THREE.TextureLoader();
      loader.setCrossOrigin("anonymous");
      texture = loader.load(
        src,
        (loadedTexture) => {
          if (disposed) {
            loadedTexture.dispose();
            return;
          }
          texture = loadedTexture;
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.minFilter = THREE.LinearMipmapLinearFilter;
          texture.magFilter = THREE.LinearFilter;
          uniforms.uTexture.value = texture;
          uniforms.uImageSize.value.set(
            loadedTexture.image.width,
            loadedTexture.image.height,
          );
          textureLoaded = true;
          startAnimation();
        },
        undefined,
        (error) => {
          if (!disposed) {
            console.error("Unable to load certificate image for animation.", error);
          }
        },
      );
    }

    void initialize();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      observer?.disconnect();
      texture?.dispose();
      planeGeometry?.dispose();
      planeMaterial?.dispose();
      postGeometry?.dispose();
      postMaterial?.dispose();
      renderTarget?.dispose();
      renderer?.dispose();
      renderer?.domElement.remove();
    };
  }, [src]);

  return (
    <div
      ref={containerRef}
      className="relative mt-3 aspect-[1.91] max-h-[min(70dvh,460px)] w-full overflow-hidden rounded-xl bg-white"
    >
      <Image
        src={src}
        alt={alt}
        fill
        unoptimized
        sizes="(max-width: 810px) 100vw, 784px"
        className={`object-contain transition-opacity duration-150 motion-reduce:transition-none ${
          animationReady ? "opacity-0" : "opacity-100"
        }`}
      />
    </div>
  );
}
