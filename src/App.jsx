import { useState, useEffect } from 'react';
import { useAuth } from './contexts/AuthContext';
import { loadCurrentData } from './lib/dataService';
import LoginPage from './components/LoginPage';
import FileUpload from './components/FileUpload';
import KPICards from './components/KPICards';
import BrandChart from './components/BrandChart';
import CityChart from './components/CityChart';
import StatusChart from './components/StatusChart';
import AssetTable from './components/AssetTable';
import OrderTable from './components/OrderTable';
import AlertPanel from './components/AlertPanel';
import ProfitPanel from './components/ProfitPanel';

function App() {
  const { user, profile, loading: authLoading, signOut } = useAuth();
  const [data, setData] = useState(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [uploadInfo, setUploadInfo] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  // Load persisted data on auth
  useEffect(() => {
    if (!user) return;
    setDataLoading(true);
    loadCurrentData()
      .then(result => {
        if (result) {
          setData(result.data);
          setUploadInfo(result.upload);
        }
      })
      .catch(() => {})
      .finally(() => setDataLoading(false));
  }, [user]);

  const handleData = (parsedData, upload) => {
    setData(parsedData);
    if (upload) setUploadInfo(upload);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-gray-500 text-sm">加载中...</div>
      </div>
    );
  }

  if (!user) return <LoginPage />;

  const isAdmin = profile?.role === 'admin';

  const tabs = [
    { key: 'overview', label: '运营概览' },
    { key: 'profit', label: '单车损益' },
    { key: 'assets', label: '资产明细' },
    { key: 'orders', label: '订阅订单' },
    { key: 'alerts', label: '预警中心' },
  ];

  return (
    <div className="min-h-screen bg-gray-950">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-950/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-[1920px] mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div>
              <h1 className="text-lg font-bold text-white leading-tight">
                <span className="text-[#00C4B4]">明日车库</span>{' '}
                <span className="text-gray-400 font-normal text-sm">Tomorrow's Garage</span>
              </h1>
              <p className="text-[11px] text-gray-500 tracking-wider">SUPEREV 运营中台</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {isAdmin && <FileUpload onData={handleData} hasData={!!data} userId={user.id} />}
            {uploadInfo && (
              <span className="text-[11px] text-gray-500 hidden lg:block">
                数据更新于 {new Date(uploadInfo.uploaded_at).toLocaleString('zh-CN')}
              </span>
            )}
            <div className="flex items-center gap-3 pl-4 border-l border-gray-800">
              <span className="text-xs text-gray-400">{profile?.display_name || user.email}</span>
              <button
                onClick={signOut}
                className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
              >
                退出
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-[1920px] mx-auto px-6 py-6">
        {dataLoading ? (
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center">
              <div className="text-4xl mb-4 animate-pulse">📊</div>
              <p className="text-gray-500 text-sm">正在加载数据...</p>
            </div>
          </div>
        ) : !data ? (
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center">
              <div className="text-6xl mb-6 opacity-30">📊</div>
              <h2 className="text-xl font-medium text-gray-300 mb-2">欢迎使用明日车库运营看板</h2>
              {isAdmin ? (
                <p className="text-gray-500 mb-6">请上传最新的资产台账 Excel 文件以加载数据</p>
              ) : (
                <p className="text-gray-500 mb-6">暂无数据，请等待管理员上传资产台账</p>
              )}
              <div className="text-xs text-gray-600 space-y-1">
                <p>支持格式：.xlsx</p>
                <p>包含 Sheet：资产-0326、0304、Sheet1、已上牌、未上牌</p>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Tab nav */}
            <nav className="flex gap-1 mb-6 bg-gray-900/40 rounded-lg p-1 w-fit">
              {tabs.map(t => (
                <button
                  key={t.key}
                  onClick={() => setActiveTab(t.key)}
                  className={`px-4 py-2 rounded-md text-sm transition-colors ${
                    activeTab === t.key
                      ? 'bg-gray-800 text-white font-medium'
                      : 'text-gray-400 hover:text-gray-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </nav>

            {activeTab === 'overview' && (
              <div className="space-y-6">
                <KPICards kpi={data.kpi} />
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <BrandChart data={data.brandDistribution} />
                  <CityChart data={data.cityDistribution} />
                </div>
                <StatusChart data={data.statusDistribution} />
              </div>
            )}

            {activeTab === 'profit' && (
              <ProfitPanel assets={data.assets} />
            )}

            {activeTab === 'assets' && (
              <AssetTable assets={data.assets} />
            )}

            {activeTab === 'orders' && (
              <OrderTable orders={data.orders} />
            )}

            {activeTab === 'alerts' && (
              <AlertPanel
                insuranceAlerts={data.insuranceAlerts}
                idleVehicles={data.idleVehicles}
                unregistered={data.unregistered}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-gray-800 mt-auto">
        <div className="max-w-[1920px] mx-auto px-6 py-3 text-center text-[11px] text-gray-600">
          SUPEREV 超级电动 &copy; {new Date().getFullYear()} &middot; 明日车库运营中台
        </div>
      </footer>
    </div>
  );
}

export default App;
