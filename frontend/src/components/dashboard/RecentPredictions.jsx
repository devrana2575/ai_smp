import { Link } from "react-router-dom";
import { format } from "date-fns";
import { getAlgorithmLabel } from "../../utils/modelLabels";

const RecentPredictions = ({ predictions = [] }) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 h-full flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-base font-bold text-slate-900">Recent Predictions</h3>
        <Link to="/results" className="text-xs font-medium text-blue-600 hover:underline">
          View all
        </Link>
      </div>

      {predictions.length > 0 ? (
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                <th className="pb-2.5 pr-3">Company</th>
                <th className="pb-2.5 px-3">Predicted Price</th>
                <th className="pb-2.5 px-3">Trend</th>
                <th className="pb-2.5 px-3">Algorithm</th>
                <th className="pb-2.5 pl-3 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {predictions.slice(0, 6).map((pred) => {
                const dateLabel = pred.createdAt
                  ? format(new Date(pred.createdAt), "dd MMM")
                  : "—";
                return (
                  <tr key={pred._id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 pr-3">
                      <Link
                        to={`/stock/${pred.symbol}`}
                        className="font-semibold text-slate-800 hover:text-blue-600"
                      >
                        {pred.companyName || pred.symbol}
                      </Link>
                      <span className="ml-1 text-[11px] text-slate-400">({pred.symbol})</span>
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-900">
                      ₹{Number(pred.predictedPrice).toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                          pred.signal === "BUY"
                            ? "bg-emerald-50 text-emerald-700"
                            : pred.signal === "SELL"
                            ? "bg-red-50 text-red-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {pred.signal === "BUY"
                          ? "↗ Bullish"
                          : pred.signal === "SELL"
                          ? "↘ Bearish"
                          : "• Neutral"}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-600">
                      {getAlgorithmLabel(pred.algorithm || "ensemble")}
                    </td>
                    <td className="py-3 pl-3 text-right text-slate-500 whitespace-nowrap">
                      {dateLabel}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center py-10">
          <p className="text-sm text-slate-400">No predictions yet</p>
        </div>
      )}
    </div>
  );
};

export default RecentPredictions;
