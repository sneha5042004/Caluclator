import React, { useState, useEffect } from 'react';
import { Scale, RefreshCw, ArrowRightLeft } from 'lucide-react';
import { UnitType, Unit } from '../types';

const UNIT_GROUPS: Record<UnitType, { label: string; units: Record<string, Unit> }> = {
  length: {
    label: 'Length',
    units: {
      m: { value: 'm', label: 'Meters (m)', factor: 1 },
      km: { value: 'km', label: 'Kilometers (km)', factor: 1000 },
      cm: { value: 'cm', label: 'Centimeters (cm)', factor: 0.01 },
      mm: { value: 'mm', label: 'Millimeters (mm)', factor: 0.001 },
      inch: { value: 'inch', label: 'Inches (in)', factor: 0.0254 },
      ft: { value: 'ft', label: 'Feet (ft)', factor: 0.3048 },
      yd: { value: 'yd', label: 'Yards (yd)', factor: 0.9144 },
      mi: { value: 'mi', label: 'Miles (mi)', factor: 1609.344 },
    },
  },
  weight: {
    label: 'Weight & Mass',
    units: {
      kg: { value: 'kg', label: 'Kilograms (kg)', factor: 1 },
      g: { value: 'g', label: 'Grams (g)', factor: 0.001 },
      mg: { value: 'mg', label: 'Milligrams (mg)', factor: 0.000001 },
      lb: { value: 'lb', label: 'Pounds (lb)', factor: 0.45359237 },
      oz: { value: 'oz', label: 'Ounces (oz)', factor: 0.028349523 },
      ton: { value: 'ton', label: 'Metric Tons (t)', factor: 1000 },
    },
  },
  temperature: {
    label: 'Temperature',
    units: {
      C: { value: 'C', label: 'Celsius (°C)', factor: 1 },
      F: { value: 'F', label: 'Fahrenheit (°F)', factor: 1 },
      K: { value: 'K', label: 'Kelvin (K)', factor: 1 },
    },
  },
  currency: {
    label: 'Currency (Live rates)',
    units: {
      USD: { value: 'USD', label: 'US Dollar (USD)', factor: 1 },
      EUR: { value: 'EUR', label: 'Euro (EUR)', factor: 0.92 },
      GBP: { value: 'GBP', label: 'British Pound (GBP)', factor: 0.79 },
      JPY: { value: 'JPY', label: 'Japanese Yen (JPY)', factor: 155.0 },
      INR: { value: 'INR', label: 'Indian Rupee (INR)', factor: 83.5 },
      AUD: { value: 'AUD', label: 'Australian Dollar (AUD)', factor: 1.51 },
      CAD: { value: 'CAD', label: 'Canadian Dollar (CAD)', factor: 1.37 },
      CNY: { value: 'CNY', label: 'Chinese Yuan (CNY)', factor: 7.25 },
      SGD: { value: 'SGD', label: 'Singapore Dollar (SGD)', factor: 1.35 },
    },
  },
  area: {
    label: 'Area',
    units: {
      'm2': { value: 'm2', label: 'Square Meters (m²)', factor: 1 },
      'km2': { value: 'km2', label: 'Square Kilometers (km²)', factor: 1000000 },
      'cm2': { value: 'cm2', label: 'Square Centimeters (cm²)', factor: 0.0001 },
      hectare: { value: 'hectare', label: 'Hectares (ha)', factor: 10000 },
      acre: { value: 'acre', label: 'Acres (ac)', factor: 4046.856 },
      'sq_ft': { value: 'sq_ft', label: 'Square Feet (sq ft)', factor: 0.092903 },
    },
  },
  volume: {
    label: 'Volume',
    units: {
      L: { value: 'L', label: 'Liters (L)', factor: 1 },
      mL: { value: 'mL', label: 'Milliliters (mL)', factor: 0.001 },
      'm3': { value: 'm3', label: 'Cubic Meters (m³)', factor: 1000 },
      gal: { value: 'gal', label: 'US Gallons (gal)', factor: 3.78541 },
      qt: { value: 'qt', label: 'Quarts (qt)', factor: 0.946353 },
      cup: { value: 'cup', label: 'Cups (cup)', factor: 0.236588 },
      'fl_oz': { value: 'fl_oz', label: 'Fluid Ounces (fl oz)', factor: 0.0295735 },
    },
  },
  speed: {
    label: 'Speed',
    units: {
      'm/s': { value: 'm/s', label: 'Meters / Second (m/s)', factor: 1 },
      'km/h': { value: 'km/h', label: 'Kilometers / Hour (km/h)', factor: 0.277778 },
      mph: { value: 'mph', label: 'Miles / Hour (mph)', factor: 0.44704 },
      knot: { value: 'knot', label: 'Knots (kt)', factor: 0.514444 },
    },
  },
  time: {
    label: 'Time',
    units: {
      s: { value: 's', label: 'Seconds (s)', factor: 1 },
      min: { value: 'min', label: 'Minutes (min)', factor: 60 },
      hr: { value: 'hr', label: 'Hours (hr)', factor: 3600 },
      day: { value: 'day', label: 'Days (d)', factor: 86400 },
      week: { value: 'week', label: 'Weeks (w)', factor: 604800 },
      year: { value: 'year', label: 'Years (y)', factor: 31536000 },
    },
  },
};

export default function UnitConverter() {
  const [activeTab, setActiveTab] = useState<UnitType>('length');
  const [inputValue, setInputValue] = useState<string>('1');
  const [outputValue, setOutputValue] = useState<string>('');
  const [fromUnit, setFromUnit] = useState<string>('');
  const [toUnit, setToUnit] = useState<string>('');
  const [liveCurrencyRates, setLiveCurrencyRates] = useState<Record<string, number> | null>(null);
  const [ratesLoading, setRatesLoading] = useState(false);

  // Initialize selected units on tab change
  useEffect(() => {
    const keys = Object.keys(UNIT_GROUPS[activeTab].units);
    setFromUnit(keys[0]);
    setToUnit(keys[1] || keys[0]);
  }, [activeTab]);

  // Fetch live currency rates proxy endpoint
  useEffect(() => {
    if (activeTab === 'currency' && !liveCurrencyRates) {
      setRatesLoading(true);
      fetch('/api/currency-rates')
        .then((res) => res.json())
        .then((data) => {
          if (data && data.rates) {
            setLiveCurrencyRates(data.rates);
          }
          setRatesLoading(false);
        })
        .catch((err) => {
          console.error(err);
          setRatesLoading(false);
        });
    }
  }, [activeTab]);

  // Calculate whenever values or selections change
  useEffect(() => {
    calculateConversion();
  }, [inputValue, fromUnit, toUnit, activeTab, liveCurrencyRates]);

  const calculateConversion = () => {
    const num = parseFloat(inputValue);
    if (isNaN(num)) {
      setOutputValue('');
      return;
    }

    if (fromUnit === toUnit) {
      setOutputValue(inputValue);
      return;
    }

    const units = UNIT_GROUPS[activeTab].units;
    const uFrom = units[fromUnit];
    const uTo = units[toUnit];

    if (!uFrom || !uTo) return;

    // Special temperature conversions
    if (activeTab === 'temperature') {
      let celsiusVal = num;
      if (fromUnit === 'F') {
        celsiusVal = (num - 32) / 1.8;
      } else if (fromUnit === 'K') {
        celsiusVal = num - 273.15;
      }

      let finalVal = celsiusVal;
      if (toUnit === 'F') {
        finalVal = celsiusVal * 1.8 + 32;
      } else if (toUnit === 'K') {
        finalVal = celsiusVal + 273.15;
      }
      setOutputValue(Number(finalVal.toFixed(6)).toString());
      return;
    }

    // Special currency conversion via live rate factors relative to base unit USD
    if (activeTab === 'currency') {
      const rates = liveCurrencyRates || {
        USD: 1.0, EUR: 0.92, GBP: 0.79, JPY: 155.0, INR: 83.5, AUD: 1.51, CAD: 1.37, CNY: 7.25, SGD: 1.35
      };
      
      const rFrom = rates[fromUnit] || uFrom.factor;
      const rTo = rates[toUnit] || uTo.factor;

      // Convert to USD base first, then to target currency
      const usdVal = num / rFrom;
      const result = usdVal * rTo;
      setOutputValue(Number(result.toFixed(4)).toString());
      return;
    }

    // Standard metric factors conversion relative to helper base unit
    const baseValue = num * uFrom.factor;
    const resultValue = baseValue / uTo.factor;
    setOutputValue(Number(resultValue.toFixed(6)).toString());
  };

  const handleSwap = () => {
    const temp = fromUnit;
    setFromUnit(toUnit);
    setToUnit(temp);
  };

  return (
    <div id="unit-converter" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm flex flex-col h-full">
      <div className="p-4 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center gap-2">
        <Scale className="w-5 h-5 text-indigo-500" />
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          Professional Unit Converter
        </h3>
      </div>

      {/* Tabs navigation */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 overflow-x-auto scrollbar-none bg-slate-50 dark:bg-slate-950/40 p-1 gap-1">
        {(Object.keys(UNIT_GROUPS) as UnitType[]).map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {UNIT_GROUPS[tab].label}
            </button>
          );
        })}
      </div>

      <div className="flex-1 p-5 flex flex-col justify-center gap-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
          {/* FROM side */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">From</label>
            <div className="flex flex-col bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2.5">
              <select
                value={fromUnit}
                onChange={(e) => setFromUnit(e.target.value)}
                className="bg-transparent border-none outline-none text-sm font-medium text-slate-700 dark:text-slate-200 mb-1 w-full"
              >
                {Object.entries(UNIT_GROUPS[activeTab].units).map(([key, unit]) => (
                  <option key={key} value={key} className="dark:bg-slate-900">
                    {unit.label}
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                className="bg-transparent border-none outline-none text-xl font-bold font-mono text-slate-900 dark:text-slate-100 w-full"
                placeholder="0"
                min="0"
              />
            </div>
          </div>

          {/* Sizing/Swap Button */}
          <div className="flex justify-center md:pt-6">
            <button
              onClick={handleSwap}
              type="button"
              className="p-2.5 rounded-full bg-slate-100 hover:bg-indigo-50 dark:bg-slate-800 dark:hover:bg-indigo-950/55 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition shadow-sm border border-slate-200 dark:border-slate-700"
              title="Swap units"
            >
              <ArrowRightLeft className="w-4 h-4 md:rotate-90" />
            </button>
          </div>

          {/* TO side */}
          <div className="space-y-2 md:col-start-2">
            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">To</label>
            <div className="flex flex-col bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2.5">
              <select
                value={toUnit}
                onChange={(e) => setToUnit(e.target.value)}
                className="bg-transparent border-none outline-none text-sm font-medium text-slate-700 dark:text-slate-200 mb-1 w-full"
              >
                {Object.entries(UNIT_GROUPS[activeTab].units).map(([key, unit]) => (
                  <option key={key} value={key} className="dark:bg-slate-900">
                    {unit.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={outputValue}
                readOnly
                className="bg-transparent border-none outline-none text-xl font-bold font-mono text-indigo-600 dark:text-indigo-400 w-full cursor-default"
                placeholder="0"
              />
            </div>
          </div>
        </div>

        {activeTab === 'currency' && (
          <div className="text-[10px] text-slate-400 dark:text-slate-500 flex items-center justify-between font-mono bg-slate-50 dark:bg-slate-950/35 p-2 rounded-md">
            <span>
              {ratesLoading ? (
                <span className="animate-pulse">Refreshing live exchange rates...</span>
              ) : liveCurrencyRates ? (
                'Live currency conversion rates powered by real-time API.'
              ) : (
                'Offline fallback rates loaded successfully.'
              )}
            </span>
            <button 
              onClick={() => {
                setLiveCurrencyRates(null);
              }}
              className="hover:text-indigo-500 flex items-center gap-0.5"
              title="Reload rates"
            >
              <RefreshCw className="w-3 h-3" /> Refresh
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
