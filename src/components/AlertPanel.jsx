import { formatDate } from '../utils/formatters';

export default function AlertPanel({ insuranceAlerts, idleVehicles, unregistered }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* 保险到期预警 */}
      <div className="bg-gray-900/60 border border-amber-500/30 rounded-xl p-5">
        <h3 className="text-sm font-medium text-amber-400 mb-3 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          保险即将到期 ({insuranceAlerts.length})
        </h3>
        <div className="max-h-48 overflow-y-auto space-y-2">
          {insuranceAlerts.length === 0 ? (
            <p className="text-xs text-gray-500">暂无30天内到期车辆</p>
          ) : (
            insuranceAlerts.slice(0, 20).map((v, i) => (
              <div key={i} className="flex justify-between text-xs py-1 border-b border-gray-800/50">
                <span className="text-emerald-400">{v.plate || v.vin?.slice(-8)}</span>
                <span className="text-gray-400">{v.brand}</span>
                <span className="text-amber-400">{formatDate(v.commercialInsExpiry)}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 闲置车辆 */}
      <div className="bg-gray-900/60 border border-red-500/30 rounded-xl p-5">
        <h3 className="text-sm font-medium text-red-400 mb-3 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
          闲置/不可运营车辆 ({idleVehicles.length})
        </h3>
        <div className="max-h-48 overflow-y-auto space-y-2">
          {idleVehicles.length === 0 ? (
            <p className="text-xs text-gray-500">暂无闲置车辆</p>
          ) : (
            idleVehicles.slice(0, 20).map((v, i) => (
              <div key={i} className="flex justify-between text-xs py-1 border-b border-gray-800/50">
                <span className="text-emerald-400">{v.plate || v.vin?.slice(-8)}</span>
                <span className="text-gray-400">{v.brand} {v.model}</span>
                <span className="text-red-400">{v.currentStatus}</span>
              </div>
            ))
          )}
          {idleVehicles.length > 20 && (
            <p className="text-xs text-gray-500 mt-1">...共 {idleVehicles.length} 台</p>
          )}
        </div>
      </div>

      {/* 未上牌车辆 */}
      <div className="bg-gray-900/60 border border-blue-500/30 rounded-xl p-5">
        <h3 className="text-sm font-medium text-blue-400 mb-3 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-blue-400" />
          未上牌车辆汇总
        </h3>
        <div className="space-y-2">
          {unregistered.length === 0 ? (
            <p className="text-xs text-gray-500">暂无数据</p>
          ) : (
            <>
              {unregistered.map((v, i) => (
                <div key={i} className="flex justify-between text-xs py-1 border-b border-gray-800/50">
                  <span className="text-gray-300">{v.brand} {v.model}</span>
                  <span className="text-blue-400 font-medium">{v.count} 台</span>
                </div>
              ))}
              <div className="flex justify-between text-xs pt-2 font-medium">
                <span className="text-gray-300">合计</span>
                <span className="text-blue-300">{unregistered.reduce((s, v) => s + v.count, 0)} 台</span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
