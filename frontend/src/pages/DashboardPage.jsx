import { useState, useEffect } from "react";
import StatsCard from "../components/dashboard/StatsCard";
import RecentPredictions from "../components/dashboard/RecentPredictions";
import UserPredictionTrendChart from "../components/dashboard/UserPredictionTrendChart";
import AlgorithmComparisonCard from "../components/dashboard/AlgorithmComparisonCard";
import { predictionService } from "../services/predictionService";
import { getAlgorithmLabel } from "../utils/modelLabels";
import Loading from "../components/common/Loading";
import toast from "react-hot-toast";

const DashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const data = await predictionService.getDashboard();
      setStats(data);
    } catch {
      toast.error("Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Loading message="Loading dashboard..." />;

  const bestModel = stats?.bestModel;
  const bestR2 = Number(bestModel?.avgR2);
  const hasEvaluation = Boolean(
    stats?.evaluation?.hasEvaluation &&
      bestModel &&
      Number.isFinite(bestR2)
  );
  const bestAlgorithm = hasEvaluation
    ? getAlgorithmLabel(bestModel?.name || bestModel?._id)
    : "Not Evaluated";
  const accuracy = hasEvaluation
    ? `${(bestR2 * 100).toFixed(1)}%`
    : "Not Evaluated";
  const evaluatedCompanies = Number(
    bestModel?.evaluatedCompanies ?? stats?.evaluation?.evaluatedCompanies ?? 0
  );
  const accuracySubtitle = hasEvaluation
    ? `Test R² • ${evaluatedCompanies} ${
        evaluatedCompanies === 1 ? "company" : "companies"
      }`
    : "Train models to evaluate";

  return (
    <div className="space-y-6">
      {/* KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <StatsCard
          title="Total Companies"
          value={stats?.totalCompanies || 0}
          color="green"
          subtitle="Metal & Mining"
          icon={
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          }
        />
        <StatsCard
          title="Predictions Made"
          value={stats?.totalPredictions || 0}
          color="blue"
          subtitle="Total predictions"
          icon={
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          }
        />
        <StatsCard
          title="Best Algorithm"
          value={bestAlgorithm}
          color="purple"
          subtitle={hasEvaluation ? "Best performing model" : "No evaluation data"}
          icon={
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
            </svg>
          }
        />
        <StatsCard
          title="Accuracy (R²)"
          value={accuracy}
          color="cyan"
          subtitle={accuracySubtitle}
          icon={
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
      </div>

      {/* Main Row: Stock Trend (Left) + Algorithm Comparison (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8">
          <UserPredictionTrendChart />
        </div>
        <div className="lg:col-span-4">
          <AlgorithmComparisonCard evaluation={stats?.evaluation} />
        </div>
      </div>

      {/* Bottom Row: Recent Predictions Table */}
      <RecentPredictions predictions={stats?.recentPredictions} />
    </div>
  );
};

export default DashboardPage;
