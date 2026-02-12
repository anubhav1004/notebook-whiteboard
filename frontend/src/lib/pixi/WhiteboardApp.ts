/**
 * Pixi.js application for the whiteboard canvas.
 * Enhanced with handwriting-style animations, auto-scroll, mouse-wheel scroll, and smooth drawing.
 */

import * as PIXI from 'pixi.js';
import { RenderTimeline, RenderCommand, PlaybackState } from '../types';

interface TextStyle {
  fontSize: number;
  fontFamily: string;
  fill: string;
  fontWeight?: string;
}

// Use handwriting-style fonts where appropriate
const HANDWRITING_FONT = '"Patrick Hand", "Comic Sans MS", cursive';
const MONO_FONT = '"JetBrains Mono", "Fira Code", "Courier New", monospace';

const TEXT_STYLES: Record<string, TextStyle> = {
  heading: { fontSize: 26, fontFamily: HANDWRITING_FONT, fill: '#1a1a2e', fontWeight: 'bold' },
  body: { fontSize: 18, fontFamily: HANDWRITING_FONT, fill: '#333333' },
  equation: { fontSize: 20, fontFamily: MONO_FONT, fill: '#0f3460' },
  step_header: { fontSize: 18, fontFamily: HANDWRITING_FONT, fill: '#1a1a2e', fontWeight: 'bold' },
  substitution: { fontSize: 18, fontFamily: MONO_FONT, fill: '#555555' },
  result: { fontSize: 20, fontFamily: MONO_FONT, fill: '#e94560', fontWeight: 'bold' },
  answer: { fontSize: 22, fontFamily: HANDWRITING_FONT, fill: '#16a085', fontWeight: 'bold' },
};

// Easing function
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

// Animation tracking
interface ActiveAnimation {
  startTime: number;
  duration: number;
  onUpdate: (progress: number) => void;
  onComplete: () => void;
}

export class WhiteboardApp {
  private app: PIXI.Application;
  private container: PIXI.Container;
  private notebookBg: PIXI.Graphics;
  private timeline: RenderTimeline | null = null;
  private currentTime: number = 0;
  private playbackState: PlaybackState = 'idle';
  private speed: number = 1;
  private lastFrameTime: number = 0;
  private onStateChange: ((state: PlaybackState, time: number) => void) | null = null;
  private executedCommands: Set<number> = new Set();
  private animations: Map<number, ActiveAnimation> = new Map();
  private animationId: number = 0;
  private maxY: number = 0; // Track the lowest point of content
  private viewportHeight: number = 0;
  private viewportWidth: number = 0;
  private targetScrollY: number = 0;
  private currentScrollY: number = 0;
  private manualScrollEnabled: boolean = true;
  private autoScrollEnabled: boolean = true;
  private totalContentHeight: number = 1500; // Will grow as content is added
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement, width: number, height: number) {
    this.viewportHeight = height;
    this.viewportWidth = width;
    this.canvas = canvas;

    this.app = new PIXI.Application({
      view: canvas,
      width,
      height,
      backgroundColor: 0xfdf6e3,
      antialias: true,
      resolution: window.devicePixelRatio || 1,
      autoDensity: true,
    });

    // Create scrollable container
    this.container = new PIXI.Container();
    this.app.stage.addChild(this.container);

    // Draw notebook background (will be extended as needed)
    this.notebookBg = new PIXI.Graphics();
    this.container.addChild(this.notebookBg);
    this.drawNotebookLines(height * 3); // Start with 3x viewport height

    // Set up mouse wheel scrolling
    this.setupWheelScroll();

    // Start the update loop
    this.app.ticker.add(this.update.bind(this));
  }

  private setupWheelScroll(): void {
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();

      // Allow manual scrolling when paused or idle, or after playback finished
      if (this.playbackState !== 'playing' || !this.autoScrollEnabled) {
        const scrollAmount = e.deltaY;
        const maxScroll = Math.max(0, this.totalContentHeight - this.viewportHeight + 100);

        this.targetScrollY = Math.max(-maxScroll, Math.min(0, this.targetScrollY - scrollAmount));
        this.manualScrollEnabled = true;
      }
    };

    this.canvas.addEventListener('wheel', handleWheel, { passive: false });
  }

  private drawNotebookLines(height: number): void {
    this.notebookBg.clear();

    // Background
    this.notebookBg.beginFill(0xfdf6e3);
    this.notebookBg.drawRect(0, 0, this.viewportWidth, height);
    this.notebookBg.endFill();

    // Horizontal lines
    this.notebookBg.lineStyle(1, 0xd4c4a8, 0.5);
    for (let y = 40; y < height; y += 30) {
      this.notebookBg.moveTo(0, y);
      this.notebookBg.lineTo(this.viewportWidth, y);
    }

    // Left margin line (red)
    this.notebookBg.lineStyle(2, 0xe8b4b4, 0.7);
    this.notebookBg.moveTo(40, 0);
    this.notebookBg.lineTo(40, height);

    this.totalContentHeight = Math.max(this.totalContentHeight, height);
  }

  setTimeline(timeline: RenderTimeline): void {
    this.timeline = timeline;
    this.reset();
  }

  setOnStateChange(callback: (state: PlaybackState, time: number) => void): void {
    this.onStateChange = callback;
  }

  play(): void {
    if (this.playbackState === 'finished') {
      this.reset();
    }
    this.playbackState = 'playing';
    this.lastFrameTime = performance.now();
    this.manualScrollEnabled = false; // Disable manual scroll during playback
    this.autoScrollEnabled = true;
    this.notifyStateChange();
  }

  pause(): void {
    this.playbackState = 'paused';
    this.manualScrollEnabled = true; // Enable manual scroll when paused
    this.notifyStateChange();
  }

  stop(): void {
    this.reset();
    this.playbackState = 'idle';
    this.manualScrollEnabled = true;
    this.notifyStateChange();
  }

  reset(): void {
    this.currentTime = 0;
    this.executedCommands.clear();
    this.animations.clear();
    this.maxY = 0;
    this.targetScrollY = 0;
    this.currentScrollY = 0;
    this.container.y = 0;
    this.manualScrollEnabled = true;
    this.autoScrollEnabled = true;

    // Remove all children except notebook background
    while (this.container.children.length > 1) {
      const child = this.container.children[this.container.children.length - 1];
      this.container.removeChild(child);
      child.destroy();
    }

    // Reset notebook background
    this.drawNotebookLines(this.viewportHeight * 3);
    this.playbackState = 'idle';
  }

  setSpeed(speed: number): void {
    this.speed = speed;
  }

  getPlaybackState(): PlaybackState {
    return this.playbackState;
  }

  getCurrentTime(): number {
    return this.currentTime;
  }

  getTotalDuration(): number {
    return this.timeline?.total_duration_ms || 0;
  }

  private notifyStateChange(): void {
    if (this.onStateChange) {
      this.onStateChange(this.playbackState, this.currentTime);
    }
  }

  private updateMaxY(y: number): void {
    if (y > this.maxY) {
      this.maxY = y;
      this.totalContentHeight = Math.max(this.totalContentHeight, y + 200);

      // Extend notebook background if needed
      const currentBgHeight = this.notebookBg.height;
      if (this.maxY > currentBgHeight - 200) {
        this.drawNotebookLines(this.maxY + 500);
      }

      // Auto-scroll if content goes below viewport (only during playback)
      if (this.autoScrollEnabled && this.playbackState === 'playing') {
        const scrollThreshold = this.viewportHeight - 150;
        if (this.maxY + this.currentScrollY > scrollThreshold) {
          this.targetScrollY = -(this.maxY - scrollThreshold + 100);
        }
      }
    }
  }

  private update(): void {
    // Smooth scroll animation (always active)
    if (Math.abs(this.targetScrollY - this.currentScrollY) > 1) {
      this.currentScrollY += (this.targetScrollY - this.currentScrollY) * 0.1;
      this.container.y = this.currentScrollY;
    }

    if (this.playbackState !== 'playing' || !this.timeline) {
      return;
    }

    const now = performance.now();
    const delta = (now - this.lastFrameTime) * this.speed;
    this.lastFrameTime = now;
    this.currentTime += delta;

    // Execute commands that are due
    for (let i = 0; i < this.timeline.commands.length; i++) {
      if (this.executedCommands.has(i)) continue;

      const command = this.timeline.commands[i];
      if (this.currentTime >= command.start_ms) {
        this.executeCommand(command, i);
        this.executedCommands.add(i);
      }
    }

    // Update all active animations
    const toRemove: number[] = [];
    this.animations.forEach((anim, id) => {
      const elapsed = this.currentTime - anim.startTime;
      const progress = Math.min(elapsed / anim.duration, 1);
      const easedProgress = easeOutCubic(progress);

      anim.onUpdate(easedProgress);

      if (progress >= 1) {
        anim.onComplete();
        toRemove.push(id);
      }
    });
    toRemove.forEach(id => this.animations.delete(id));

    // Check if finished
    if (this.currentTime >= this.timeline.total_duration_ms) {
      // Complete remaining animations
      this.animations.forEach(anim => {
        anim.onUpdate(1);
        anim.onComplete();
      });
      this.animations.clear();
      this.playbackState = 'finished';
      this.manualScrollEnabled = true;
      this.notifyStateChange();
    }
  }

  private addAnimation(duration: number, onUpdate: (p: number) => void, onComplete: () => void): number {
    const id = this.animationId++;
    this.animations.set(id, {
      startTime: this.currentTime,
      duration,
      onUpdate,
      onComplete,
    });
    return id;
  }

  private executeCommand(command: RenderCommand, index: number): void {
    switch (command.type) {
      case 'write_text':
        this.writeText(command);
        break;
      case 'draw_line':
        this.drawLine(command);
        break;
      case 'draw_vector':
        this.drawVector(command);
        break;
      case 'draw_arc':
        this.drawArc(command);
        break;
      case 'scroll':
        // Handled by auto-scroll now
        break;
    }
  }

  private writeText(command: RenderCommand): void {
    const { text, x, y, style, color, maxWidth } = command.params as {
      text: string;
      x: number;
      y: number;
      style: string;
      color: string;
      maxWidth?: number;
    };

    const textStyle = TEXT_STYLES[style] || TEXT_STYLES.body;
    const pixiStyle = new PIXI.TextStyle({
      fontFamily: textStyle.fontFamily,
      fontSize: textStyle.fontSize,
      fill: color || textStyle.fill,
      fontWeight: (textStyle.fontWeight || 'normal') as PIXI.TextStyleFontWeight,
      wordWrap: !!maxWidth,
      wordWrapWidth: maxWidth || 500,
      letterSpacing: 0.5,
    });

    const textObj = new PIXI.Text('', pixiStyle);
    textObj.x = x;
    textObj.y = y;
    this.container.addChild(textObj);

    // Cursor for writing effect
    const cursorColor = parseInt((color || textStyle.fill).replace('#', ''), 16);
    const cursor = new PIXI.Graphics();
    cursor.beginFill(cursorColor);
    cursor.drawRect(0, 0, 2, textStyle.fontSize);
    cursor.endFill();
    cursor.x = x;
    cursor.y = y;
    this.container.addChild(cursor);

    // Update max Y for auto-scroll
    this.updateMaxY(y + textStyle.fontSize + 10);

    let lastCharCount = 0;

    this.addAnimation(
      command.duration_ms,
      (progress) => {
        const charCount = Math.floor(progress * text.length);
        if (charCount !== lastCharCount) {
          textObj.text = text.substring(0, charCount);
          lastCharCount = charCount;

          // Update cursor position
          if (textObj.text.length > 0) {
            const metrics = PIXI.TextMetrics.measureText(textObj.text, pixiStyle);
            cursor.x = x + metrics.width + 2;
          }
        }
        // Blink cursor
        cursor.alpha = Math.sin(this.currentTime * 0.01) > 0 ? 1 : 0.3;
      },
      () => {
        textObj.text = text;
        this.container.removeChild(cursor);
        cursor.destroy();
      }
    );
  }

  private drawLine(command: RenderCommand): void {
    const { x1, y1, x2, y2, color, lineWidth } = command.params as {
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      color: string;
      lineWidth: number;
    };

    const colorNum = parseInt(color.replace('#', ''), 16);
    const lineGraphics = new PIXI.Graphics();
    this.container.addChild(lineGraphics);

    this.updateMaxY(Math.max(y1, y2) + 10);

    this.addAnimation(
      command.duration_ms,
      (progress) => {
        lineGraphics.clear();
        lineGraphics.lineStyle(lineWidth, colorNum);
        lineGraphics.moveTo(x1, y1);
        lineGraphics.lineTo(
          x1 + (x2 - x1) * progress,
          y1 + (y2 - y1) * progress
        );
      },
      () => {
        lineGraphics.clear();
        lineGraphics.lineStyle(lineWidth, colorNum);
        lineGraphics.moveTo(x1, y1);
        lineGraphics.lineTo(x2, y2);
      }
    );
  }

  private drawVector(command: RenderCommand): void {
    const { x1, y1, x2, y2, color, lineWidth, label } = command.params as {
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      color: string;
      lineWidth: number;
      label?: string;
    };

    const colorNum = parseInt(color.replace('#', ''), 16);
    const vectorGraphics = new PIXI.Graphics();
    this.container.addChild(vectorGraphics);

    let labelText: PIXI.Text | null = null;
    if (label) {
      const labelStyle = new PIXI.TextStyle({
        fontFamily: HANDWRITING_FONT,
        fontSize: 16,
        fill: color,
        fontWeight: 'bold',
      });
      labelText = new PIXI.Text(label, labelStyle);
      labelText.x = x2 + 8;
      labelText.y = y2 - 25;
      labelText.alpha = 0;
      this.container.addChild(labelText);
    }

    const angle = Math.atan2(y2 - y1, x2 - x1);
    const arrowLength = 14;
    const arrowAngle = Math.PI / 6;

    this.updateMaxY(Math.max(y1, y2) + 30);

    this.addAnimation(
      command.duration_ms,
      (progress) => {
        vectorGraphics.clear();
        vectorGraphics.lineStyle(lineWidth, colorNum);

        // Line grows to full length at 80% progress
        const lineProgress = Math.min(progress * 1.25, 1);
        const cx = x1 + (x2 - x1) * lineProgress;
        const cy = y1 + (y2 - y1) * lineProgress;

        vectorGraphics.moveTo(x1, y1);
        vectorGraphics.lineTo(cx, cy);

        // Arrowhead appears after 70%
        if (progress > 0.7) {
          const arrowProgress = (progress - 0.7) / 0.3;
          vectorGraphics.moveTo(x2, y2);
          vectorGraphics.lineTo(
            x2 - arrowLength * arrowProgress * Math.cos(angle - arrowAngle),
            y2 - arrowLength * arrowProgress * Math.sin(angle - arrowAngle)
          );
          vectorGraphics.moveTo(x2, y2);
          vectorGraphics.lineTo(
            x2 - arrowLength * arrowProgress * Math.cos(angle + arrowAngle),
            y2 - arrowLength * arrowProgress * Math.sin(angle + arrowAngle)
          );
        }

        // Label fades in after 80%
        if (labelText && progress > 0.8) {
          labelText.alpha = (progress - 0.8) / 0.2;
        }
      },
      () => {
        vectorGraphics.clear();
        vectorGraphics.lineStyle(lineWidth, colorNum);
        vectorGraphics.moveTo(x1, y1);
        vectorGraphics.lineTo(x2, y2);
        vectorGraphics.moveTo(x2, y2);
        vectorGraphics.lineTo(
          x2 - arrowLength * Math.cos(angle - arrowAngle),
          y2 - arrowLength * Math.sin(angle - arrowAngle)
        );
        vectorGraphics.moveTo(x2, y2);
        vectorGraphics.lineTo(
          x2 - arrowLength * Math.cos(angle + arrowAngle),
          y2 - arrowLength * Math.sin(angle + arrowAngle)
        );
        if (labelText) labelText.alpha = 1;
      }
    );
  }

  private drawArc(command: RenderCommand): void {
    const { startX, startY, v0, angle, g, color, lineWidth, scale } = command.params as {
      startX: number;
      startY: number;
      v0: number;
      angle: number;
      g: number;
      color: string;
      lineWidth: number;
      scale: number;
    };

    const colorNum = parseInt(color.replace('#', ''), 16);
    const theta = (angle * Math.PI) / 180;
    const v0x = v0 * Math.cos(theta);
    const v0y = v0 * Math.sin(theta);
    const totalTime = (2 * v0y) / g;
    const numPoints = 60;

    const arcGraphics = new PIXI.Graphics();
    this.container.addChild(arcGraphics);

    // Moving projectile dot
    const dot = new PIXI.Graphics();
    dot.beginFill(0xe94560);
    dot.drawCircle(0, 0, 6);
    dot.endFill();
    dot.beginFill(0xe94560, 0.3);
    dot.drawCircle(0, 0, 10);
    dot.endFill();
    dot.x = startX;
    dot.y = startY;
    this.container.addChild(dot);

    // Pre-calculate trajectory
    const points: { x: number; y: number }[] = [];
    for (let i = 0; i <= numPoints; i++) {
      const t = (i / numPoints) * totalTime;
      const px = v0x * t;
      const py = v0y * t - 0.5 * g * t * t;
      points.push({
        x: startX + px * scale,
        y: startY - py * scale,
      });
    }

    this.updateMaxY(startY + 50);

    this.addAnimation(
      command.duration_ms,
      (progress) => {
        const idx = Math.floor(progress * numPoints);

        // Draw trajectory
        arcGraphics.clear();
        arcGraphics.lineStyle(lineWidth, colorNum, 0.7);
        arcGraphics.moveTo(points[0].x, points[0].y);
        for (let i = 1; i <= idx && i < points.length; i++) {
          arcGraphics.lineTo(points[i].x, points[i].y);
        }

        // Update dot with interpolation
        const exactIdx = progress * numPoints;
        const lo = Math.floor(exactIdx);
        const hi = Math.min(lo + 1, points.length - 1);
        const t = exactIdx - lo;
        dot.x = points[lo].x + (points[hi].x - points[lo].x) * t;
        dot.y = points[lo].y + (points[hi].y - points[lo].y) * t;

        // Pulse
        dot.scale.set(1 + Math.sin(this.currentTime * 0.015) * 0.1);
      },
      () => {
        arcGraphics.clear();
        arcGraphics.lineStyle(lineWidth, colorNum);
        arcGraphics.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
          arcGraphics.lineTo(points[i].x, points[i].y);
        }
        const last = points[points.length - 1];
        dot.x = last.x;
        dot.y = last.y;
        dot.scale.set(1);
        dot.alpha = 0.5;
      }
    );
  }

  // Manual scroll methods
  scrollTo(y: number): void {
    const maxScroll = Math.max(0, this.totalContentHeight - this.viewportHeight + 100);
    this.targetScrollY = Math.max(-maxScroll, Math.min(0, -y));
  }

  scrollBy(delta: number): void {
    const maxScroll = Math.max(0, this.totalContentHeight - this.viewportHeight + 100);
    this.targetScrollY = Math.max(-maxScroll, Math.min(0, this.targetScrollY - delta));
  }

  getScrollPosition(): number {
    return -this.currentScrollY;
  }

  getContentHeight(): number {
    return this.totalContentHeight;
  }

  destroy(): void {
    this.app.destroy(true, { children: true, texture: true });
  }

  resize(width: number, height: number): void {
    this.viewportHeight = height;
    this.viewportWidth = width;
    this.app.renderer.resize(width, height);
  }
}
