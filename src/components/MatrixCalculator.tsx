import React, { useState, useEffect } from 'react';
import * as math from 'mathjs';
import { Grid3X3, ArrowRight } from 'lucide-react';

export default function MatrixCalculator() {
  const [size, setSize] = useState<2 | 3>(2);
  const [matrixA, setMatrixA] = useState<number[][]>([[0, 0], [0, 0]]);
  const [matrixB, setMatrixB] = useState<number[][]>([[0, 0], [0, 0]]);
  
  const [resultMatrix, setResultMatrix] = useState<number[][] | null>(null);
  const [resultScalar, setResultScalar] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionLabel, setActionLabel] = useState<string>('');

  // Re-initialize matrices when size changes
  useEffect(() => {
    const initMatrix = (s: number) => Array(s).fill(0).map(() => Array(s).fill(0));
    setMatrixA(initMatrix(size));
    setMatrixB(initMatrix(size));
    setResultMatrix(null);
    setResultScalar(null);
    setErrorMsg(null);
    setActionLabel('');
  }, [size]);

  const handleCellChange = (matrix: 'A' | 'B', row: number, col: number, val: string) => {
    const numVal = parseFloat(val) || 0;
    if (matrix === 'A') {
      const copy = [...matrixA.map(r => [...r])];
      copy[row][col] = numVal;
      setMatrixA(copy);
    } else {
      const copy = [...matrixB.map(r => [...r])];
      copy[row][col] = numVal;
      setMatrixB(copy);
    }
  };

  const handleCalculate = (type: 'Add' | 'Subtract' | 'Multiply' | 'DetA' | 'DetB' | 'TransposeA' | 'TransposeB' | 'InvA' | 'InvB') => {
    setErrorMsg(null);
    setResultScalar(null);
    setResultMatrix(null);
    
    try {
      if (type === 'Add') {
        const r = math.add(matrixA, matrixB);
        setResultMatrix(r as number[][]);
        setActionLabel('A + B');
      } else if (type === 'Subtract') {
        const r = math.subtract(matrixA, matrixB);
        setResultMatrix(r as number[][]);
        setActionLabel('A - B');
      } else if (type === 'Multiply') {
        const r = math.multiply(matrixA, matrixB);
        setResultMatrix(r as number[][]);
        setActionLabel('Matrix Multiplication (A × B)');
      } else if (type === 'DetA') {
        const r = math.det(matrixA);
        setResultScalar(r);
        setActionLabel('Determinant of A, det(A)');
      } else if (type === 'DetB') {
        const r = math.det(matrixB);
        setResultScalar(r);
        setActionLabel('Determinant of B, det(B)');
      } else if (type === 'TransposeA') {
        const r = math.transpose(matrixA);
        setResultMatrix(r as number[][]);
        setActionLabel('Transpose of A, Aᵀ');
      } else if (type === 'TransposeB') {
        const r = math.transpose(matrixB);
        setResultMatrix(r as number[][]);
        setActionLabel('Transpose of B, Bᵀ');
      } else if (type === 'InvA') {
        const r = math.inv(matrixA);
        setResultMatrix(r as number[][]);
        setActionLabel('Inverse of A, A⁻¹');
      } else if (type === 'InvB') {
        const r = math.inv(matrixB);
        setResultMatrix(r as number[][]);
        setActionLabel('Inverse of B, B⁻¹');
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Arithmetic error during calculation. Ensure matrix is invertible/square.');
    }
  };

  return (
    <div id="matrix-calculator" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm flex flex-col h-full">
      <div className="p-4 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Grid3X3 className="w-5 h-5 text-purple-500" />
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            Matrix Workspace Mode
          </h3>
        </div>
        <div className="flex items-center gap-1.5 p-0.5 rounded-lg bg-slate-200 dark:bg-slate-750">
          <button
            onClick={() => setSize(2)}
            className={`px-2 py-0.5 text-xs font-semibold rounded-md transition-all ${
              size === 2
                ? 'bg-purple-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            2 × 2
          </button>
          <button
            onClick={() => setSize(3)}
            className={`px-2 py-0.5 text-xs font-semibold rounded-md transition-all ${
              size === 3
                ? 'bg-purple-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            3 × 3
          </button>
        </div>
      </div>

      <div className="flex-1 p-5 overflow-y-auto space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Matrix A */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Matrix A</h4>
            <div 
              className="grid gap-2 border border-slate-200 dark:border-slate-800 p-3 rounded-lg bg-slate-50 dark:bg-slate-950"
              style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
            >
              {matrixA.map((row, rIdx) =>
                row.map((val, cIdx) => (
                  <input
                    key={`A-${rIdx}-${cIdx}`}
                    type="number"
                    value={val === 0 ? '' : val}
                    onChange={(e) => handleCellChange('A', rIdx, cIdx, e.target.value)}
                    placeholder="0"
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm p-2 text-center font-bold font-mono rounded focus:border-purple-500 outline-none focus:ring-1 focus:ring-purple-500 text-slate-800 dark:text-white"
                  />
                ))
              )}
            </div>
            <div className="flex flex-wrap gap-1 md:justify-start">
              <button
                onClick={() => handleCalculate('DetA')}
                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[10px] font-semibold rounded text-slate-700 dark:text-slate-300 transition"
              >
                det(A)
              </button>
              <button
                onClick={() => handleCalculate('InvA')}
                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[10px] font-semibold rounded text-slate-700 dark:text-slate-300 transition"
              >
                Inv(A)
              </button>
              <button
                onClick={() => handleCalculate('TransposeA')}
                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[10px] font-semibold rounded text-slate-700 dark:text-slate-300 transition"
              >
                Aᵀ
              </button>
            </div>
          </div>

          {/* Matrix B */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Matrix B</h4>
            <div 
              className="grid gap-2 border border-slate-200 dark:border-slate-800 p-3 rounded-lg bg-slate-50 dark:bg-slate-950"
              style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
            >
              {matrixB.map((row, rIdx) =>
                row.map((val, cIdx) => (
                  <input
                    key={`B-${rIdx}-${cIdx}`}
                    type="number"
                    value={val === 0 ? '' : val}
                    onChange={(e) => handleCellChange('B', rIdx, cIdx, e.target.value)}
                    placeholder="0"
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm p-2 text-center font-bold font-mono rounded focus:border-purple-500 outline-none focus:ring-1 focus:ring-purple-500 text-slate-800 dark:text-white"
                  />
                ))
              )}
            </div>
            <div className="flex flex-wrap gap-1">
              <button
                onClick={() => handleCalculate('DetB')}
                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[10px] font-semibold rounded text-slate-700 dark:text-slate-300 transition"
              >
                det(B)
              </button>
              <button
                onClick={() => handleCalculate('InvB')}
                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[10px] font-semibold rounded text-slate-700 dark:text-slate-300 transition"
              >
                Inv(B)
              </button>
              <button
                onClick={() => handleCalculate('TransposeB')}
                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[10px] font-semibold rounded text-slate-700 dark:text-slate-300 transition"
              >
                Bᵀ
              </button>
            </div>
          </div>
        </div>

        {/* Matrix Operations Box */}
        <div className="flex flex-wrap items-center gap-2 py-3 border-t border-b border-slate-100 dark:border-slate-800">
          <span className="text-xs font-semibold text-slate-500">Operation:</span>
          <button
            onClick={() => handleCalculate('Add')}
            className="px-4 py-1.5 bg-purple-100 hover:bg-purple-200 dark:bg-purple-950/40 dark:hover:bg-purple-900/60 text-xs font-bold rounded-lg text-purple-700 dark:text-purple-300 transition"
          >
            A + B
          </button>
          <button
            onClick={() => handleCalculate('Subtract')}
            className="px-4 py-1.5 bg-purple-100 hover:bg-purple-200 dark:bg-purple-950/40 dark:hover:bg-purple-900/60 text-xs font-bold rounded-lg text-purple-700 dark:text-purple-300 transition"
          >
            A - B
          </button>
          <button
            onClick={() => handleCalculate('Multiply')}
            className="px-4 py-1.5 bg-purple-600 hover:bg-purple-700 text-xs font-bold rounded-lg text-white transition flex items-center gap-1"
          >
            A × B <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Results Presentation Area */}
        <div className="space-y-2">
          {errorMsg && (
            <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-rose-100 dark:border-rose-900/40 text-xs text-rose-500 font-mono rounded-lg">
              {errorMsg}
            </div>
          )}

          {actionLabel && !errorMsg && (
            <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="text-xs font-bold text-purple-600 dark:text-purple-400 capitalize">{actionLabel}:</div>
              
              {resultScalar !== null && (
                <div className="text-xl font-bold font-mono text-slate-900 dark:text-white pl-2">
                  {Number(resultScalar.toFixed(6))}
                </div>
              )}

              {resultMatrix !== null && (
                <div 
                  className="grid gap-2 p-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 rounded max-w-sm mt-1"
                  style={{ gridTemplateColumns: `repeat(${resultMatrix[0].length}, minmax(0, 1fr))` }}
                >
                  {resultMatrix.map((row, rIdx) =>
                    row.map((val, cIdx) => (
                      <div
                        key={`R-${rIdx}-${cIdx}`}
                        className="p-2 border border-slate-100 dark:border-slate-800/80 rounded bg-slate-50 dark:bg-slate-950 text-center font-bold font-mono text-sm text-slate-800 dark:text-indigo-400"
                      >
                        {Number(val.toFixed(5))}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
