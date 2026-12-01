import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { companyService } from "../../services/companyService";
import { predictionService } from "../../services/predictionService";
import { ALGORITHM_OPTIONS } from "../../utils/modelLabels";

const QuickPredictCard = ({ onPredicted }) => {
  const [companies, setCompanies] = useState([]);
  const [symbol, setSymbol] = useState("");
  const [algorithm, setAlgorithm] = useState("ensemble");
  const [isTrained, setIsTrained] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadCompanies = async () => {
      try {
        const data = await companyService.getAll();
        const list = Array.isArray(data) ? data : [];
        setCompanies(list);
        if (list.length > 0) setSymbol(list[0].symbol);
      } catch {
        setCompanies([]);
      }
    };
    loadCompanies();
  }, []);

  useEffect(() => {
    if (!symbol) return;
    let active = true;
    const loadStatusAndEval = async () => {
      setResult(null);
      try {
        const [statusRes, evalRes] = await Promise.allSettled([
          predictionService.getModelStatus(symbol),
          predictionService.getEvaluation(symbol),
        ]);
        if (!active) return;

        if (statusRes.status === "fulfilled") {
          const modelFlags = Object.values(statusRes.value?.models || {});
          setIsTrained(modelFlags.some(Boolean));
        } else {
          setIsTrained(false);
        }

        if (evalRes.status === "fulfilled" && evalRes.value?.evaluation) {
          setMetrics(evalRes.value);
        } else {
          setMetrics(null);
        }
      } catch {
        if (active) {
          setIsTrained(false);
          setMetrics(null);
        }
      }
    };
    loadStatusAndEval();
    return () => {
      active = false;
    };
  }, [symbol]);

  const handlePredict = async () => {
    if (!symbol) return;
    setLoading(true);
    try {
      if (!isTrained) {
        toast.loading("Training models for " + symbol + "...", { id: "quick-train" });
        await predictionService.train(symbol, "1y");
        toast.dismiss("quick-train");
        setIsTrained(true);
        const evalRes = await predictionService.getEvaluation(symbol).catch(() => null);
        if (evalRes?.evaluation) setMetrics(evalRes);
      }
      const pred = await predictionService.predict(symbol, algorithm);
      setResult(pred);
      toast.success("Prediction generated!");
      onPredicted?.();
    } catch (error) {
      toast.dismiss("quick-train");
      toast.error(error.response?.data?.detail || "Prediction failed");
    } finally {
      setLoading(false);
    }
  };

  const selectedMetrics = (() => {
    if (!metrics?.evaluation) return null;
    if (algorithm === "ensemble") return metrics.best_model_metrics;
    return metrics.evaluation[algorithm]?.metrics || metrics.best_model_metrics;
  })();

  const currentPrice = Number(result?.currentPrice ?? result?.current_price);
  const predictedPrice = Number(result?.predictedPrice ?? result?.predicted_price);
  const diff = Number.isFinite(currentPrice) && Number.isFinite(predictedPrice)
    ? predictedPrice - currentPrice
    : null;
  const pct = diff !== null && currentPrice > 0 ? (diff / currentPrice) * 100 : null;
  const signal = result?.signal || "HOLD";

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 h-full flex flex-col">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h3 className="text-base font-bold text-slate-900">AI Prediction</h3>
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
            isTrained
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : "bg-slate-100 text-slate-600 border-slate-200"
          }`}
        >
          {isTrained ? "✦ Trained" : "Ready to Train"}
        </span>
      </div>

      <div className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">
            Select Company
          </label>
          <select
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            disabled={companies.length === 0 || loading}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium bg-slate-50 text-slate-800 focus:outline-none focus:bg-white focus:border-blue-500"
          >
            {companies.map((c) => (
              <option key={c._id} value={c.symbol}>
                {c.name} ({c.symbol})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">
            Select Algorithm
          </label>
          <select
            value={algorithm}
            onChange={(e) => setAlgorithm(e.target.value)}
            disabled={loading}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium bg-slate-50 text-slate-800 focus:outline-none focus:bg-white focus:border-blue-500"
          >
            {ALGORITHM_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handlePredict}
          disabled={!symbol || loading}
          className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white py-2.5 px-4 rounded-lg text-sm font-semibold shadow-sm transition-colors disabled:opacity-60"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          {loading ? (isTrained ? "Predicting..." : "Training & Predicting...") : "Predict Stock Price"}
        </button>
      </div>

      {/* Prediction Output */}
      <div className="mt-4 bg-slate-50 border border-slate-200 rounded-xl p-4">
        <p className="text-xs text-slate-500">Predicted Stock Price</p>
        {result && Number.isFinite(predictedPrice) ? (
          <>
            <div className="flex items-center justify-between gap-2 mt-1">
              <span className="text-2xl font-bold text-slate-900">
                ₹{predictedPrice.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
              </span>
              <span
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                  signal === "BUY"
                    ? "bg-emerald-100 text-emerald-700"
                    : signal === "SELL"
                    ? "bg-red-100 text-red-700"
                    : "bg-amber-100 text-amber-700"
                }`}
              >
                {signal === "BUY" ? "↗ Bullish" : signal === "SELL" ? "↘ Bearish" : "• Neutral"}
              </span>
            </div>
            {diff !== null && pct !== null && (
              <p className={`text-xs font-semibold mt-1 ${diff >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                {diff >= 0 ? "+" : ""}
                {diff.toFixed(2)} ({pct >= 0 ? "+" : ""}
                {pct.toFixed(2)}%)
              </p>
            )}

            <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-200 text-xs">
              <div>
                <p className="text-slate-400">Current Price</p>
                <p className="font-semibold text-slate-800 mt-0.5">
                  ₹{currentPrice.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Predicted Price</p>
                <p className="font-semibold text-emerald-600 mt-0.5">
                  ₹{predictedPrice.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Expected</p>
                <p className={`font-semibold mt-0.5 ${pct >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                  {pct !== null ? `${pct >= 0 ? "+" : ""}${pct.toFixed(2)}%` : "—"}
                </p>
              </div>
            </div>
          </>
        ) : (
          <p className="text-xs text-slate-400 mt-2">
            Select a company & algorithm, then click Predict Stock Price.
          </p>
        )}
      </div>

      {/* Model Performance Mini Cards */}
      <div className="mt-auto pt-4 border-t border-slate-100">
        <p className="text-xs font-semibold text-slate-600 mb-2">Model Performance</p>
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-center">
            <p className="text-[11px] text-slate-400">R² Score</p>
            <p className="text-sm font-bold text-slate-900 mt-0.5">
              {selectedMetrics?.r2_score !== undefined ? selectedMetrics.r2_score.toFixed(3) : "—"}
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-center">
            <p className="text-[11px] text-slate-400">MAE</p>
            <p className="text-sm font-bold text-slate-900 mt-0.5">
              {selectedMetrics?.mae !== undefined ? selectedMetrics.mae.toFixed(2) : "—"}
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-center">
            <p className="text-[11px] text-slate-400">RMSE</p>
            <p className="text-sm font-bold text-slate-900 mt-0.5">
              {selectedMetrics?.rmse !== undefined ? selectedMetrics.rmse.toFixed(2) : "—"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuickPredictCard;
