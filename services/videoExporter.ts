import { FrameData } from "../types";

const WIDTH = 1920;
const HEIGHT = 1080;
const FPS = 30;

// Helper to load image
const loadImage = (url: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
    img.src = url;
  });
};

// Helper to draw rounded rect
const roundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  if (w < 2 * r) r = w / 2;
  if (h < 2 * r) r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  return ctx;
};

// The Cat Watermark URL (Same as VideoPlayer)
const WATERMARK_URL = "https://img.freepik.com/free-psd/3d-rendering-cat-avatar-isolated_23-2151854449.jpg?w=740&t=st=1709900000~exp=1709900600~hmac=fake_token";

export const exportVideo = async (
  frames: FrameData[], 
  onProgress: (percent: number) => void
): Promise<Blob> => {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");

  if (!ctx) throw new Error("Could not create canvas context");

  // Determine mime type
  const mimeType = MediaRecorder.isTypeSupported("video/mp4") 
    ? "video/mp4" 
    : "video/webm;codecs=vp9";

  const stream = canvas.captureStream(FPS);
  const recorder = new MediaRecorder(stream, {
    mimeType: mimeType,
    videoBitsPerSecond: 5000000 // 5 Mbps for good quality
  });

  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const recordingPromise = new Promise<Blob>((resolve) => {
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType });
      resolve(blob);
    };
  });

  recorder.start();

  // Preload Watermark
  let watermarkImg: HTMLImageElement | null = null;
  try {
    watermarkImg = await loadImage(WATERMARK_URL);
  } catch (e) {
    console.warn("Could not load watermark for export");
  }

  // Draw loop
  const FRAME_DURATION = 5000; // 5 seconds per slide
  const TOTAL_DURATION = frames.length * FRAME_DURATION;
  const STEPS_PER_SLIDE = (FRAME_DURATION / 1000) * FPS; // e.g. 5 * 30 = 150 frames to draw

  for (let i = 0; i < frames.length; i++) {
    const frame = frames[i];
    
    // Load frame image
    let bgImg: HTMLImageElement;
    try {
      // Use proxy or high-res URL if available, fallback to placeholder
      bgImg = await loadImage(frame.imageUrl || `https://picsum.photos/seed/${frame.id}/1920/1080`);
    } catch (e) {
        console.error("Failed to load bg", e);
        // Create a black placeholder
        bgImg = new Image();
    }

    // Draw this slide for N seconds (simulated by drawing multiple frames)
    // Optimization: Since we are recording a stream, we can't just draw once. 
    // We have to keep the canvas active or use a timer.
    // To ensure exact timing for the recorder, we'll use a realtime loop helper.
    
    // Actually, simpler approach for browser export:
    // We draw the frame, and we wait. The recorder captures what is on the canvas.
    
    // Draw the static content for this frame once
    // 1. Background
    ctx.globalAlpha = 1;
    // Simple "cover" fit
    const hRatio = canvas.width / bgImg.width;
    const vRatio = canvas.height / bgImg.height;
    const ratio = Math.max(hRatio, vRatio);
    const centerShift_x = (canvas.width - bgImg.width * ratio) / 2;
    const centerShift_y = (canvas.height - bgImg.height * ratio) / 2;
    
    // We will do a slight zoom effect loop here to simulate the video
    const startTime = performance.now();
    
    // We need to loop for FRAME_DURATION ms
    while (performance.now() - startTime < FRAME_DURATION) {
      const elapsed = performance.now() - startTime;
      const progress = elapsed / FRAME_DURATION; // 0 to 1
      
      // Calculate Zoom (1.0 to 1.1)
      const scale = 1.0 + (progress * 0.1);
      
      // Clear
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      
      // Draw BG with Zoom
      ctx.save();
      ctx.translate(WIDTH/2, HEIGHT/2);
      ctx.scale(scale, scale);
      ctx.translate(-WIDTH/2, -HEIGHT/2);
      ctx.drawImage(bgImg, 0, 0, bgImg.width, bgImg.height, centerShift_x, centerShift_y, bgImg.width * ratio, bgImg.height * ratio);
      ctx.restore();

      // Overlays (Gradients)
      const gradBottom = ctx.createLinearGradient(0, HEIGHT/2, 0, HEIGHT);
      gradBottom.addColorStop(0, "rgba(2, 6, 23, 0)"); // slate-950 transparent
      gradBottom.addColorStop(1, "rgba(2, 6, 23, 0.9)");
      ctx.fillStyle = gradBottom;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      
      const gradLeft = ctx.createLinearGradient(0, 0, WIDTH, 0);
      gradLeft.addColorStop(0, "rgba(2, 6, 23, 0.5)");
      gradLeft.addColorStop(1, "rgba(2, 6, 23, 0)");
      ctx.fillStyle = gradLeft;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Draw Watermark (Bottom Right)
      if (watermarkImg) {
        const wmSize = 100;
        const wmX = WIDTH - wmSize - 40;
        const wmY = HEIGHT - wmSize - 40;
        
        ctx.save();
        ctx.beginPath();
        ctx.arc(wmX + wmSize/2, wmY + wmSize/2, wmSize/2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(watermarkImg, wmX, wmY, wmSize, wmSize);
        ctx.restore();
        
        // Border for watermark
        ctx.beginPath();
        ctx.arc(wmX + wmSize/2, wmY + wmSize/2, wmSize/2, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255,255,255,0.3)";
        ctx.lineWidth = 4;
        ctx.stroke();
      }

      // Draw Text Content based on Type
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      
      // Top Header
      ctx.font = "bold 30px 'Oswald', sans-serif";
      ctx.fillStyle = "#34d399"; // emerald-400
      ctx.fillText("2025 赛季", WIDTH - 200, 50);

      if (frame.type === 'intro') {
        // Intro Frame
        ctx.textAlign = "center";
        
        // Title
        ctx.font = "bold 180px 'Oswald', sans-serif";
        ctx.fillStyle = "white";
        ctx.shadowColor = "rgba(0,0,0,0.8)";
        ctx.shadowBlur = 20;
        ctx.fillText("2025 目标", WIDTH / 2, 350);
        
        // Badge
        const badgeW = 400;
        const badgeH = 100;
        ctx.fillStyle = "rgba(5, 150, 105, 0.9)"; // emerald-600
        roundRect(ctx, WIDTH/2 - badgeW/2, 580, badgeW, badgeH, 50);
        ctx.fill();
        
        ctx.font = "bold 60px 'Oswald', sans-serif";
        ctx.fillStyle = "white";
        ctx.shadowBlur = 0;
        ctx.fillText(`${Math.round(frame.cumulativeDistance)} KM`, WIDTH/2, 600);
        
        ctx.font = "40px 'Noto Sans SC', sans-serif";
        ctx.fillStyle = "#e2e8f0"; // slate-200
        ctx.fillText("全年跑步旅程规划", WIDTH/2, 720);

      } else {
        // Month Frame
        ctx.textAlign = "left";
        
        // Month Name
        ctx.font = "bold 300px 'Oswald', sans-serif";
        ctx.fillStyle = "rgba(255,255,255,0.95)";
        ctx.shadowColor = "rgba(0,0,0,0.5)";
        ctx.shadowBlur = 30;
        ctx.fillText(frame.name, 50, 350);
        
        // Metrics Boxes
        // 1. Monthly (Bottom Left)
        const box1X = 50;
        const boxY = HEIGHT - 200;
        const boxW = 350;
        const boxH = 150;
        
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        roundRect(ctx, box1X, boxY, boxW, boxH, 20);
        ctx.fill();
        // Green accent line
        ctx.fillStyle = "#10b981";
        ctx.fillRect(box1X, boxY, 6, boxH);
        
        ctx.fillStyle = "#6ee7b7"; // emerald-300
        ctx.font = "bold 24px 'Noto Sans SC', sans-serif";
        ctx.fillText("本月跑量", box1X + 30, boxY + 20);
        
        ctx.fillStyle = "white";
        ctx.font = "bold 80px 'Oswald', sans-serif";
        ctx.fillText(Math.round(frame.monthlyDistance).toString(), box1X + 30, boxY + 50);
        ctx.fillStyle = "#10b981";
        ctx.font = "bold 30px 'Oswald', sans-serif";
        ctx.fillText("KM", box1X + 30 + ctx.measureText(Math.round(frame.monthlyDistance).toString()).width + 10, boxY + 95);

        // 2. Cumulative (Bottom Right)
        const box2W = 350;
        // Shift left by 120px to avoid cat
        const box2X = WIDTH - box2W - 140; 
        
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        roundRect(ctx, box2X, boxY, box2W, boxH, 20);
        ctx.fill();
        // Blue accent line (right)
        ctx.fillStyle = "#0ea5e9";
        ctx.fillRect(box2X + box2W - 6, boxY, 6, boxH);
        
        ctx.textAlign = "right";
        ctx.fillStyle = "#7dd3fc"; // sky-300
        ctx.font = "bold 24px 'Noto Sans SC', sans-serif";
        ctx.fillText("累计跑量", box2X + box2W - 30, boxY + 20);
        
        ctx.fillStyle = "white";
        ctx.font = "bold 80px 'Oswald', sans-serif";
        const distStr = Math.round(frame.cumulativeDistance).toString();
        ctx.fillText(distStr, box2X + box2W - 70, boxY + 50); // space for KM
        
        ctx.fillStyle = "#0ea5e9";
        ctx.font = "bold 30px 'Oswald', sans-serif";
        ctx.fillText("KM", box2X + box2W - 20, boxY + 95);
      }

      // Wait for next animation frame roughly (30fps)
      // Since we are in an async function, we can just await a timeout
      // to not block the main thread entirely, but keep the loop tight
      await new Promise(r => setTimeout(r, 1000 / FPS));
      
      // Update progress for UI
      const totalProgress = ((i * FRAME_DURATION + elapsed) / TOTAL_DURATION) * 100;
      onProgress(Math.min(totalProgress, 99));
    }
  }

  recorder.stop();
  return recordingPromise;
};