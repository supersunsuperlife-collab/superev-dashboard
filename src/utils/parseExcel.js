import * as XLSX from 'xlsx';
import { cleanNumber, excelDateToJS } from './formatters';

function sheetToRows(workbook, sheetName) {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) return [];
  return XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
}

function findSheet(workbook, candidates) {
  for (const name of candidates) {
    if (workbook.SheetNames.includes(name)) return name;
    const found = workbook.SheetNames.find(s => s.includes(name));
    if (found) return found;
  }
  return null;
}

export function parseExcel(arrayBuffer) {
  const workbook = XLSX.read(arrayBuffer, { type: 'array' });

  // Parse 资产-0326
  const assetSheetName = findSheet(workbook, ['资产-0326', '资产']);
  const assetRows = assetSheetName ? sheetToRows(workbook, assetSheetName) : [];
  const assets = assetRows.slice(1).map(row => {
    const purchaseCost = cleanNumber(row[42]) || 0;
    const warehouseInterest = cleanNumber(row[43]) || 0;
    const leaseInterest = cleanNumber(row[39]) || 0;
    const logistics = cleanNumber(row[44]) || 0;
    const storage = cleanNumber(row[45]) || 0;
    const insurance = cleanNumber(row[48]) || 0;
    const insuranceInterest = cleanNumber(row[49]) || 0;
    const purchaseTax = cleanNumber(row[50]) || 0;
    const gpsCost = cleanNumber(row[52]) || 0;
    const plateFee = cleanNumber(row[53]) || 0;
    const mailFee = cleanNumber(row[54]) || 0;
    const indexFee = cleanNumber(row[55]) || 0;
    const filmCost = cleanNumber(row[57]) || 0;
    const usbCost = cleanNumber(row[58]) || 0;
    const baasTrade = cleanNumber(row[61]) || 0;
    const baasAsset = cleanNumber(row[62]) || 0;
    const totalRevenue = cleanNumber(row[66]) || 0;
    const operatingMonths = cleanNumber(row[63]) || 0;

    const totalCost = purchaseCost + warehouseInterest + leaseInterest + logistics + storage
      + insurance + insuranceInterest + purchaseTax + gpsCost + plateFee + mailFee
      + indexFee + filmCost + usbCost + baasTrade + baasAsset;
    const profit = totalRevenue - totalCost;

    return {
      assetId: row[0] || '',
      vin: row[1] || '',
      plate: row[2] || '',
      brand: row[3] || '',
      series: row[4] || '',
      model: row[5] || '',
      year: row[6] || '',
      color: row[7] || '',
      holdType: row[13] || '',
      owner: row[17] || '',
      operationMode: row[30] || '',
      operationParty: row[31] || '',
      city: row[32] || '',
      status: row[34] || '',
      mortgage: row[38] || '',
      msrp: cleanNumber(row[40]),
      invoicePrice: cleanNumber(row[41]),
      batteryRent: cleanNumber(row[59]),
      baasStartDate: row[60] || '',
      operatingMonths,
      // Cost breakdown
      purchaseCost, warehouseInterest, leaseInterest, logistics, storage,
      insurance, insuranceInterest, purchaseTax, gpsCost, plateFee,
      mailFee, indexFee, filmCost, usbCost, baasTrade, baasAsset,
      totalCost,
      totalRevenue,
      profit,
      hasRevenueData: totalRevenue > 0,
    };
  }).filter(a => a.vin || a.plate || a.brand);

  // Parse 0304 运营状态表
  const opsSheetName = findSheet(workbook, ['0304']);
  const opsRows = opsSheetName ? sheetToRows(workbook, opsSheetName) : [];
  const operations = opsRows.slice(1).map(row => ({
    vin: row[0] || '',
    plate: row[1] || '',
    brand: row[2] || '',
    model: row[3] || '',
    ownerCity: row[7] || '',
    ownerParty: row[8] || '',
    compulsoryInsExpiry: row[17] || '',
    commercialInsExpiry: row[21] || '',
    operationMode: row[29] || '',
    operationParty: row[30] || '',
    useCity: row[32] || '',
    currentStatus: row[34] || '',
    hasGPS: row[42] || '',
    remark: row[43] || '',
  })).filter(o => o.vin || o.plate);

  // Parse Sheet1 订阅订单
  const orderSheetName = findSheet(workbook, ['Sheet1']);
  const orderRows = orderSheetName ? sheetToRows(workbook, orderSheetName) : [];
  const orders = orderRows.slice(1).map(row => ({
    orderId: row[0] || '',
    userName: row[1] || '',
    stage: row[3] || '',
    source: row[4] || '',
    monthlyPayment: cleanNumber(row[8]),
    vin: row[16] || '',
    plate: row[17] || '',
    deliveryCity: row[38] || '',
    subscriptionPeriod: row[39] || '',
    deliveryDate: row[51] || '',
  })).filter(o => o.orderId);

  // Parse 已上牌
  const registeredName = findSheet(workbook, ['已上牌']);
  const registeredRows = registeredName ? sheetToRows(workbook, registeredName) : [];
  const registered = registeredRows.slice(1)
    .filter(row => row[0] && row[2])
    .map(row => ({
      brand: row[0],
      model: row[1],
      count: cleanNumber(row[2]) || 0,
    }));
  const totalRegistered = registered.reduce((sum, r) => sum + r.count, 0);

  // Parse 未上牌
  const unregisteredName = findSheet(workbook, ['未上牌']);
  const unregisteredRows = unregisteredName ? sheetToRows(workbook, unregisteredName) : [];
  const unregistered = unregisteredRows.slice(1)
    .filter(row => row[0] && row[2])
    .map(row => ({
      brand: row[0],
      model: row[1],
      count: cleanNumber(row[2]) || 0,
    }));
  const totalUnregistered = unregistered.reduce((sum, r) => sum + r.count, 0);

  // Compute KPIs
  const totalAssets = assets.length;
  const operatingCount = operations.filter(o => {
    const s = String(o.currentStatus).trim();
    return s === '运营中';
  }).length;
  const idleCount = operations.filter(o => {
    const s = String(o.currentStatus).trim();
    return s === '不可运营' || s === '闲置';
  }).length;

  // Brand distribution from assets
  const brandMap = {};
  assets.forEach(a => {
    const b = String(a.brand).trim();
    if (b) brandMap[b] = (brandMap[b] || 0) + 1;
  });
  const brandDistribution = Object.entries(brandMap)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  // City distribution from assets
  const cityMap = {};
  assets.forEach(a => {
    const c = String(a.city).trim();
    if (c) cityMap[c] = (cityMap[c] || 0) + 1;
  });
  const cityDistribution = Object.entries(cityMap)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  // Status distribution from operations
  const statusMap = {};
  operations.forEach(o => {
    const s = String(o.currentStatus).trim();
    if (s) statusMap[s] = (statusMap[s] || 0) + 1;
  });
  const statusDistribution = Object.entries(statusMap)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  // Insurance alerts - expiring within 30 days
  const now = new Date();
  const thirtyDaysLater = new Date(now.getTime() + 30 * 86400000);
  const insuranceAlerts = operations.filter(o => {
    const exp = o.commercialInsExpiry;
    if (!exp) return false;
    let d;
    if (typeof exp === 'number') {
      d = excelDateToJS(exp);
    } else {
      d = new Date(exp);
    }
    if (!d || isNaN(d.getTime())) return false;
    return d >= now && d <= thirtyDaysLater;
  });

  // Idle vehicles
  const idleVehicles = operations.filter(o => {
    const s = String(o.currentStatus).trim();
    return s === '不可运营' || s === '闲置';
  });

  return {
    assets,
    operations,
    orders,
    registered,
    unregistered,
    kpi: {
      totalAssets,
      totalRegistered,
      totalUnregistered,
      operatingCount,
      idleCount,
    },
    brandDistribution,
    cityDistribution,
    statusDistribution,
    insuranceAlerts,
    idleVehicles,
    sheetNames: workbook.SheetNames,
  };
}
