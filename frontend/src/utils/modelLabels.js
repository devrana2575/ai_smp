export const ALGORITHM_LABELS = {
  ensemble: "Ensemble (All 5 Models)",
  hist_gradient_boosting: "HistGBM",
  random_forest: "Random Forest",
  extra_trees: "Extra Trees",
  xgboost: "XGBoost",
  catboost: "CatBoost",
};

export const ALGORITHM_OPTIONS = [
  { value: "ensemble", label: "Ensemble (All 5 Models)" },
  { value: "catboost", label: "CatBoost" },
  { value: "random_forest", label: "Random Forest" },
  { value: "extra_trees", label: "Extra Trees" },
  { value: "hist_gradient_boosting", label: "HistGBM" },
  { value: "xgboost", label: "XGBoost" },
];

export const getAlgorithmLabel = (name) => {
  if (!name) return "Not Evaluated";
  return ALGORITHM_LABELS[name] || name.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
};
