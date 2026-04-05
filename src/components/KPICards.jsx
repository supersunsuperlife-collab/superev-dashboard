import { formatNumber } from '../utils/formatters';

const cards = [
  { key: 'totalAssets', label: '总车辆数', icon: '🚗', color: 'from-blue-500/20 to-blue-600/10 border-blue-500/30' },
  { key: 'registered', label: '已上牌 / 未上牌', icon: '📋', color: 'from-emerald-500/20 to-emerald-600/10 border-emerald-500/30', dual: true },
  { key: 'operatingCount', label: '当前运营中', icon: '✅', color: 'from-cyan-500/20 to-cyan-600/10 border-cyan-500/30' },
  { key: 'idleCount', label: '闲置/不可运营', icon: '⚠️', color: 'from-amber-500/20 to-amber-600/10 border-amber-500/30' },
];

export default function KPICards({ kpi }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map(c => (
        <div key={c.key} className={`bg-gradient-to-br ${c.color} border rounded-xl p-5`}>
          <div className="text-2xl mb-2">{c.icon}</div>
          <div className="text-xs text-gray-400 mb-1">{c.label}</div>
          {c.dual ? (
            <div className="text-2xl font-bold text-white">
              {formatNumber(kpi.totalRegistered)}
              <span className="text-sm text-gray-400 mx-1">/</span>
              {formatNumber(kpi.totalUnregistered)}
            </div>
          ) : (
            <div className="text-3xl font-bold text-white">{formatNumber(kpi[c.key])}</div>
          )}
        </div>
      ))}
    </div>
  );
}
