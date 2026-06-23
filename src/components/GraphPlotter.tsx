import React, { useRef, useEffect, useState } from 'react';
import * as math from 'mathjs';
import { ZoomIn, ZoomOut, Move, RefreshCw, Plus, Trash2, Eye } from 'lucide-react';

interface PlotFunction {
  id: string;
  expression: string;
  color: string;
  visible: boolean;
}

export default function GraphPlotter() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [functions, setFunctions] = useState<PlotFunction[]>([
    { id: '1', expression: 'x^2', color: '#ec4899', visible: true },
    { id: '2', expression: 'sin(x)', color: '#3b82f6', visible: true },
    { id: '3', expression: 'cos(2 * x)', color: '#10b981', visible: true },
  ]);
  const [newExpr, setNewExpr] = useState('');
  
  // Coordinate boundaries
  const [viewport, setViewport] = useState({
    xMin: -10,
    xMax: 10,
    yMin: -10,
    yMax: 10,
  });

  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [isDrag, setIsDrag] = useState(false);

  // Preset colors
  const presetColors = ['#f43f5e', '#ef4444', '#f59e0b', '#10b981', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899'];

  // Redraw whenever viewport or list of functions changes
  useEffect(() => {
    drawGraph();
  }, [viewport, functions]);

  // Handle resizing of the canvas parent
  useEffect(() => {
    const handleResize = () => {
      drawGraph();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [viewport, functions]);

  const drawGraph = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Get actual displaying sizes
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    const width = rect.width;
    const height = rect.height;

    // Clear background
    ctx.fillStyle = document.documentElement.classList.contains('dark') ? '#0f172a' : '#f8fafc';
    ctx.fillRect(0, 0, width, height);

    // Helpers to maps coordinate to canvas pixels
    const toScreenX = (x: number) => {
      return ((x - viewport.xMin) / (viewport.xMax - viewport.xMin)) * width;
    };
    const toScreenY = (y: number) => {
      return (1 - (y - viewport.yMin) / (viewport.yMax - viewport.yMin)) * height;
    };
    const toMathX = (px: number) => {
      return viewport.xMin + (px / width) * (viewport.xMax - viewport.xMin);
    };

    // Draw Grid Lines
    ctx.strokeStyle = document.documentElement.classList.contains('dark') ? '#334155' : '#cbd5e1';
    ctx.lineWidth = 0.5;

    // Grid spacing calculation
    const xSpan = viewport.xMax - viewport.xMin;
    const ySpan = viewport.yMax - viewport.yMin;

    // Dynamic grid step size
    let xStep = Math.pow(10, Math.floor(Math.log10(xSpan))) / 2;
    if (xStep <= 0) xStep = 1;
    let yStep = Math.pow(10, Math.floor(Math.log10(ySpan))) / 2;
    if (yStep <= 0) yStep = 1;

    // Draw vertical grid
    const firstX = Math.ceil(viewport.xMin / xStep) * xStep;
    for (let x = firstX; x <= viewport.xMax; x += xStep) {
      if (Math.abs(x) < 1e-10) continue; // Skip axis line
      const px = toScreenX(x);
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, height);
      ctx.stroke();

      // Small numbers on vertical line coordinates
      ctx.fillStyle = '#64748b';
      ctx.font = '10px Interstate, system-ui, sans-serif';
      ctx.fillText(Number(x.toFixed(2)).toString(), px + 4, height - 8);
    }

    // Draw horizontal grid
    const firstY = Math.ceil(viewport.yMin / yStep) * yStep;
    for (let y = firstY; y <= viewport.yMax; y += yStep) {
      if (Math.abs(y) < 1e-10) continue; // Skip axis line
      const py = toScreenY(y);
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(width, py);
      ctx.stroke();

      // Numbers on horizontal lines
      ctx.fillStyle = '#64748b';
      ctx.font = '10px Interstate, system-ui, sans-serif';
      ctx.fillText(Number(y.toFixed(2)).toString(), 8, py - 4);
    }

    // Draw Main Axes X & Y
    ctx.strokeStyle = document.documentElement.classList.contains('dark') ? '#94a3b8' : '#475569';
    ctx.lineWidth = 1.5;

    // X Axis
    const originY = toScreenY(0);
    if (originY >= 0 && originY <= height) {
      ctx.beginPath();
      ctx.moveTo(0, originY);
      ctx.lineTo(width, originY);
      ctx.stroke();
    }

    // Y Axis
    const originX = toScreenX(0);
    if (originX >= 0 && originX <= width) {
      ctx.beginPath();
      ctx.moveTo(originX, 0);
      ctx.lineTo(originX, height);
      ctx.stroke();
    }

    // Plot functions
    functions.forEach((f) => {
      if (!f.visible) return;

      let code;
      try {
        code = math.compile(f.expression);
      } catch (err) {
        return; // Skip compilation error formulas
      }

      ctx.beginPath();
      ctx.strokeStyle = f.color;
      ctx.lineWidth = 2.5;

      let drawing = false;
      const step = 2; // Pixel stepping across the screen

      for (let px = 0; px <= width; px += step) {
        const xVal = toMathX(px);
        try {
          const yVal = code.evaluate({ x: xVal });
          
          if (typeof yVal === 'number' && !isNaN(yVal) && isFinite(yVal)) {
            const py = toScreenY(yVal);
            // Don't draw points far off the screen boundaries
            if (py >= -100 && py <= height + 100) {
              if (!drawing) {
                ctx.moveTo(px, py);
                drawing = true;
              } else {
                ctx.lineTo(px, py);
              }
            } else {
              drawing = false;
            }
          } else {
            drawing = false;
          }
        } catch (evalErr) {
          drawing = false;
        }
      }
      ctx.stroke();
    });
  };

  const handleZoom = (factor: number) => {
    const xSpan = viewport.xMax - viewport.xMin;
    const ySpan = viewport.yMax - viewport.yMin;
    const xMid = (viewport.xMax + viewport.xMin) / 2;
    const yMid = (viewport.yMax + viewport.yMin) / 2;

    const newXHalf = (xSpan * factor) / 2;
    const newYHalf = (ySpan * factor) / 2;

    setViewport({
      xMin: xMid - newXHalf,
      xMax: xMid + newXHalf,
      yMin: yMid - newYHalf,
      yMax: yMid + newYHalf,
    });
  };

  const handleReset = () => {
    setViewport({
      xMin: -10,
      xMax: 10,
      yMin: -10,
      yMax: 10,
    });
  };

  // Mouse drag handlers to pan graph
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setDragStart({ x, y });
    setIsDrag(true);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrag || !dragStart) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const dx = x - dragStart.x;
    const dy = y - dragStart.y;

    const xSpan = viewport.xMax - viewport.xMin;
    const ySpan = viewport.yMax - viewport.yMin;

    const mathDX = (dx / rect.width) * xSpan;
    const mathDY = (dy / rect.height) * ySpan;

    setViewport((prev) => ({
      xMin: prev.xMin - mathDX,
      xMax: prev.xMax - mathDX,
      yMin: prev.yMin + mathDY,
      yMax: prev.yMax + mathDY,
    }));

    setDragStart({ x, y });
  };

  const handleMouseUp = () => {
    setIsDrag(false);
    setDragStart(null);
  };

  const addNewFunction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExpr.trim()) return;

    // Basic syntax check using MathJS compiler
    try {
      math.compile(newExpr);
    } catch (err: any) {
      alert(`Invalid function syntax: ${err.message || 'Error'}`);
      return;
    }

    const nextColor = presetColors[functions.length % presetColors.length];
    setFunctions([
      ...functions,
      {
        id: Date.now().toString(),
        expression: newExpr.trim(),
        color: nextColor,
        visible: true,
      },
    ]);
    setNewExpr('');
  };

  const toggleVisibility = (id: string) => {
    setFunctions(
      functions.map((f) => (f.id === id ? { ...f, visible: !f.visible } : f))
    );
  };

  const deleteFunction = (id: string) => {
    setFunctions(functions.filter((f) => f.id !== id));
  };

  return (
    <div id="graph-plotter" className="flex flex-col h-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
      <div className="flex flex-wrap items-center justify-between p-4 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
        <div className="flex items-center gap-2">
          <Eye className="w-5 h-5 text-blue-500" />
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            Interactive Function Graph Plotter
          </h3>
        </div>
        <div className="flex items-center gap-1.5 mt-2 sm:mt-0">
          <button
            onClick={() => handleZoom(0.75)}
            className="p-1 px-2.5 rounded bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600 transition flex items-center gap-1"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" /> In
          </button>
          <button
            onClick={() => handleZoom(1.33)}
            className="p-1 px-2.5 rounded bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600 transition flex items-center gap-1"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" /> Out
          </button>
          <button
            onClick={handleReset}
            className="p-1 px-2.5 rounded bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-600 transition flex items-center gap-1"
            title="Reset Grid"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-[250px] relative">
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          className="w-full h-full cursor-move block"
        />
        <div className="absolute top-2 right-2 bg-white/95 dark:bg-slate-900/95 p-1 rounded-md text-[10px] font-mono text-slate-500 border border-slate-200 dark:border-slate-700 pointer-events-none select-none select-none">
          X: [{viewport.xMin.toFixed(1)}, {viewport.xMax.toFixed(1)}] | Y: [{viewport.yMin.toFixed(1)}, {viewport.yMax.toFixed(1)}]
        </div>
      </div>

      <div className="p-4 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex flex-col gap-3">
        <form onSubmit={addNewFunction} className="flex gap-2">
          <div className="flex-1 flex bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-1 items-center">
            <span className="text-xs font-mono text-slate-400 dark:text-slate-500 pl-2 pr-1 select-none">y =</span>
            <input
              type="text"
              value={newExpr}
              onChange={(e) => setNewExpr(e.target.value)}
              placeholder="e.g. x^3 - 3*x"
              className="flex-1 bg-transparent px-2 py-1 text-sm outline-none text-slate-900 dark:text-slate-100 font-mono"
            />
          </div>
          <button
            type="submit"
            className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1 transition"
          >
            <Plus className="w-4 h-4" /> Plot
          </button>
        </form>

        <div className="max-h-[120px] overflow-y-auto space-y-1.5 pr-1">
          {functions.length === 0 ? (
            <p className="text-xs text-slate-400 dark:text-slate-500 py-1 text-center font-mono">No mathematical functions plotted</p>
          ) : (
            functions.map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-750"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="w-3.5 h-3.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: f.color }}
                  />
                  <span className="text-xs font-mono text-slate-700 dark:text-slate-300">
                    y = {f.expression}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => toggleVisibility(f.id)}
                    className={`p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium transition ${
                      f.visible ? 'text-slate-600 dark:text-slate-300' : 'text-slate-300 dark:text-slate-600 line-through'
                    }`}
                    title={f.visible ? 'Hide' : 'Show'}
                  >
                    {f.visible ? 'Hide' : 'Show'}
                  </button>
                  <button
                    onClick={() => deleteFunction(f.id)}
                    className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/30 text-rose-500 transition"
                    title="Delete function"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
