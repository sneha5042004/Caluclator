import React, { useState, useEffect } from 'react';
import * as math from 'mathjs';
import { jsPDF } from 'jspdf';
import { 
  Sparkles, Sun, Moon, Trash2, Download, Copy, History, 
  RefreshCw, Volume2, Mic, MicOff, Search, ChevronRight, HelpCircle,
  HelpCircle as QuestionIcon, Plus, Minus, Grid3X3, Sigma, Scale, Eye, HelpCircle as HelpIcon
} from 'lucide-react';
import { CalcMode, AngleMode, ActiveSkin, HistoryItem } from './types';
import GraphPlotter from './components/GraphPlotter';
import UnitConverter from './components/UnitConverter';
import MatrixCalculator from './components/MatrixCalculator';
import StatisticsCalculator from './components/StatisticsCalculator';
import MathAssistant from './components/MathAssistant';

export default function App() {
  // Application general settings
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [skin, setSkin] = useState<ActiveSkin>('dark-casio');
  const [mode, setMode] = useState<CalcMode>('standard');
  const [angleMode, setAngleMode] = useState<AngleMode>('DEG');
  
  // Calculator Registers State
  const [expression, setExpression] = useState('');
  const [result, setResult] = useState('');
  const [memory, setMemory] = useState<number>(0);
  const [ans, setAns] = useState<number>(0);
  const [isListening, setIsListening] = useState(false);
  
  // History lists
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historySearchTerm, setHistorySearchTerm] = useState('');

  // Load state on mount
  useEffect(() => {
    const savedTheme = localStorage.getItem('calc-theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
      setTheme(savedTheme);
      if (savedTheme === 'dark') document.documentElement.classList.add('dark');
      else document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }

    const savedHistory = localStorage.getItem('calc-history');
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error(e);
      }
    }

    const savedMemory = localStorage.getItem('calc-memory');
    if (savedMemory) setMemory(parseFloat(savedMemory) || 0);

    const savedAns = localStorage.getItem('calc-ans');
    if (savedAns) setAns(parseFloat(savedAns) || 0);
  }, []);

  // Update theme helper
  const handleThemeToggle = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    localStorage.setItem('calc-theme', nextTheme);
    if (nextTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  // Keyboard Shortcuts Bindings
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Avoid intercepting input in typing areas like Matrix/Assistant chats
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA' ||
        document.activeElement?.tagName === 'SELECT'
      ) {
        return;
      }

      const key = e.key;
      
      // Standard calculator matching keys
      if (/[0-9]/.test(key)) {
        appendToken(key);
      } else if (key === '.') {
        appendToken('.');
      } else if (key === '+') {
        appendToken('+');
      } else if (key === '-') {
        appendToken('-');
      } else if (key === '*') {
        appendToken('×');
      } else if (key === '/') {
        appendToken('÷');
      } else if (key === '%') {
        appendToken('%');
      } else if (key === '(') {
        appendToken('(');
      } else if (key === ')') {
        appendToken(')');
      } else if (key === 'Enter') {
        e.preventDefault();
        handleEvaluate();
      } else if (key === 'Backspace') {
        handleBackspace();
      } else if (key === 'Escape') {
        handleAC();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [expression, angleMode, ans]);

  // Append token to expression
  const appendToken = (token: string) => {
    setExpression((prev) => {
      // Prevent consecutive operators or multiple decimal points back-to-back if simple
      return prev + token;
    });
  };

  const handleBackspace = () => {
    setExpression((prev) => {
      if (prev.length === 0) return '';
      
      // Remove function names as whole units if backspaced e.g. sin⁻¹(, log(, sinh(
      const functionsSuffixes = ['sin⁻¹(', 'cos⁻¹(', 'tan⁻¹(', 'sinh(', 'cosh(', 'tanh(', 'log(', 'sin(', 'cos(', 'tan('];
      for (const suffix of functionsSuffixes) {
        if (prev.endsWith(suffix)) {
          return prev.slice(0, -suffix.length);
        }
      }
      return prev.slice(0, -1);
    });
  };

  const handleAC = () => {
    setExpression('');
    setResult('');
  };

  // Safe Calculator Evaluation Engine
  const handleEvaluate = () => {
    if (!expression.trim()) return;

    try {
      // 1. Map visual symbols to mathematical functions for MathJS
      let mathExpression = expression
        .replace(/×/g, '*')
        .replace(/÷/g, '/')
        .replace(/π/g, 'pi')
        .replace(/sin⁻¹/g, 'asin')
        .replace(/cos⁻¹/g, 'acos')
        .replace(/tan⁻¹/g, 'atan')
        .replace(/³√/g, 'cbrt')
        .replace(/√/g, 'sqrt')
        .replace(/Ran#/g, 'random()')
        .replace(/Ans/g, ans.toString());

      // Fix dangling open brackets if any
      const opens = (mathExpression.match(/\(/g) || []).length;
      const closes = (mathExpression.match(/\)/g) || []).length;
      if (opens > closes) {
        mathExpression += ')'.repeat(opens - closes);
      }

      // 2. Define standard scope with degree conversion overrides
      let scope: any = {};
      if (angleMode === 'DEG') {
        scope = {
          sin: (x: number) => Math.sin(x * Math.PI / 180),
          cos: (x: number) => Math.cos(x * Math.PI / 180),
          tan: (x: number) => Math.tan(x * Math.PI / 180),
          asin: (x: number) => Math.asin(x) * 180 / Math.PI,
          acos: (x: number) => Math.acos(x) * 180 / Math.PI,
          atan: (x: number) => Math.atan(x) * 180 / Math.PI,
        };
      } else {
        scope = {
          sin: Math.sin,
          cos: Math.cos,
          tan: Math.tan,
          asin: Math.asin,
          acos: Math.acos,
          atan: Math.atan,
        };
      }

      // Evaluate raw math value
      const rawRes = math.evaluate(mathExpression, scope);
      
      let finalStr = '';
      if (typeof rawRes === 'number') {
        if (isNaN(rawRes)) {
          finalStr = 'Error: NaN';
        } else if (!isFinite(rawRes)) {
          finalStr = 'Error: Infinite Value';
        } else {
          // Format long decimals or scientific notation
          if (Math.abs(rawRes) > 1e12 || (Math.abs(rawRes) < 1e-7 && rawRes !== 0)) {
            finalStr = rawRes.toExponential(6);
          } else {
            finalStr = Number(rawRes.toFixed(10)).toString();
          }
          setAns(rawRes);
          localStorage.setItem('calc-ans', rawRes.toString());
        }
      } else if (rawRes !== undefined) {
        finalStr = rawRes.toString();
      } else {
        finalStr = '0';
      }

      setResult(finalStr);

      // Save to local calculation history session logs
      const newItem: HistoryItem = {
        id: Date.now().toString(),
        expression: expression,
        result: finalStr,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      };

      setHistory((prev) => {
        const nextHist = [newItem, ...prev].slice(0, 50); // cap at 50 logs
        localStorage.setItem('calc-history', JSON.stringify(nextHist));
        return nextHist;
      });

    } catch (err: any) {
      console.error(err);
      setResult('Error: ' + (err.message || 'Syntax Error'));
    }
  };

  // Memory Functions
  const handleMemory = (type: 'M+' | 'M-' | 'MR' | 'MC') => {
    const activeVal = parseFloat(result) || parseFloat(expression) || 0;
    
    if (type === 'M+') {
      const nextMem = memory + activeVal;
      setMemory(nextMem);
      localStorage.setItem('calc-memory', nextMem.toString());
    } else if (type === 'M-') {
      const nextMem = memory - activeVal;
      setMemory(nextMem);
      localStorage.setItem('calc-memory', nextMem.toString());
    } else if (type === 'MR') {
      setExpression((prev) => prev + memory.toString());
    } else if (type === 'MC') {
      setMemory(0);
      localStorage.removeItem('calc-memory');
    }
  };

  // Voice Speech Synthesis (TTS) - Reads results out loud
  const speakResult = () => {
    if (!result || result.startsWith('Error')) return;
    const utterance = new SpeechSynthesisUtterance(`Result is ${result}`);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  // Voice Speech Recognition (Speech Input)
  const toggleSpeechRecognition = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      alert('Speech input is not supported in this browser. Try Google Chrome or Edge.');
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    const rec = new SpeechRec();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = 'en-US';

    rec.onstart = () => {
      setIsListening(true);
    };

    rec.onresult = (evt: any) => {
      const text = evt.results[0][0].transcript.toLowerCase();
      
      let mapped = text
        .replace(/plus/g, '+')
        .replace(/minus/g, '-')
        .replace(/times/g, '×')
        .replace(/multiplied by/g, '×')
        .replace(/divided by/g, '÷')
        .replace(/sine/g, 'sin(')
        .replace(/cosine/g, 'cos(')
        .replace(/tangent/g, 'tan(')
        .replace(/percent/g, '%')
        .replace(/open bracket/g, '(')
        .replace(/close bracket/g, ')')
        .replace(/power/g, '^')
        .replace(/equals/g, '=');

      if (mapped.endsWith('=')) {
        const formula = mapped.slice(0, -1);
        setExpression((prev) => prev + formula);
        // Wait brief millisecond then evaluate
        setTimeout(() => handleEvaluate(), 100);
      } else {
        setExpression((prev) => prev + mapped);
      }
    };

    rec.onerror = (e: any) => {
      console.error(e);
      setIsListening(false);
    };

    rec.onend = () => {
      setIsListening(false);
    };

    rec.start();
  };

  // Export History PDF
  const downloadHistoryPDF = () => {
    const doc = new jsPDF();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.setTextColor(30, 41, 59); // slate-800
    doc.text('Casio AI Scientific Calculator Log', 14, 22);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(148, 163, 184); // slate-400
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 29);
    doc.text('________________________________________________________________________________________________', 14, 34);

    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42); // slate-900
    doc.text('Session Calculation History Logs', 14, 45);

    let y = 55;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);

    if (history.length === 0) {
      doc.text('No calculations recorded yet in session.', 14, y);
    } else {
      history.forEach((item, index) => {
        if (y > 270) {
          doc.addPage();
          y = 20;
        }
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(100, 116, 139);
        doc.text(`#${index + 1} - Timestamp: ${item.timestamp}`, 14, y);
        y += 6;

        doc.setFont('courier', 'normal');
        doc.setTextColor(15, 23, 42);
        doc.text(`Expression: ${item.expression}`, 18, y);
        y += 5;

        doc.setFont('courier', 'bold');
        doc.setTextColor(29, 78, 216); // blue-700
        doc.text(`Result    : = ${item.result}`, 18, y);
        y += 10;
      });
    }

    doc.save('Scientific-Calculator-Session.pdf');
  };

  // Delete Individual History Item
  const handleHistoryDelete = (id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      localStorage.setItem('calc-history', JSON.stringify(next));
      return next;
    });
  };

  // Clear All History Logs
  const handleHistoryClearAll = () => {
    setHistory([]);
    localStorage.removeItem('calc-history');
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Copied calculation result to notepad/clipboard!');
  };

  // Filtering history search logs
  const filteredHistory = history.filter(
    (h) =>
      h.expression.toLowerCase().includes(historySearchTerm.toLowerCase()) ||
      h.result.toLowerCase().includes(historySearchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0A0A0A] text-slate-900 dark:text-zinc-100 font-sans transition-colors duration-300 p-4 lg:p-6 flex flex-col gap-6 max-w-[1440px] mx-auto selection:bg-orange-500/30">
      
      {/* Top Banner Navigation bar (Bento Header) */}
      <header className="border border-slate-200 dark:border-white/15 bg-white/80 dark:bg-[#161616]/80 backdrop-blur-md px-5 py-4 rounded-3xl shadow-xs flex flex-wrap items-center justify-between gap-5 relative overflow-hidden transition-all duration-300">
        <div className="absolute top-0 left-0 w-24 h-[2px] bg-gradient-to-r from-transparent via-orange-500 to-transparent"></div>
        
        {/* Logo & title brand info */}
        <div className="flex items-center gap-3">
          <div className="w-3.5 h-3.5 rounded-full bg-orange-500 animate-pulse shadow-sm shadow-orange-500/20"></div>
          <div>
            <h1 className="text-sm font-black tracking-widest uppercase font-display text-slate-900 dark:text-white flex items-center gap-2">
              CASIO fx-991EX <span className="text-orange-500 font-black">BENTO</span> <span className="text-[9px] bg-orange-500/10 text-orange-500 px-1.5 py-0.5 rounded font-mono font-bold tracking-wider border border-orange-500/20">PRO AI</span>
            </h1>
            <p className="text-[10px] text-slate-500 dark:text-zinc-400 font-semibold uppercase tracking-wider font-mono">Professional grid calculation workspace & solver</p>
          </div>
        </div>

        {/* Live Status Indicators (Bento Topbar) */}
        <div className="hidden md:flex items-center gap-5 text-[10px] font-mono font-semibold tracking-wider text-slate-400 dark:text-zinc-400">
          <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-orange-500/80" />MODE: {mode.toUpperCase()}</span>
          <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-blue-400" />DEG/RAD: [{angleMode}]</span>
          <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-yellow-500 animate-pulse" />BATTERY: 88%</span>
          <span className="flex items-center gap-1 text-green-500 font-black tracking-tight bg-green-500/10 px-2 py-0.5 rounded border border-green-500/10">● ONLINE</span>
        </div>

        {/* Theme, Mode and Skin switches */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Mode selection links */}
          <div className="bg-slate-100 dark:bg-[#111111] p-1 rounded-xl flex gap-1 border border-slate-200 dark:border-white/5 shadow-inner">
            {[
              { id: 'standard', label: 'Classic' },
              { id: 'matrix', label: 'Matrix' },
              { id: 'statistics', label: 'Stats' },
              { id: 'graphing', label: 'Graph' },
              { id: 'converter', label: 'Converter' },
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => setMode(m.id as CalcMode)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 ${
                  mode === m.id
                    ? 'bg-orange-500 text-black shadow-sm'
                    : 'text-slate-650 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Skins settings dropdown */}
          <select
            value={skin}
            onChange={(e) => setSkin(e.target.value as ActiveSkin)}
            className="px-2.5 py-1.5 bg-white dark:bg-[#1c1c1e] border border-slate-200 dark:border-white/10 text-xs font-bold rounded-lg text-slate-700 dark:text-zinc-200 outline-none hover:border-slate-300 dark:hover:border-white/20 transition cursor-pointer shadow-xs font-mono"
            title="Select Calculator Skin Layout"
          >
            <option value="dark-casio">🎛️ Dark Bento Classic</option>
            <option value="classic-silver">⌨️ Brushed Silver</option>
            <option value="cyberpunk">☣️ Neon Cyberpunk</option>
            <option value="aurora-glass">🪟 Aurora Glass</option>
          </select>

          {/* Theme switches */}
          <button
            onClick={handleThemeToggle}
            className="p-2 rounded-lg bg-white dark:bg-[#1c1c1e] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-orange-400 hover:bg-slate-100 dark:hover:bg-zinc-850 hover:border-slate-300 dark:hover:border-white/20 transition shadow-xs"
            title="Toggle Light/Dark Theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Container Dashboard (Bento Grid Layout) */}
      <main className="w-full flex-1 max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          
          {/* LEFT: Calculator workspace viewport takes 7 of 12 columns */}
          <section className="lg:col-span-8 flex flex-col gap-5">
            
            {/* Displaying selected interactive workspace mode */}
            {mode === 'standard' && (
              <div className="flex flex-col items-center justify-center h-full bg-white dark:bg-[#161616] border border-slate-200 dark:border-white/10 rounded-3xl p-6 shadow-sm relative overflow-hidden group hover:border-orange-500/20 transition-all duration-300">
                <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/5 rounded-full blur-3xl pointer-events-none"></div>
                
                {/* Modern Casio casing wrapping (Bento styled Card) */}
                <div 
                  className={`w-full max-w-lg rounded-3xl p-6 shadow-2xl border relative overflow-hidden transition-all duration-300 ${
                    skin === 'dark-casio'
                      ? 'bg-[#121212] border-neutral-800 text-white'
                      : skin === 'classic-silver'
                      ? 'bg-zinc-100 border-zinc-300 text-slate-900'
                      : skin === 'cyberpunk'
                      ? 'bg-yellow-950/20 border-yellow-500/40 text-yellow-400'
                      : 'bg-white/10 dark:bg-slate-900/20 border-white/10 backdrop-blur-xl'
                  }`}
                >
                  {/* Decorative Solar Cell Panel of physical Casio calculators */}
                  <div className="absolute top-4 left-1/2 -translate-x-1/2 w-40 h-5 bg-gradient-to-r from-amber-950 to-amber-900/90 border border-slate-950 rounded shadow-inner flex items-center justify-between px-2 select-none pointer-events-none opacity-85">
                    <span className="text-[6px] font-bold text-amber-500 tracking-widest uppercase">Solar Cell</span>
                    <div className="h-2 w-16 bg-amber-500/20 rounded-xs" />
                  </div>

                  {/* Retro LCD Screen Display Glass */}
                  <div className="mt-6 mb-5 bg-[#9eaf9a] text-[#1a2219] border-4 border-[#2c2c2c] p-4 rounded-xl shadow-inner font-mono relative overflow-hidden flex flex-col justify-between h-28 selection:bg-slate-750/30">
                    
                    {/* LCD screen reflection overlay effect */}
                    <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-white/15 pointer-events-none" />

                    {/* LCD Indicator labels bar */}
                    <div className="flex items-center justify-between text-[10px] uppercase font-bold tracking-wider opacity-75 select-none leading-none -mt-1.5 border-b border-black/10 pb-1">
                      <div className="flex gap-2.5">
                        <span className={angleMode === 'DEG' ? 'text-black font-extrabold ring-1 ring-black/15 px-0.5 rounded-xs' : 'text-slate-650 opacity-40 font-normal'}>DEG</span>
                        <span className={angleMode === 'RAD' ? 'text-black font-extrabold ring-1 ring-black/15 px-0.5 rounded-xs' : 'text-slate-650 opacity-40 font-normal'}>RAD</span>
                        <span className={memory !== 0 ? 'text-black font-extrabold ring-1 ring-black/15 px-0.5 rounded-xs animate-pulse' : 'text-slate-650 opacity-40 font-normal'}>M</span>
                      </div>
                      <span className="text-[9px] scale-95 font-bold tracking-widest text-[#232f23]">CASIO fx-991EX AI</span>
                    </div>

                    {/* Pre-computation equation display row */}
                    <div className="flex justify-end pr-1 text-sm tracking-wide opacity-80 h-6 truncate font-medium">
                      {expression || '0'}
                    </div>

                    {/* Main result numeric output row */}
                    <div className="flex justify-between items-end">
                      {/* Voice action micro-indicators */}
                      <div className="flex items-center gap-1 opacity-70">
                        {isListening ? (
                          <span className="w-2.5 h-2.5 bg-red-600 rounded-full animate-ping pr-1" title="Listening Active" />
                        ) : null}
                        <span className="text-[9px] font-bold">MODE: STD</span>
                      </div>
                      
                      {/* Numeric Result */}
                      <div className="text-2xl font-bold text-right tracking-tight select-all">
                        {result || '0'}
                      </div>
                    </div>
                  </div>

                  {/* Display action icons underneath LCD pane */}
                  <div className="flex items-center justify-between mb-4 px-2">
                    <div className="flex gap-1.5">
                      <button
                        onClick={copyToClipboard.bind(null, result || expression || '0')}
                        className="p-1 rounded bg-black/10 hover:bg-black/25 dark:bg-white/10 dark:hover:bg-white/20 hover:scale-105 transition active:scale-95 text-xs font-semibold flex items-center gap-1 shadow-xs border border-transparent hover:border-black/5 dark:hover:border-white/5"
                        title="Copy Result"
                      >
                        <Copy className="w-3.5 h-3.5" /> Copy
                      </button>
                      <button
                        onClick={speakResult}
                        disabled={!result}
                        className="p-1 rounded bg-black/10 hover:bg-black/25 dark:bg-white/10 dark:hover:bg-white/20 hover:scale-105 transition active:scale-95 text-xs font-semibold flex items-center gap-1 disabled:opacity-40 select-none shadow-xs"
                        title="Speech Reading Output"
                      >
                        <Volume2 className="w-3.5 h-3.5" /> Speak
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={toggleSpeechRecognition}
                        className={`p-1 rounded hover:scale-110 transition active:scale-95 text-xs font-semibold flex items-center gap-1 ${
                          isListening 
                            ? 'bg-rose-600 animate-pulse text-white' 
                            : 'bg-black/10 hover:bg-black/25 dark:bg-white/10 dark:hover:bg-white/20'
                        }`}
                        title="Voice recognition speech-to-math input"
                      >
                        {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                        <span>{isListening ? 'Listening' : 'Voice'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Scientific Calculator Keys Buttons grid */}
                  <div className="space-y-3 font-mono">
                    
                    {/* Row 1: Memory & Setup */}
                    <div className="grid grid-cols-4 gap-2">
                      <button onClick={() => handleMemory('MC')} className="py-2.5 text-xs font-bold rounded-lg bg-slate-800/80 active:bg-slate-700 text-slate-300 hover:text-white transition shadow-sm border border-slate-700/50">MC</button>
                      <button onClick={() => handleMemory('MR')} className="py-2.5 text-xs font-bold rounded-lg bg-slate-800/80 active:bg-slate-700 text-slate-300 hover:text-white transition shadow-sm border border-slate-700/50">MR</button>
                      <button onClick={() => handleMemory('M-')} className="py-2.5 text-xs font-bold rounded-lg bg-slate-800/80 active:bg-slate-700 text-rose-400 hover:text-rose-300 transition shadow-sm border border-slate-700/50">M-</button>
                      <button onClick={() => handleMemory('M+')} className="py-2.5 text-xs font-bold rounded-lg bg-slate-800/80 active:bg-slate-700 text-emerald-400 hover:text-emerald-300 transition shadow-sm border border-slate-700/50">M+</button>
                    </div>

                    {/* Row 2: Advanced helpers & degrad */}
                    <div className="grid grid-cols-4 gap-2">
                      <button onClick={() => setAngleMode((prev) => (prev === 'DEG' ? 'RAD' : 'DEG'))} className="py-2.5 text-xs font-extrabold rounded-lg bg-indigo-950/50 hover:bg-indigo-900 border border-indigo-900/30 text-indigo-300 transition flex items-center justify-center gap-1 shadow-sm">
                        🔄 {angleMode}
                      </button>
                      <button onClick={() => appendToken('combinations(')} className="py-2.5 text-xs font-bold rounded-lg bg-slate-800/80 hover:bg-slate-755 text-slate-300 transition shadow-sm border border-slate-700/50" title="nCr combination">nCr</button>
                      <button onClick={() => appendToken('permutations(')} className="py-2.5 text-xs font-bold rounded-lg bg-slate-800/80 hover:bg-slate-755 text-slate-300 transition shadow-sm border border-slate-700/50" title="nPr permutation">nPr</button>
                      <button onClick={() => appendToken('%')} className="py-2.5 text-xs font-bold rounded-lg bg-slate-800/80 hover:bg-slate-755 text-slate-300 transition shadow-sm border border-slate-700/50">%</button>
                    </div>

                    {/* Row 3: Trigonometry group */}
                    <div className="grid grid-cols-6 gap-1.5">
                      <button onClick={() => appendToken('sin(')} className="py-3 text-xs font-bold rounded bg-slate-800/70 hover:bg-slate-750 text-slate-300 transition shadow-sm border border-slate-700/40">sin</button>
                      <button onClick={() => appendToken('cos(')} className="py-3 text-xs font-bold rounded bg-slate-800/70 hover:bg-slate-750 text-slate-300 transition shadow-sm border border-slate-700/40">cos</button>
                      <button onClick={() => appendToken('tan(')} className="py-3 text-xs font-bold rounded bg-slate-800/70 hover:bg-slate-750 text-slate-300 transition shadow-sm border border-slate-700/40">tan</button>
                      
                      <button onClick={() => appendToken('sin⁻¹(')} className="py-3 text-[10px] font-bold rounded bg-slate-800/70 hover:bg-slate-750 text-amber-500 transition shadow-sm border border-slate-700/40" title="Inverse sine">sin⁻¹</button>
                      <button onClick={() => appendToken('cos⁻¹(')} className="py-3 text-[10px] font-bold rounded bg-slate-800/70 hover:bg-slate-750 text-amber-500 transition shadow-sm border border-slate-700/40" title="Inverse cosine">cos⁻¹</button>
                      <button onClick={() => appendToken('tan⁻¹(')} className="py-3 text-[10px] font-bold rounded bg-slate-800/70 hover:bg-slate-750 text-amber-500 transition shadow-sm border border-slate-700/40" title="Inverse tangent">tan⁻¹</button>
                    </div>

                    {/* Row 4: Hyperbolic & Log */}
                    <div className="grid grid-cols-6 gap-1.5">
                      <button onClick={() => appendToken('sinh(')} className="py-3 text-[10px] font-bold rounded bg-slate-800/70 hover:bg-slate-750 text-slate-400 transition" title="Hyperbolic sine">sinh</button>
                      <button onClick={() => appendToken('cosh(')} className="py-3 text-[10px] font-bold rounded bg-slate-800/70 hover:bg-slate-750 text-slate-400 transition" title="Hyperbolic cosine">cosh</button>
                      <button onClick={() => appendToken('tanh(')} className="py-3 text-[10px] font-bold rounded bg-slate-800/70 hover:bg-slate-750 text-slate-400 transition" title="Hyperbolic tangent">tanh</button>
                      
                      <button onClick={() => appendToken('log(')} className="py-3 text-xs font-bold rounded bg-slate-800/70 hover:bg-slate-755 text-slate-300 transition">log₁₀</button>
                      <button onClick={() => appendToken('ln(')} className="py-3 text-xs font-bold rounded bg-slate-800/70 hover:bg-slate-755 text-slate-300 transition">ln</button>
                      <button onClick={() => appendToken('exp(')} className="py-3 text-xs font-bold rounded bg-slate-800/70 hover:bg-slate-755 text-slate-300 transition">exp</button>
                    </div>

                    {/* Row 5: Powers, Roots, Random */}
                    <div className="grid grid-cols-6 gap-1.5">
                      <button onClick={() => appendToken('^2')} className="py-3 text-xs font-bold rounded bg-slate-800/70 hover:bg-slate-750 text-slate-300 transition">x²</button>
                      <button onClick={() => appendToken('^3')} className="py-3 text-xs font-bold rounded bg-slate-800/70 hover:bg-slate-750 text-slate-300 transition">x³</button>
                      <button onClick={() => appendToken('^')} className="py-3 text-xs font-bold rounded bg-slate-800/70 hover:bg-slate-750 text-slate-300 transition" title="Absolute Power">x^y</button>
                      
                      <button onClick={() => appendToken('√(')} className="py-3 text-xs font-bold rounded bg-slate-800/70 hover:bg-slate-750 text-slate-300 transition">√</button>
                      <button onClick={() => appendToken('³√(')} className="py-3 text-xs font-bold rounded bg-slate-800/70 hover:bg-slate-750 text-slate-300 transition">³√</button>
                      <button onClick={() => appendToken('Ran#')} className="py-3 text-[10px] font-bold rounded bg-slate-800/70 hover:bg-slate-755 text-amber-500 transition" title="Random Number Generator">Ran#</button>
                    </div>

                    {/* Row 6: Constants & parenthesis */}
                    <div className="grid grid-cols-6 gap-1.5">
                      <button onClick={() => appendToken('π')} className="py-3 text-xs font-bold rounded bg-slate-800/70 hover:bg-slate-750 text-slate-300 transition">π</button>
                      <button onClick={() => appendToken('e')} className="py-3 text-xs font-bold rounded bg-slate-800/70 hover:bg-slate-750 text-slate-300 transition">e</button>
                      <button onClick={() => appendToken('abs(')} className="py-3 text-xs font-bold rounded bg-slate-800/70 hover:bg-slate-750 text-slate-300 transition">Abs</button>
                      
                      <button onClick={() => appendToken('(')} className="py-3 text-xs font-bold rounded bg-slate-800/70 hover:bg-slate-750 text-slate-300 transition">(</button>
                      <button onClick={() => appendToken(')')} className="py-3 text-xs font-bold rounded bg-slate-800/70 hover:bg-slate-750 text-slate-300 transition">)</button>
                      <button onClick={() => appendToken('mod')} className="py-3 text-xs font-bold rounded bg-slate-800/70 hover:bg-slate-755 text-zinc-300 transition" title="Modulus remainder">mod</button>
                    </div>

                    {/* Line break delimiter decoration */}
                    <hr className="border-slate-200 dark:border-white/5 my-2.5 select-none" />

                    {/* Numerical primary core keypad layout rows */}
                    <div className="grid grid-cols-5 gap-2">
                      <button onClick={() => appendToken('7')} className="py-3.5 text-lg font-black rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-850 dark:hover:bg-zinc-750 text-slate-900 dark:text-zinc-100 transition-all shadow-xs active:scale-95">7</button>
                      <button onClick={() => appendToken('8')} className="py-3.5 text-lg font-black rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-850 dark:hover:bg-zinc-750 text-slate-900 dark:text-zinc-100 transition-all shadow-xs active:scale-95">8</button>
                      <button onClick={() => appendToken('9')} className="py-3.5 text-lg font-black rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-850 dark:hover:bg-zinc-750 text-slate-900 dark:text-zinc-100 transition-all shadow-xs active:scale-95">9</button>
                      
                      <button onClick={handleBackspace} className="py-3.5 text-xs font-black rounded-xl bg-amber-600 hover:bg-amber-500 text-white transition-all shadow-xs active:scale-95 uppercase tracking-wider">DEL</button>
                      <button onClick={handleAC} className="py-3.5 text-xs font-black rounded-xl bg-rose-600 hover:bg-rose-500 text-white transition-all shadow-xs active:scale-95 uppercase tracking-wider">AC</button>
                    </div>

                    <div className="grid grid-cols-5 gap-2">
                      <button onClick={() => appendToken('4')} className="py-3.5 text-lg font-black rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-850 dark:hover:bg-zinc-750 text-slate-900 dark:text-zinc-100 transition-all shadow-xs active:scale-95">4</button>
                      <button onClick={() => appendToken('5')} className="py-3.5 text-lg font-black rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-850 dark:hover:bg-zinc-750 text-slate-900 dark:text-zinc-100 transition-all shadow-xs active:scale-95">5</button>
                      <button onClick={() => appendToken('6')} className="py-3.5 text-lg font-black rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-850 dark:hover:bg-zinc-750 text-slate-900 dark:text-zinc-100 transition-all shadow-xs active:scale-95">6</button>
                      
                      <button onClick={() => appendToken('×')} className="py-3.5 text-lg font-extrabold rounded-xl bg-slate-250/90 hover:bg-slate-300 dark:bg-[#1f1f1f] dark:hover:bg-[#2c2c2c] text-slate-700 dark:text-zinc-300 transition-all border border-transparent dark:border-white/5 active:scale-95">×</button>
                      <button onClick={() => appendToken('÷')} className="py-3.5 text-lg font-extrabold rounded-xl bg-slate-250/90 hover:bg-slate-300 dark:bg-[#1f1f1f] dark:hover:bg-[#2c2c2c] text-slate-700 dark:text-zinc-300 transition-all border border-transparent dark:border-white/5 active:scale-95">÷</button>
                    </div>

                    <div className="grid grid-cols-5 gap-2">
                      <button onClick={() => appendToken('1')} className="py-3.5 text-lg font-black rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-850 dark:hover:bg-zinc-750 text-slate-900 dark:text-zinc-100 transition-all shadow-xs active:scale-95">1</button>
                      <button onClick={() => appendToken('2')} className="py-3.5 text-lg font-black rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-850 dark:hover:bg-zinc-750 text-slate-900 dark:text-zinc-100 transition-all shadow-xs active:scale-95">2</button>
                      <button onClick={() => appendToken('3')} className="py-3.5 text-lg font-black rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-850 dark:hover:bg-zinc-750 text-slate-900 dark:text-zinc-100 transition-all shadow-xs active:scale-95">3</button>
                      
                      <button onClick={() => appendToken('+')} className="py-3.5 text-lg font-extrabold rounded-xl bg-slate-250/90 hover:bg-slate-300 dark:bg-[#1f1f1f] dark:hover:bg-[#2c2c2c] text-slate-700 dark:text-zinc-300 transition-all border border-transparent dark:border-white/5 active:scale-95">+</button>
                      <button onClick={() => appendToken('-')} className="py-3.5 text-lg font-extrabold rounded-xl bg-slate-250/90 hover:bg-slate-300 dark:bg-[#1f1f1f] dark:hover:bg-[#2c2c2c] text-slate-700 dark:text-zinc-300 transition-all border border-transparent dark:border-white/5 active:scale-95">-</button>
                    </div>

                    <div className="grid grid-cols-5 gap-2">
                      <button onClick={() => appendToken('0')} className="py-3.5 text-lg font-black rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-850 dark:hover:bg-zinc-750 text-slate-900 dark:text-zinc-100 transition-all shadow-xs active:scale-95">0</button>
                      <button onClick={() => appendToken('.')} className="py-3.5 text-lg font-black rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-850 dark:hover:bg-zinc-750 text-slate-900 dark:text-zinc-100 transition-all shadow-xs active:scale-95">.</button>
                      <button onClick={() => appendToken('*10^')} className="py-3.5 text-xs font-black rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-850 dark:hover:bg-zinc-750 text-slate-900 dark:text-zinc-100 transition-all tracking-tighter active:scale-95" title="Scientific Exponential Notation">×10</button>
                      
                      <button onClick={() => appendToken('Ans')} className="py-3.5 text-xs font-black rounded-xl bg-slate-255 hover:bg-slate-300 dark:bg-[#1f1f1f] dark:hover:bg-[#2c2c2c] text-slate-700 dark:text-zinc-300 transition-all border border-transparent dark:border-white/5 active:scale-95">Ans</button>
                      <button onClick={handleEvaluate} className="py-3.5 text-xl font-black rounded-xl bg-orange-500 hover:bg-orange-400 text-black shadow-lg shadow-orange-500/15 transition-all active:scale-95">=</button>
                    </div>

                  </div>
                </div>
              </div>
            )}

            {mode === 'matrix' && <MatrixCalculator />}

            {mode === 'statistics' && <StatisticsCalculator />}

            {mode === 'graphing' && <GraphPlotter />}

            {mode === 'converter' && <UnitConverter />}


            {/* Session log/history viewer under workspace panels (Bento Box Card) */}
            <div className="bg-white dark:bg-[#161616] border border-slate-200 dark:border-white/5 rounded-3xl overflow-hidden p-6 shadow-sm hover:border-orange-500/20 dark:hover:border-white/10 transition-all duration-300 relative group flex flex-col justify-between">
              <div className="absolute top-0 left-0 w-16 h-[2px] bg-gradient-to-r from-transparent via-orange-500 to-transparent"></div>
              
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-150 dark:border-white/5 pb-4 mb-4">
                <div className="flex items-center gap-2">
                  <History className="w-4.5 h-4.5 text-orange-500" />
                  <h3 className="text-sm font-black tracking-wide uppercase font-display text-slate-800 dark:text-zinc-100">
                    Session Calculation History Logs
                  </h3>
                </div>
                
                {/* Search & Action bar */}
                <div className="flex flex-wrap items-center gap-2">
                  {/* Search query box */}
                  <div className="flex items-center bg-slate-100 dark:bg-[#0e0e0e] p-1.5 px-3 rounded-xl border border-slate-200/80 dark:border-white/5">
                    <Search className="w-3.5 h-3.5 text-slate-500 mr-1.5" />
                    <input
                      type="text"
                      value={historySearchTerm}
                      onChange={(e) => setHistorySearchTerm(e.target.value)}
                      placeholder="Search items..."
                      className="text-xs bg-transparent border-none outline-none text-slate-800 dark:text-zinc-100 w-28 font-semibold placeholder-slate-500 outline-none"
                    />
                  </div>

                  {/* PDF download */}
                  <button
                    onClick={downloadHistoryPDF}
                    className="p-2 py-1.5 rounded-xl bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-200/40 opacity-90 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 hover:bg-orange-100 dark:hover:bg-orange-500/20 transition cursor-pointer"
                    title="Export session logs as standard vector PDF document"
                  >
                    <Download className="w-3 h-3" /> PDF Export
                  </button>

                  {/* Clear session */}
                  <button
                    onClick={handleHistoryClearAll}
                    className="p-2 py-1.5 rounded-xl bg-red-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-200/40 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 hover:bg-rose-100 dark:hover:bg-rose-500/20 transition cursor-pointer"
                    title="Wipe calculations"
                  >
                    <Trash2 className="w-3 h-3" /> Clear All
                  </button>
                </div>
              </div>

              {/* History calculations logs entries list */}
              <div className="max-h-56 overflow-y-auto space-y-2 pr-1.5">
                {filteredHistory.length === 0 ? (
                  <div className="text-center py-6 text-slate-400 dark:text-slate-500 text-xs font-mono">
                    No matching equations found on local history tracking.
                  </div>
                ) : (
                  filteredHistory.map((h) => (
                    <div
                      key={h.id}
                      className="p-3 bg-slate-50 dark:bg-slate-950/40 hover:bg-slate-100 dark:hover:bg-slate-950 rounded-xl border border-slate-150 dark:border-slate-850 flex items-center justify-between gap-3 group/hist transition duration-150"
                    >
                      <div className="flex-1 min-w-0 font-mono text-xs">
                        <div className="flex items-center gap-2 mb-1.5 text-[10px] text-slate-400 font-semibold select-none">
                          <span className="p-0.5 bg-slate-200 dark:bg-slate-800 rounded font-bold font-mono">fx</span>
                          <span>Timestamp: {h.timestamp}</span>
                        </div>
                        <div className="text-slate-700 dark:text-slate-350 truncate pr-4 text-xs font-semibold">{h.expression}</div>
                        <div className="text-blue-600 dark:text-blue-400 font-extrabold text-sm pl-1.5 border-l border-blue-500/30 mt-1 truncate">
                          = {h.result}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            setExpression(h.expression);
                            setResult(h.result);
                          }}
                          className="p-1 px-2.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 hover:scale-105 rounded-md text-[10px] font-extrabold text-slate-700 dark:text-slate-200 transition"
                          title="Restore calculations values into primary workspace display"
                        >
                          Load
                        </button>
                        <button
                          onClick={() => handleHistoryDelete(h.id)}
                          className="p-1.5 hover:bg-red-50 hover:bg-red-50 dark:p-1.5 dark:hover:bg-red-950/20 rounded-md text-slate-400 hover:text-rose-500 transition"
                          title="Delete calculations item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

          </section>

          {/* RIGHT: AI Assistant panel taking remaining 4 of 12 columns (Bento Grid Aspect) */}
          <aside className="lg:col-span-4 h-auto lg:h-[calc(100vh-140px)] lg:sticky lg:top-[125px] flex flex-col gap-5">
            <MathAssistant 
              currentExpression={expression} 
              currentResult={result} 
            />
          </aside>

        </div>
      </main>

      {/* Styled Bento Footer */}
      <footer className="border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-[#161616]/70 rounded-3xl py-4.5 px-6 text-center text-xs text-slate-500 dark:text-zinc-500 backdrop-blur-md flex flex-col md:flex-row items-center justify-between gap-3 font-mono transition-all duration-300">
        <span>Casio fx-991EX Digital Bento Edition</span>
        <span className="text-[10px] text-orange-500 font-bold bg-orange-500/10 px-2 py-0.5 rounded border border-orange-500/20 uppercase tracking-widest">Proudly powered by Gemini AI</span>
        <span>SYSTEM VERSION 2.4.0</span>
      </footer>
    </div>
  );
}
