import { useState, useMemo } from 'react';
import { formatCurrency, formatNumber } from '../utils/formatters';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell, PieChart, Pie, Legend, ScatterChart, Scatter, ZAxis } from 'recharts';

const PAGE_SIZE = 20;

const COST_LABELS = {
  purchaseCost: '采购费',
  warehouseInterest: '库融利息',
  leaseInterest: '融租利息',
  insurance: '保险费',
  insuranceInterest: '保险分期利息',
  purchaseTax: '购置税',
  gpsCost: 'GPS费用',
  plateFee: '上牌费',
  logistics: '物流成本',
  storage: '仓储成本',
  mailFee: '邮寄费',
  indexFee: '指标费',
  filmCost: '贴膜',
  usbCost: 'U盘',
  baasTrade: 'BaaS(贸易)',
  baasAsset: 'BaaS(资产)',
};

const tooltipStyle = { background: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#e2e8f0' };

export default function ProfitPanel({ assets }) {
  const [search, setSearch] = useState('');
  const [brandFilter, setBrandFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [profitFilter, setProfitFilter] = useState('all'); // all | profit | loss | nodata
  const [sortBy, setSortBy] = useState('profit'); // profit | revenue | cost | costRecovery
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(0);
  const [expandedRow, setExpandedRow] = useState(null);

  const brands = useMemo(() => [...new Set(assets.map(a => a.brand).filter(Boolean))].sort(), [assets]);
  const cities = useMemo(() => [...new Set(assets.map(a => a.city).filter(Boolean))].sort(), [assets]);

  // Filtered and sorted list
  const filtered = useMemo(() => {
    let list = assets.filter(a => {
      if (brandFilter && a.brand !== brandFilter) return false;
      if (cityFilter && a.city !== cityFilter) return false;
      if (profitFilter === 'profit' && !(a.hasRevenueData && a.profit > 0)) return false;
      if (profitFilter === 'loss' && !(a.hasRevenueData && a.profit <= 0)) return false;
      if (profitFilter === 'nodata' && a.hasRevenueData) return false;
      if (search) {
        const q = search.toLowerCase();
        return (a.plate?.toLowerCase().includes(q) || a.vin?.toLowerCase().includes(q));
      }
      return true;
    });
    list.sort((a, b) => {
      let va = a[sortBy] ?? 0, vb = b[sortBy] ?? 0;
      if (sortBy === 'costRecovery') {
        va = a.totalCost > 0 ? a.totalRevenue / a.totalCost : 0;
        vb = b.totalCost > 0 ? b.totalRevenue / b.totalCost : 0;
      }
      return sortDir === 'desc' ? vb - va : va - vb;
    });
    return list;
  }, [assets, search, brandFilter, cityFilter, profitFilter, sortBy, sortDir]);

  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);

  // Summary stats
  const summary = useMemo(() => {
    const withRevenue = assets.filter(a => a.hasRevenueData);
    const profitable = withRevenue.filter(a => a.profit > 0);
    const totalRev = withRevenue.reduce((s, a) => s + a.totalRevenue, 0);
    const totalCost = withRevenue.reduce((s, a) => s + a.totalCost, 0);
    const allCost = assets.reduce((s, a) => s + a.totalCost, 0);
    const avgCostRecovery = withRevenue.length > 0
      ? withRevenue.reduce((s, a) => s + (a.totalCost > 0 ? a.totalRevenue / a.totalCost : 0), 0) / withRevenue.length
      : 0;
    return {
      withRevenueCount: withRevenue.length,
      profitableCount: profitable.length,
      unprofitableCount: withRevenue.length - profitable.length,
      noDataCount: assets.length - withRevenue.length,
      totalRev, totalCost, allCost,
      totalProfit: totalRev - totalCost,
      avgCostRecovery,
    };
  }, [assets]);

  // Profit distribution by brand (for vehicles with revenue)
  const brandProfit = useMemo(() => {
    const map = {};
    assets.filter(a => a.hasRevenueData).forEach(a => {
      const b = a.brand || '未知';
      if (!map[b]) map[b] = { name: b, revenue: 0, cost: 0, count: 0 };
      map[b].revenue += a.totalRevenue;
      map[b].cost += a.totalCost;
      map[b].count += 1;
    });
    return Object.values(map)
      .map(v => ({ ...v, profit: v.revenue - v.cost }))
      .sort((a, b) => b.profit - a.profit);
  }, [assets]);

  // Cost structure aggregate
  const costBreakdown = useMemo(() => {
    const totals = {};
    Object.keys(COST_LABELS).forEach(k => totals[k] = 0);
    assets.forEach(a => {
      Object.keys(COST_LABELS).forEach(k => { totals[k] += a[k] || 0; });
    });
    return Object.entries(totals)
      .map(([key, value]) => ({ name: COST_LABELS[key], value: Math.round(value) }))
      .filter(v => v.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [assets]);

  const handleSort = (col) => {
    if (sortBy === col) setSortDir(d => d === 'desc' ? 'asc' : 'desc');
    else { setSortBy(col); setSortDir('desc'); }
    setPage(0);
  };

  const SortIcon = ({ col }) => {
    if (sortBy !== col) return <span className="text-gray-600 ml-1">↕</span>;
    return <span className="text-emerald-400 ml-1">{sortDir === 'desc' ? '↓' : '↑'}</span>;
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-4">
          <div className="text-xs text-gray-500 mb-1">有收入数据车辆</div>
          <div className="text-2xl font-bold text-white">{summary.withRevenueCount}</div>
          <div className="text-xs text-gray-500 mt-1">/ {assets.length} 台总计</div>
        </div>
        <div className="bg-gray-900/60 border border-emerald-500/30 rounded-xl p-4">
          <div className="text-xs text-gray-500 mb-1">已回本</div>
          <div className="text-2xl font-bold text-emerald-400">{summary.profitableCount}</div>
          <div className="text-xs text-gray-500 mt-1">占 {summary.withRevenueCount > 0 ? ((summary.profitableCount / summary.withRevenueCount) * 100).toFixed(1) : 0}%</div>
        </div>
        <div className="bg-gray-900/60 border border-red-500/30 rounded-xl p-4">
          <div className="text-xs text-gray-500 mb-1">未回本</div>
          <div className="text-2xl font-bold text-red-400">{summary.unprofitableCount}</div>
          <div className="text-xs text-gray-500 mt-1">占 {summary.withRevenueCount > 0 ? ((summary.unprofitableCount / summary.withRevenueCount) * 100).toFixed(1) : 0}%</div>
        </div>
        <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-4">
          <div className="text-xs text-gray-500 mb-1">累计总收入</div>
          <div className="text-xl font-bold text-cyan-400">{formatCurrency(summary.totalRev)}</div>
          <div className="text-xs text-gray-500 mt-1">vs 总成本 {formatCurrency(summary.totalCost)}</div>
        </div>
        <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-4">
          <div className="text-xs text-gray-500 mb-1">平均成本回收率</div>
          <div className={`text-2xl font-bold ${summary.avgCostRecovery >= 1 ? 'text-emerald-400' : 'text-amber-400'}`}>
            {(summary.avgCostRecovery * 100).toFixed(1)}%
          </div>
          <div className="text-xs text-gray-500 mt-1">收入/成本</div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Brand P&L */}
        <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-5">
          <h3 className="text-sm font-medium text-gray-300 mb-4">按品牌损益（有收入数据）</h3>
          {brandProfit.length > 0 && (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={brandProfit} margin={{ top: 5, right: 20, bottom: 5, left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} tickFormatter={v => v >= 10000 ? `${(v/10000).toFixed(0)}万` : v} />
                <Tooltip contentStyle={tooltipStyle}
                  formatter={(v, name) => [formatCurrency(v), name === 'revenue' ? '累计收入' : name === 'cost' ? '总成本' : '损益']} />
                <Bar dataKey="revenue" fill="#00C4B4" name="revenue" radius={[4, 4, 0, 0]} />
                <Bar dataKey="cost" fill="#ef4444" name="cost" opacity={0.7} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Cost Structure */}
        <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-5">
          <h3 className="text-sm font-medium text-gray-300 mb-4">成本结构（全部车辆）</h3>
          {costBreakdown.length > 0 && (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={costBreakdown}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={100}
                  dataKey="value"
                  nameKey="name"
                  label={({ name, percent }) => percent > 0.03 ? `${name} ${(percent * 100).toFixed(1)}%` : ''}
                  labelLine={{ stroke: '#475569' }}
                >
                  {costBreakdown.map((_, i) => (
                    <Cell key={i} fill={['#00C4B4','#06b6d4','#3b82f6','#8b5cf6','#ec4899','#f59e0b','#ef4444','#10b981','#6366f1','#f97316','#14b8a6','#a855f7','#e11d48','#84cc16','#0ea5e9','#d946ef'][i % 16]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => [formatCurrency(v), '金额']} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Detail Table */}
      <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-5">
        <h3 className="text-sm font-medium text-gray-300 mb-4">单车损益明细 ({filtered.length} 台)</h3>

        <div className="flex flex-wrap gap-3 mb-4">
          <input
            type="text"
            placeholder="搜索车牌号/车架号..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(0); }}
            className="px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 w-52"
          />
          <select value={brandFilter} onChange={e => { setBrandFilter(e.target.value); setPage(0); }}
            className="px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-200">
            <option value="">全部品牌</option>
            {brands.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
          <select value={cityFilter} onChange={e => { setCityFilter(e.target.value); setPage(0); }}
            className="px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-200">
            <option value="">全部城市</option>
            {cities.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={profitFilter} onChange={e => { setProfitFilter(e.target.value); setPage(0); }}
            className="px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-200">
            <option value="all">全部状态</option>
            <option value="profit">已回本</option>
            <option value="loss">未回本</option>
            <option value="nodata">无收入数据</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-gray-800 text-gray-400">
                <th className="text-left py-2 px-2">车牌号</th>
                <th className="text-left py-2 px-2">品牌/车型</th>
                <th className="text-left py-2 px-2">城市</th>
                <th className="text-left py-2 px-2">状态</th>
                <th className="text-left py-2 px-2">运营月数</th>
                <th className="text-right py-2 px-2 cursor-pointer select-none" onClick={() => handleSort('totalCost')}>
                  总成本<SortIcon col="totalCost" />
                </th>
                <th className="text-right py-2 px-2 cursor-pointer select-none" onClick={() => handleSort('totalRevenue')}>
                  累计收入<SortIcon col="totalRevenue" />
                </th>
                <th className="text-right py-2 px-2 cursor-pointer select-none" onClick={() => handleSort('profit')}>
                  损益<SortIcon col="profit" />
                </th>
                <th className="text-right py-2 px-2 cursor-pointer select-none" onClick={() => handleSort('costRecovery')}>
                  回收率<SortIcon col="costRecovery" />
                </th>
              </tr>
            </thead>
            <tbody>
              {paged.map((a, i) => {
                const recovery = a.totalCost > 0 ? (a.totalRevenue / a.totalCost * 100) : 0;
                const globalIdx = page * PAGE_SIZE + i;
                return (
                  <>
                    <tr
                      key={globalIdx}
                      className="border-b border-gray-800/50 hover:bg-gray-800/40 cursor-pointer transition-colors"
                      onClick={() => setExpandedRow(expandedRow === globalIdx ? null : globalIdx)}
                    >
                      <td className="py-2 px-2 text-emerald-400 font-medium">{a.plate || a.vin?.slice(-8)}</td>
                      <td className="py-2 px-2 text-gray-300">{a.brand} {a.model}</td>
                      <td className="py-2 px-2 text-gray-400">{a.city}</td>
                      <td className="py-2 px-2">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                          String(a.status).includes('用车中') ? 'bg-emerald-500/20 text-emerald-400' :
                          String(a.status).includes('闲置') ? 'bg-amber-500/20 text-amber-400' :
                          String(a.status).includes('上架') ? 'bg-blue-500/20 text-blue-400' :
                          'bg-gray-700 text-gray-300'
                        }`}>{a.status || '-'}</span>
                      </td>
                      <td className="py-2 px-2 text-gray-400 text-center">{a.operatingMonths || '-'}</td>
                      <td className="py-2 px-2 text-right text-gray-300">{a.totalCost > 0 ? formatCurrency(a.totalCost) : '-'}</td>
                      <td className="py-2 px-2 text-right text-cyan-400">{a.hasRevenueData ? formatCurrency(a.totalRevenue) : <span className="text-gray-600">暂无</span>}</td>
                      <td className={`py-2 px-2 text-right font-medium ${a.hasRevenueData ? (a.profit > 0 ? 'text-emerald-400' : 'text-red-400') : 'text-gray-600'}`}>
                        {a.hasRevenueData ? formatCurrency(a.profit) : '-'}
                      </td>
                      <td className="py-2 px-2 text-right">
                        {a.totalCost > 0 && a.hasRevenueData ? (
                          <div className="flex items-center justify-end gap-2">
                            <div className="w-16 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                              <div className={`h-full rounded-full ${recovery >= 100 ? 'bg-emerald-400' : recovery >= 50 ? 'bg-amber-400' : 'bg-red-400'}`}
                                style={{ width: `${Math.min(recovery, 100)}%` }} />
                            </div>
                            <span className={`text-[11px] ${recovery >= 100 ? 'text-emerald-400' : recovery >= 50 ? 'text-amber-400' : 'text-red-400'}`}>
                              {recovery.toFixed(1)}%
                            </span>
                          </div>
                        ) : <span className="text-gray-600">-</span>}
                      </td>
                    </tr>
                    {expandedRow === globalIdx && (
                      <tr key={`exp-${globalIdx}`} className="bg-gray-800/30">
                        <td colSpan={9} className="p-4">
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-2 text-xs mb-3">
                            <div className="col-span-full text-gray-400 font-medium border-b border-gray-700 pb-1 mb-1">成本明细</div>
                            {Object.entries(COST_LABELS).map(([key, label]) => (
                              <div key={key} className="flex justify-between">
                                <span className="text-gray-500">{label}：</span>
                                <span className={a[key] > 0 ? 'text-gray-200' : 'text-gray-600'}>{a[key] > 0 ? formatCurrency(a[key]) : '-'}</span>
                              </div>
                            ))}
                          </div>
                          <div className="flex gap-6 text-xs border-t border-gray-700 pt-2">
                            <div><span className="text-gray-500">MSRP：</span><span className="text-gray-200">{formatCurrency(a.msrp)}</span></div>
                            <div><span className="text-gray-500">开票价：</span><span className="text-gray-200">{formatCurrency(a.invoicePrice)}</span></div>
                            <div><span className="text-gray-500">运营模式：</span><span className="text-gray-200">{a.operationMode || '-'}</span></div>
                            <div><span className="text-gray-500">运营方：</span><span className="text-gray-200">{a.operationParty || '-'}</span></div>
                            <div><span className="text-gray-500">持有方式：</span><span className="text-gray-200">{a.holdType || '-'}</span></div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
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
    </div>
  );
}
