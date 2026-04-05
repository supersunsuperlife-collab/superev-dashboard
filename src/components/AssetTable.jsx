import { useState, useMemo } from 'react';
import { formatCurrency } from '../utils/formatters';

const PAGE_SIZE = 20;

export default function AssetTable({ assets }) {
  const [search, setSearch] = useState('');
  const [brandFilter, setBrandFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);
  const [expandedRow, setExpandedRow] = useState(null);

  const brands = useMemo(() => [...new Set(assets.map(a => a.brand).filter(Boolean))].sort(), [assets]);
  const cities = useMemo(() => [...new Set(assets.map(a => a.city).filter(Boolean))].sort(), [assets]);
  const statuses = useMemo(() => [...new Set(assets.map(a => a.status).filter(Boolean))].sort(), [assets]);

  const filtered = useMemo(() => {
    return assets.filter(a => {
      if (brandFilter && a.brand !== brandFilter) return false;
      if (cityFilter && a.city !== cityFilter) return false;
      if (statusFilter && a.status !== statusFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        return (a.plate?.toLowerCase().includes(q) || a.vin?.toLowerCase().includes(q) || a.assetId?.toLowerCase().includes(q));
      }
      return true;
    });
  }, [assets, search, brandFilter, cityFilter, statusFilter]);

  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);

  return (
    <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-5">
      <h3 className="text-sm font-medium text-gray-300 mb-4">资产明细表 ({filtered.length} 条)</h3>

      <div className="flex flex-wrap gap-3 mb-4">
        <input
          type="text"
          placeholder="搜索车牌号/车架号..."
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(0); }}
          className="px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 w-56"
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
        <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(0); }}
          className="px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-200">
          <option value="">全部状态</option>
          {statuses.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-gray-800 text-gray-400">
              <th className="text-left py-2 px-2">资产编号</th>
              <th className="text-left py-2 px-2">车架号</th>
              <th className="text-left py-2 px-2">车牌号</th>
              <th className="text-left py-2 px-2">品牌</th>
              <th className="text-left py-2 px-2">车系</th>
              <th className="text-left py-2 px-2">车型</th>
              <th className="text-left py-2 px-2">运营城市</th>
              <th className="text-left py-2 px-2">状态</th>
              <th className="text-left py-2 px-2">持有方式</th>
              <th className="text-right py-2 px-2">MSRP</th>
              <th className="text-right py-2 px-2">采购费</th>
              <th className="text-left py-2 px-2">运营模式</th>
              <th className="text-left py-2 px-2">运营方</th>
            </tr>
          </thead>
          <tbody>
            {paged.map((a, i) => (
              <>
                <tr
                  key={i}
                  className="border-b border-gray-800/50 hover:bg-gray-800/40 cursor-pointer transition-colors"
                  onClick={() => setExpandedRow(expandedRow === i ? null : i)}
                >
                  <td className="py-2 px-2 text-gray-300">{a.assetId}</td>
                  <td className="py-2 px-2 text-gray-400 font-mono">{String(a.vin).slice(-8)}</td>
                  <td className="py-2 px-2 text-emerald-400 font-medium">{a.plate}</td>
                  <td className="py-2 px-2">{a.brand}</td>
                  <td className="py-2 px-2 text-gray-400">{a.series}</td>
                  <td className="py-2 px-2 text-gray-400">{a.model}</td>
                  <td className="py-2 px-2">{a.city}</td>
                  <td className="py-2 px-2">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                      String(a.status).includes('运营') ? 'bg-emerald-500/20 text-emerald-400' :
                      String(a.status).includes('不可') ? 'bg-red-500/20 text-red-400' :
                      'bg-gray-700 text-gray-300'
                    }`}>{a.status}</span>
                  </td>
                  <td className="py-2 px-2 text-gray-400">{a.holdType}</td>
                  <td className="py-2 px-2 text-right text-gray-300">{formatCurrency(a.msrp)}</td>
                  <td className="py-2 px-2 text-right text-gray-300">{formatCurrency(a.purchaseCost)}</td>
                  <td className="py-2 px-2 text-gray-400">{a.operationMode}</td>
                  <td className="py-2 px-2 text-gray-400">{a.operationParty}</td>
                </tr>
                {expandedRow === i && (
                  <tr key={`exp-${i}`} className="bg-gray-800/30">
                    <td colSpan={13} className="p-4">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                        <div><span className="text-gray-500">完整车架号：</span>{a.vin}</div>
                        <div><span className="text-gray-500">年款：</span>{a.year}</div>
                        <div><span className="text-gray-500">外观：</span>{a.color}</div>
                        <div><span className="text-gray-500">资产所属方：</span>{a.owner}</div>
                        <div><span className="text-gray-500">开票价：</span>{formatCurrency(a.invoicePrice)}</div>
                        <div><span className="text-gray-500">保险费：</span>{formatCurrency(a.insurance)}</div>
                        <div><span className="text-gray-500">购置税：</span>{formatCurrency(a.purchaseTax)}</div>
                        <div><span className="text-gray-500">融资利息：</span>{formatCurrency(a.leasingInterest)}</div>
                        <div><span className="text-gray-500">是否抵押：</span>{a.mortgage}</div>
                        <div><span className="text-gray-500">电池租赁/月：</span>{formatCurrency(a.batteryRent)}</div>
                        <div><span className="text-gray-500">BaaS起租日：</span>{a.baasStartDate}</div>
                        <div><span className="text-gray-500">累计收入：</span>{formatCurrency(a.totalRevenue)}</div>
                      </div>
                    </td>
                  </tr>
                )}
              </>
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
