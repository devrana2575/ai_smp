import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ALGORITHM_LABELS, getAlgorithmLabel } from "../../utils/modelLabels";

const BAR_COLORS = ["#10b981", "#2563eb", "#8b5cf6", "#f97316", "#06b6d4"];

const METRICS = [
  { value: "avgR2", label: "R² Score" },
  { value: "avgMae", label: "MAE" },
  { value: "avgRmse", label: "RMSE" },
];

const AlgorithmComparisonCard = ({ evaluation }) => {
  const [metric, setMetric] = useState("avgR2");

  const data = useMemo(() => {
    const algorithms = evaluation?.algorithms || {};
    const rows = Object.entries(algorithms)
      .filter(([key]) => Object.prototype.hasOwnProperty.call(ALGORITHM_LABELS, key))
      .map(([key, stats]) => ({
        key,
        name: getAlgorithmLabel(key),
        avgR2: Number(stats?.avgR2 ?? stats?.average_r2 ?? stats?.metrics?.r2_score ?? 0),
        avgMae: Number(stats?.avgMae ?? stats?.metrics?.mae ?? 0),
        avgRmse: Number(stats?.avgRmse ?? stats?.metrics?.rmse ?? 0),
      }));

    return rows.sort((a, b) =>
      metric === "avgR2" ? b[metric] - a[metric] : a[metric] - b[metric]
    );
  }, [evaluation, metric]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 h-full flex flex-col">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h3 className="text-base font-bold text-slate-900">Algorithm Comparison</h3>
        <select
          value={metric}
          onChange={(e) => setMetric(e.target.value)}
          className="border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-medium bg-slate-50 text-slate-700 focus:outline-none focus:border-blue-500"
        >
          {METRICS.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
      </div>

      {data.length > 0 ? (
        <div className="flex-1 min-h-[220px]">
          <ResponsiveContainer width="100%" height={310}>
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 4, right: 24, left: 8, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
              <XAxis
                type="number"
                tick={{ fontSize: 11, fill: "#64748b" }}
                domain={["auto", "auto"]}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={105}
                tick={{ fontSize: 11, fill: "#334155", fontWeight: 500 }}
              />
              <Tooltip
                formatter={(val) => [Number(val).toFixed(3), METRICS.find((m) => m.value === metric)?.label]}
                contentStyle={{
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 4px 12px rgba(15,23,42,0.08)",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey={metric} radius={[0, 6, 6, 0]} barSize={18}>
                {data.map((entry, idx) => (
                  <Cell key={entry.key} fill={BAR_COLORS[idx % BAR_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center py-10 text-center">
          <p className="text-sm text-slate-400">
            Train models for at least one company to view algorithm comparison.
          </p>
        </div>
      )}
    </div>
  );
};

export default AlgorithmComparisonCard;
