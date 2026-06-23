import React, { useState, useEffect } from 'react';
import * as math from 'mathjs';
import { Sigma, HelpCircle } from 'lucide-react';

export default function StatisticsCalculator() {
  const [numbersStr, setNumbersStr] = useState<string>('12, 15, 18, 22, 20, 15, 25');
  const [stats, setStats] = useState<{
    count: number;
    mean: number;
    median: number;
    mode: number[];
    stdDev: number;
    variance: number;
    sum: number;
    min: number;
    max: number;
  } | null>(null);

  // Custom Combination & Permutation inputs
  const [n, setN] = useState<number>(10);
  const [r, setR] = useState<number>(3);
  const [nCr, setNCr] = useState<number | null>(null);
  const [nPr, setNPr] = useState<number | null>(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Calculate standard stats whenever input series changes
  useEffect(() => {
    calculateStats();
  }, [numbersStr]);

  // Calculate combination/permutation on inputs change
  useEffect(() => {
    try {
      if (n >= 0 && r >= 0 && n >= r) {
        setNCr(math.combinations(n, r));
        setNPr(math.permutations(n, r));
      } else {
        setNCr(null);
        setNPr(null);
      }
    } catch (e) {
      setNCr(null);
      setNPr(null);
    }
  }, [n, r]);

  const calculateStats = () => {
    setErrorMsg(null);
    if (!numbersStr.trim()) {
      setStats(null);
      return;
    }

    // Split and clean parameters
    const cleaned = numbersStr
      .split(/[\s,;]+/)
      .map((x) => x.trim())
      .filter((x) => x !== '')
      .map((x) => parseFloat(x));

    const invalid = cleaned.some((x) => isNaN(x));
    if (invalid || cleaned.length === 0) {
      setErrorMsg('Invalid list formatting. Please separate numbers with commas, spaces, or semicolons.');
      setStats(null);
      return;
    }

    try {
      const count = cleaned.length;
      const sum = math.sum(cleaned);
      const mean = math.mean(cleaned);
      const median = math.median(cleaned);
      
      // Math.js mode helper returns an array of modal items
      const modeResult = math.mode(cleaned);
      const mode = Array.isArray(modeResult) ? modeResult : [modeResult];

      // Standard deviation and Variance (sample rates)
      const variance = count > 1 ? (math.variance(cleaned) as any) : 0;
      const stdDev = count > 1 ? (math.std(cleaned) as any) : 0;
      const min = math.min(cleaned) as any;
      const max = math.max(cleaned) as any;

      setStats({
        count,
        mean,
        median,
        mode,
        stdDev,
        variance,
        sum,
        min,
        max,
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Arithmetic error compiling statistical metrics.');
      setStats(null);
    }
  };

  return (
    <div id="statistics-calculator" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm flex flex-col h-full">
      <div className="p-4 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center gap-2">
        <Sigma className="w-5 h-5 text-emerald-500" />
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          Statistics & Probability Mode
        </h3>
      </div>

      <div className="flex-1 p-5 overflow-y-auto space-y-5">
        {/* Sample inputs list */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Number Series Sequence Sample Data
          </label>
          <textarea
            rows={2}
            value={numbersStr}
            onChange={(e) => setNumbersStr(e.target.value)}
            className="w-full border border-slate-200 dark:border-slate-800 p-2 text-sm font-mono bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-white rounded-lg focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
            placeholder="e.g. 10, 20, 30, 40"
          />
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-50 dark:bg-red-950/20 border border-rose-100 dark:border-rose-900/30 text-xs text-rose-500 font-mono rounded-lg">
            {errorMsg}
          </div>
        )}

        {/* Stats Summary Panel */}
        {stats && !errorMsg && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-3 border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-lg">
              <div className="text-[10px] uppercase font-bold text-slate-400">Sample Count (n)</div>
              <div className="text-lg font-bold font-mono text-slate-800 dark:text-white">{stats.count}</div>
            </div>
            <div className="p-3 border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-lg">
              <div className="text-[10px] uppercase font-bold text-slate-400">Arithmetic Mean (μ)</div>
              <div className="text-lg font-bold font-mono text-emerald-600 dark:text-emerald-400">
                {Number(stats.mean.toFixed(4))}
              </div>
            </div>
            <div className="p-3 border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-lg">
              <div className="text-[10px] uppercase font-bold text-slate-400">Median Value</div>
              <div className="text-lg font-bold font-mono text-slate-800 dark:text-white">
                {Number(stats.median.toFixed(4))}
              </div>
            </div>
            <div className="p-3 border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-lg">
              <div className="text-[10px] uppercase font-bold text-slate-400">Mode List</div>
              <div className="text-lg font-bold font-mono text-slate-800 dark:text-white">
                {stats.mode.length > 0 ? stats.mode.join(', ') : 'None'}
              </div>
            </div>
            <div className="p-3 border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-lg">
              <div className="text-[10px] uppercase font-bold text-slate-400">Std Dev (σ)</div>
              <div className="text-lg font-bold font-mono text-slate-800 dark:text-white">
                {Number(stats.stdDev.toFixed(4))}
              </div>
            </div>
            <div className="p-3 border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-lg">
              <div className="text-[10px] uppercase font-bold text-slate-400">Sample Variance (s²)</div>
              <div className="text-lg font-bold font-mono text-slate-800 dark:text-white">
                {Number(stats.variance.toFixed(4))}
              </div>
            </div>
            <div className="p-3 border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-lg col-span-2 sm:col-span-1">
              <div className="text-[10px] uppercase font-bold text-slate-400">Sum (∑x)</div>
              <div className="text-lg font-bold font-mono text-slate-800 dark:text-white">
                {Number(stats.sum.toFixed(4))}
              </div>
            </div>
            <div className="p-3 border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-lg">
              <div className="text-[10px] uppercase font-bold text-slate-400">Min value</div>
              <div className="text-lg font-bold font-mono text-slate-800 dark:text-white">{stats.min}</div>
            </div>
            <div className="p-3 border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-lg">
              <div className="text-[10px] uppercase font-bold text-slate-400">Max value</div>
              <div className="text-lg font-bold font-mono text-slate-800 dark:text-white">{stats.max}</div>
            </div>
          </div>
        )}

        {/* Combinations and Permutations */}
        <div className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-3">
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
            <HelpCircle className="w-3.5 h-3.5 text-blue-500" /> nCr & nPr Probability Combinatorics
          </h4>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 p-2.5 rounded-lg">
              <span className="text-[10px] font-bold text-slate-400">Total Items (n)</span>
              <input
                type="number"
                value={n}
                onChange={(e) => setN(parseInt(e.target.value) || 0)}
                className="bg-transparent border-none outline-none font-bold text-lg text-slate-800 dark:text-white font-mono w-full"
                min="0"
              />
            </div>
            <div className="flex flex-col bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 p-2.5 rounded-lg">
              <span className="text-[10px] font-bold text-slate-400">Chosen Items (r)</span>
              <input
                type="number"
                value={r}
                onChange={(e) => setR(parseInt(e.target.value) || 0)}
                className="bg-transparent border-none outline-none font-bold text-lg text-slate-800 dark:text-white font-mono w-full"
                min="0"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 mt-1.5">
            <div className="p-3.5 bg-blue-50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-950/40 rounded-lg flex flex-col">
              <span className="text-[9px] uppercase font-bold text-blue-600 dark:text-blue-400">Combination nCr</span>
              <span className="text-lg font-bold font-mono text-blue-700 dark:text-blue-300">
                {nCr !== null ? nCr.toLocaleString() : 'N/A'}
              </span>
            </div>
            <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-950/40 rounded-lg flex flex-col">
              <span className="text-[9px] uppercase font-bold text-emerald-600 dark:text-emerald-400">Permutation nPr</span>
              <span className="text-lg font-bold font-mono text-emerald-700 dark:text-emerald-300">
                {nPr !== null ? nPr.toLocaleString() : 'N/A'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
