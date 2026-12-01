const StatsCard = ({ title, value, icon, color = "blue", subtitle, badge }) => {
  const iconStyles = {
    blue: "bg-blue-50 text-blue-600 border-blue-100",
    green: "bg-emerald-50 text-emerald-600 border-emerald-100",
    purple: "bg-purple-50 text-purple-600 border-purple-100",
    cyan: "bg-cyan-50 text-cyan-600 border-cyan-100",
    orange: "bg-amber-50 text-amber-600 border-amber-100",
    red: "bg-red-50 text-red-600 border-red-100",
  };

  const subtitleStyles = {
    blue: "text-slate-500",
    green: "text-emerald-600 font-medium",
    purple: "text-purple-600 font-medium",
    cyan: "text-emerald-600 font-medium",
    orange: "text-amber-600 font-medium",
    red: "text-red-600 font-medium",
  };

  const isLongValue = String(value).length > 10;

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm hover:shadow-md transition-shadow p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">{title}</p>
          <div className="flex items-baseline gap-2 mt-1.5">
            <p className={`${isLongValue ? "text-xl" : "text-2xl"} font-bold text-slate-900 leading-tight`}>
              {value}
            </p>
            {badge && (
              <span className="text-xs font-semibold text-emerald-600">{badge}</span>
            )}
          </div>
          {subtitle && (
            <p className={`text-xs mt-1.5 truncate ${subtitleStyles[color] || "text-slate-500"}`}>
              {subtitle}
            </p>
          )}
        </div>
        <div className={`p-2.5 rounded-xl border shrink-0 ${iconStyles[color] || iconStyles.blue}`}>
          {icon}
        </div>
      </div>
    </div>
  );
};

export default StatsCard;
