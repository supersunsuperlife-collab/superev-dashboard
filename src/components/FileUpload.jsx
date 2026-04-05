import { useCallback, useRef, useState } from 'react';
import { saveUpload } from '../lib/dataService';

export default function FileUpload({ onData, hasData, userId }) {
  const inputRef = useRef(null);
  const [saving, setSaving] = useState(false);

  const handleFile = useCallback(async (file) => {
    if (!file) return;
    setSaving(true);
    try {
      const buffer = await file.arrayBuffer();
      const { parseExcel } = await import('../utils/parseExcel');
      const parsedData = parseExcel(buffer);

      // Save to Supabase
      const upload = await saveUpload(userId, file.name, parsedData);
      onData(parsedData, upload);
    } catch (err) {
      console.error('Upload failed:', err);
      alert('数据保存失败: ' + (err.message || '未知错误'));
    } finally {
      setSaving(false);
    }
  }, [onData, userId]);

  const onDrop = useCallback((e) => {
    e.preventDefault();
    const file = e.dataTransfer?.files?.[0];
    if (file && file.name.endsWith('.xlsx')) handleFile(file);
  }, [handleFile]);

  return (
    <div className="flex items-center gap-3">
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
      <button
        onClick={() => inputRef.current?.click()}
        onDrop={onDrop}
        onDragOver={(e) => e.preventDefault()}
        disabled={saving}
        className="px-5 py-2.5 bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 rounded-lg hover:bg-emerald-500/30 transition-colors cursor-pointer font-medium text-sm disabled:opacity-50 disabled:cursor-wait"
      >
        {saving ? '保存中...' : hasData ? '更新资产台账' : '上传资产台账'}
      </button>
    </div>
  );
}
