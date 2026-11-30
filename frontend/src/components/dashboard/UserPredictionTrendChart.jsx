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
        const data = await predictionService.getStockData(selectedSymbol, period);
        if (!active) return;
        const rows = Array.isArray(data?.data) ? data.data : [];
        setStockData(rows);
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
    <div className="bg-white rounded-xl shadow-md p-6">
      <div className="flex flex-col gap-4 mb-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h3 className="text-lg font-bold text-gray-800">Stock Trend</h3>
          <p className="text-sm text-gray-500">
            Historical and predicted prices for your predicted stocks
          </p>
          {selectedCompany && (
            <p className="text-sm text-gray-700 mt-1">
              <span className="font-semibold">{selectedCompany.companyName}</span>{" "}
              <span className="text-gray-500">({selectedCompany.symbol})</span>
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <select
            value={selectedSymbol}
            onChange={(e) => setSelectedSymbol(e.target.value)}
            disabled={loadingHistory || companies.length === 0}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white min-w-[220px] disabled:bg-gray-100 disabled:text-gray-400"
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

          <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
            {PERIODS.map((p) => (
              <button
                key={p.value}
                onClick={() => setPeriod(p.value)}
                disabled={companies.length === 0}
                className={`px-3 py-1.5 text-sm rounded-md font-medium transition disabled:opacity-50 ${
                  period === p.value
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loadingHistory ? (
        <div className="h-[360px] flex items-center justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
        </div>
      ) : companies.length === 0 ? (
        <div className="h-[360px] flex items-center justify-center text-center px-4">
          <p className="text-gray-500">
            Generate your first stock prediction to view your stock trend chart.
          </p>
        </div>
      ) : loadingChart ? (
        <div className="h-[360px] flex items-center justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
        </div>
      ) : chartError ? (
        <div className="h-[360px] flex items-center justify-center text-center px-4">
          <p className="text-red-500 text-sm">{chartError}</p>
        </div>
      ) : chartData.length === 0 ? (
        <div className="h-[360px] flex items-center justify-center text-center px-4">
          <p className="text-gray-500 text-sm">No stock data available for the selected period.</p>
        </div>
      ) : (
        <>
          {!hasPredictedInRange && (
            <p className="text-xs text-amber-600 mb-2">
              No prediction points found in the selected time range. Historical prices are shown.
            </p>
          )}
          <ResponsiveContainer width="100%" height={360}>
            <LineChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11 }}
                interval="preserveStartEnd"
                minTickGap={24}
              />
              <YAxis
                domain={["auto", "auto"]}
                tick={{ fontSize: 11 }}
                tickFormatter={formatPrice}
                width={75}
              />
              <Tooltip
                formatter={(value, name) => [
                  value === null || value === undefined ? "N/A" : `₹${formatPrice(value)}`,
                  name,
                ]}
                labelFormatter={(label, payload) => payload?.[0]?.payload?.fullDate || label}
                contentStyle={{
                  borderRadius: "8px",
                  border: "none",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                }}
              />
              <Legend />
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
        </>
      )}
    </div>
  );
};

export default UserPredictionTrendChart;
