import { useState, useMemo } from 'react';
import { formatCurrency, formatDate } from '../utils/formatters';

const PAGE_SIZE = 15;

export default function OrderTable({ orders }) {
  const [sourceFilter, setSourceFilter] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [page, setPage] = useState(0);

  const sources = useMemo(() => [...new Set(orders.map(o => o.source).filter(Boolean))].sort(), [orders]);
  const stages = useMemo(() => [...new Set(orders.map(o => o.stage).filter(Boolean))].sort(), [orders]);

  const filtered = useMemo(() => {
    return orders.filter(o => {
      if (sourceFilter && o.source !== sourceFilter) return false;
      if (stageFilter && o.stage !== stageFilter) return false;
      return true;
    });
  }, [orders, sourceFilter, stageFilter]);

  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);

  return (
    <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-5">
      <h3 className="text-sm font-medium text-gray-300 mb-4">订阅订单列表 ({filtered.length} 条)</h3>

      <div className="flex gap-3 mb-4">
        <select value={sourceFilter} onChange={e => { setSourceFilter(e.target.value); setPage(0); }}
          className="px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-200">
          <option value="">全部来源</option>
          {sources.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={stageFilter} onChange={e => { setStageFilter(e.target.value); setPage(0); }}
          className="px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-200">
          <option value="">全部阶段</option>
          {stages.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-gray-800 text-gray-400">
              <th className="text-left py-2 px-2">订单编号</th>
              <th className="text-left py-2 px-2">用户姓名</th>
              <th className="text-left py-2 px-2">当前阶段</th>
              <th className="text-left py-2 px-2">客户来源</th>
              <th className="text-right py-2 px-2">月供金额</th>
              <th className="text-left py-2 px-2">交付城市</th>
              <th className="text-left py-2 px-2">订阅期数</th>
              <th className="text-left py-2 px-2">车牌号</th>
              <th className="text-left py-2 px-2">交付时间</th>
            </tr>
          </thead>
          <tbody>
            {paged.map((o, i) => (
              <tr key={i} className="border-b border-gray-800/50 hover:bg-gray-800/40 transition-colors">
                <td className="py-2 px-2 text-gray-300 font-mono">{o.orderId}</td>
                <td className="py-2 px-2">{o.userName}</td>
                <td className="py-2 px-2">
                  <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                    String(o.stage).includes('完成') || String(o.stage).includes('交付') ? 'bg-emerald-500/20 text-emerald-400' :
                    String(o.stage).includes('取消') ? 'bg-red-500/20 text-red-400' :
                    'bg-blue-500/20 text-blue-400'
                  }`}>{o.stage}</span>
                </td>
                <td className="py-2 px-2 text-gray-400">{o.source}</td>
                <td className="py-2 px-2 text-right text-cyan-400">{formatCurrency(o.monthlyPayment)}</td>
                <td className="py-2 px-2 text-gray-400">{o.deliveryCity}</td>
                <td className="py-2 px-2 text-gray-400">{o.subscriptionPeriod}</td>
                <td className="py-2 px-2 text-emerald-400">{o.plate}</td>
                <td className="py-2 px-2 text-gray-400">{formatDate(o.deliveryDate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <span className="text-xs text-gray-500">第 {page + 1} / {totalPages} 页</span>
          <div className="flex gap-2">
            <button disabled={page === 0} onClick={() => setPage(page - 1)}
              className="px-3 py-1 text-xs bg-gray-800 border border-gray-700 rounded disabled:opacity-30 hover:bg-gray-700 transition-colors">上一页</button>
            <button disabled={page >= totalPages - 1} onClick={() => setPage(page + 1)}
              className="px-3 py-1 text-xs bg-gray-800 border border-gray-700 rounded disabled:opacity-30 hover:bg-gray-700 transition-colors">下一页</button>
          </div>
        </div>
      )}
    </div>
  );
}
