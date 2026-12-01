import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import toast from "react-hot-toast";
import { predictionService } from "../../services/predictionService";

const PERIODS = [
  { label: "1M", value: "1mo" },
  { label: "3M", value: "3mo" },
  { label: "6M", value: "6mo" },
  { label: "1Y", value: "1y" },
];

const formatPrice = (value) =>
  Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 });

const formatVolume = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return "—";
  if (num >= 1e7) return `${(num / 1e7).toFixed(2)}Cr`;
  if (num >= 1e6) return `${(num / 1e6).toFixed(2)}M`;
  if (num >= 1e3) return `${(num / 1e3).toFixed(1)}K`;
  return String(num);
};

const toDateKey = (value) => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return format(parsed, "yyyy-MM-dd");
};

const UserPredictionTrendChart = () => {
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [selectedSymbol, setSelectedSymbol] = useState("");
  const [period, setPeriod] = useState("6mo");
  const [stockData, setStockData] = useState([]);
  const [regime, setRegime] = useState(null);
  const [loadingChart, setLoadingChart] = useState(false);
  const [chartError, setChartError] = useState("");

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const data = await predictionService.getHistory();
        const predictions = Array.isArray(data) ? data : [];
        setHistory(predictions);
      } catch (error) {
        toast.error(error.response?.data?.detail || "Failed to load prediction history");
        setHistory([]);
      } finally {
        setLoadingHistory(false);
      }
    };
    loadHistory();
  }, []);

  const companies = useMemo(() => {
    const map = new Map();
    for (const pred of history) {
      if (!pred?.symbol || map.has(pred.symbol)) continue;
      map.set(pred.symbol, {
        symbol: pred.symbol,
        companyName: pred.companyName || pred.symbol,
      });
    }
    return Array.from(map.values());
  }, [history]);

  useEffect(() => {
    if (!selectedSymbol && companies.length > 0) {
      setSelectedSymbol(companies[0].symbol);
    }
  }, [companies, selectedSymbol]);

  const selectedCompany = companies.find((c) => c.symbol === selectedSymbol);

  useEffect(() => {
    if (!selectedSymbol) {
      setStockData([]);
      setChartError("");
      return;
    }

    let active = true;
    const loadStockData = async () => {
      setLoadingChart(true);
      setChartError("");
      try {
        const [data, regimeData] = await Promise.all([
          predictionService.getStockData(selectedSymbol, period),
          predictionService.getMarketRegime(selectedSymbol).catch(() => null),
        ]);
        if (!active) return;
        const rows = Array.isArray(data?.data) ? data.data : [];
        setStockData(rows);
        setRegime(regimeData);
      } catch (error) {
        if (!active) return;
        setStockData([]);
        setChartError(error.response?.data?.detail || "Failed to load stock trend data");
      } finally {
        if (active) setLoadingChart(false);
      }
    };

    loadStockData();
    return () => {
      active = false;
    };
  }, [selectedSymbol, period]);

  const latestQuote = useMemo(() => {
    if (!stockData.length) return null;
    const last = stockData[stockData.length - 1];
    const prev = stockData.length > 1 ? stockData[stockData.length - 2] : null;
    const close = Number(last?.Close);
    const prevClose = prev ? Number(prev?.Close) : null;
    const diff = prevClose && Number.isFinite(close) ? close - prevClose : null;
    const pct = diff !== null && prevClose > 0 ? (diff / prevClose) * 100 : null;
    return {
      close,
      high: Number(last?.High),
      low: Number(last?.Low),
      open: Number(last?.Open),
      volume: last?.Volume,
      diff,
      pct,
    };
  }, [stockData]);

  const chartData = useMemo(() => {
    if (!stockData.length) return [];

    const byDate = new Map();
    for (const row of stockData) {
      const key = toDateKey(row.Date);
      if (!key) continue;
      const parsed = new Date(row.Date);
      byDate.set(key, {
        date: format(parsed, "MMM dd"),
        fullDate: format(parsed, "MMM dd, yyyy"),
        actual: row.Close,
        predicted: null,
        sortTime: parsed.getTime(),
      });
    }

    const rangeStart = Math.min(...Array.from(byDate.values()).map((d) => d.sortTime));
    const rangeEnd = Math.max(...Array.from(byDate.values()).map((d) => d.sortTime));

    const symbolPredictions = history
      .filter((p) => p?.symbol === selectedSymbol && p?.predictedPrice != null)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

    for (const pred of symbolPredictions) {
      const key = toDateKey(pred.createdAt);
      if (!key) continue;
      const predTime = new Date(pred.createdAt).getTime();
      if (predTime < rangeStart || predTime > rangeEnd) continue;

      if (byDate.has(key)) {
        byDate.get(key).predicted = Number(pred.predictedPrice);
      } else {
        const parsed = new Date(pred.createdAt);
        byDate.set(key, {
          date: format(parsed, "MMM dd"),
          fullDate: format(parsed, "MMM dd, yyyy"),
          actual: null,
          predicted: Number(pred.predictedPrice),
          sortTime: parsed.getTime(),
        });
      }
    }

    return Array.from(byDate.values()).sort((a, b) => a.sortTime - b.sortTime);
  }, [stockData, history, selectedSymbol]);

  const hasPredictedInRange = chartData.some((d) => d.predicted != null);

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 h-full flex flex-col">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <h3 className="text-base font-bold text-slate-900">Stock Trend</h3>
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Live
          </span>
          {regime?.regime && (
            <span
              title={regime.reason || "Market Regime"}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                regime.regime === "bull"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : regime.regime === "bear"
                  ? "bg-red-50 text-red-700 border-red-200"
                  : "bg-amber-50 text-amber-700 border-amber-200"
              }`}
            >
              {regime.regime === "bull"
                ? "🐂 Bull"
                : regime.regime === "bear"
                ? "🐻 Bear"
                : "• Neutral"}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 hidden sm:inline">Select Company</span>
          <select
            value={selectedSymbol}
            onChange={(e) => setSelectedSymbol(e.target.value)}
            disabled={loadingHistory || companies.length === 0}
            className="border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-medium bg-slate-50 text-slate-800 min-w-[190px] focus:outline-none focus:bg-white focus:border-blue-500 disabled:opacity-50"
          >
            {companies.length === 0 ? (
              <option value="">No predicted companies</option>
            ) : (
              companies.map((company) => (
                <option key={company.symbol} value={company.symbol}>
                  {company.companyName} ({company.symbol})
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {/* Price & OHLCV Summary */}
      {selectedCompany && latestQuote && Number.isFinite(latestQuote.close) && (
        <div className="flex flex-wrap items-center justify-between gap-4 pb-3 mb-3 border-b border-slate-100">
          <div>
            <p className="text-xs font-medium text-slate-500">
              <span className="font-semibold text-slate-800">{selectedCompany.companyName}</span>{" "}
              ({selectedCompany.symbol})
            </p>
            <div className="flex items-baseline gap-2.5 mt-0.5">
              <span className="text-2xl font-bold text-slate-900">
                ₹{formatPrice(latestQuote.close)}
              </span>
              {latestQuote.diff !== null && latestQuote.pct !== null && (
                <span
                  className={`text-xs font-semibold ${
                    latestQuote.diff >= 0 ? "text-emerald-600" : "text-red-600"
                  }`}
                >
                  {latestQuote.diff >= 0 ? "▲" : "▼"} {latestQuote.diff >= 0 ? "+" : ""}
                  {latestQuote.diff.toFixed(2)} ({latestQuote.pct >= 0 ? "+" : ""}
                  {latestQuote.pct.toFixed(2)}%)
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-4 text-xs">
            <div>
              <p className="text-slate-400">High</p>
              <p className="font-semibold text-slate-800 mt-0.5">
                {Number.isFinite(latestQuote.high) ? formatPrice(latestQuote.high) : "—"}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Low</p>
              <p className="font-semibold text-slate-800 mt-0.5">
                {Number.isFinite(latestQuote.low) ? formatPrice(latestQuote.low) : "—"}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Open</p>
              <p className="font-semibold text-slate-800 mt-0.5">
                {Number.isFinite(latestQuote.open) ? formatPrice(latestQuote.open) : "—"}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Volume</p>
              <p className="font-semibold text-slate-800 mt-0.5">{formatVolume(latestQuote.volume)}</p>
            </div>
          </div>
        </div>
      )}

      {/* Period Buttons */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex gap-1 bg-slate-100 rounded-lg p-1">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => setPeriod(p.value)}
              disabled={companies.length === 0}
              className={`px-2.5 py-1 text-xs rounded-md font-medium transition disabled:opacity-50 ${
                period === p.value
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        {!hasPredictedInRange && chartData.length > 0 && (
          <span className="text-[11px] text-amber-600">Historical prices shown</span>
        )}
      </div>

      {/* Chart Area */}
      {loadingHistory ? (
        <div className="h-[290px] flex items-center justify-center">
          <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-blue-600" />
        </div>
      ) : companies.length === 0 ? (
        <div className="h-[290px] flex items-center justify-center text-center px-4">
          <p className="text-sm text-slate-500">
            Generate your first stock prediction to view your stock trend chart.
          </p>
        </div>
      ) : loadingChart ? (
        <div className="h-[290px] flex items-center justify-center">
          <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-blue-600" />
        </div>
      ) : chartError ? (
        <div className="h-[290px] flex items-center justify-center text-center px-4">
          <p className="text-red-500 text-sm">{chartError}</p>
        </div>
      ) : chartData.length === 0 ? (
        <div className="h-[290px] flex items-center justify-center text-center px-4">
          <p className="text-slate-500 text-sm">No stock data available for the selected period.</p>
        </div>
      ) : (
        <div className="flex-1 min-h-[280px]">
          <ResponsiveContainer width="100%" height={290}>
            <LineChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11, fill: "#64748b" }}
                interval="preserveStartEnd"
                minTickGap={24}
              />
              <YAxis
                domain={["auto", "auto"]}
                tick={{ fontSize: 11, fill: "#64748b" }}
                tickFormatter={formatPrice}
                width={56}
              />
              <Tooltip
                formatter={(value, name) => [
                  value === null || value === undefined ? "N/A" : `₹${formatPrice(value)}`,
                  name,
                ]}
                labelFormatter={(label, payload) => payload?.[0]?.payload?.fullDate || label}
                contentStyle={{
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 4px 12px rgba(15,23,42,0.08)",
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Line
                type="monotone"
                dataKey="actual"
                name="Historical Price"
                stroke="#2563eb"
                strokeWidth={2}
                dot={false}
                connectNulls
              />
              <Line
                type="monotone"
                dataKey="predicted"
                name="Predicted Price"
                stroke="#10b981"
                strokeWidth={2}
                strokeDasharray="5 4"
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
                connectNulls={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export default UserPredictionTrendChart;
