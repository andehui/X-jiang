const fs = require('fs');
const path = require('path');

const CSV_PATH = './data.csv';
const OUTPUT_DIR = './data';

// 简单 CSV 解析（支持引号）
function parseCSV(text) {
  const cleanText = text.replace(/^\uFEFF/, '');
  const records = [];
  let row = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const c = cleanText[i];
    if (c === '"') {
      if (inQuotes && cleanText[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (c === ',' && !inQuotes) {
      row.push(current);
      current = '';
    } else if ((c === '\n' || c === '\r') && !inQuotes) {
      if (c === '\r' && cleanText[i + 1] === '\n') i++;
      row.push(current);
      if (row.some(cell => cell.trim() !== '')) records.push(row);
      row = [];
      current = '';
    } else {
      current += c;
    }
  }

  if (current || row.length) {
    row.push(current);
    if (row.some(c => c.trim())) records.push(row);
  }

  if (records.length < 2) return [];

  const headers = records[0].map(h => h.trim());
  return records.slice(1).map(r => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = (r[idx] || '').trim();
    });
    // 处理 tags 和 sources
    obj.sources = obj.sources ? obj.sources.split('|').map(s => s.trim()).filter(Boolean) : [];
    obj.tags = obj.tags ? obj.tags.split('|').map(s => s.trim()).filter(Boolean) : [];
    return obj;
  });
}

function main() {
  if (!fs.existsSync(CSV_PATH)) {
    console.error('找不到 data.csv');
    process.exit(1);
  }

  // 创建输出目录
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  console.log('正在读取 data.csv...');
  const text = fs.readFileSync(CSV_PATH, 'utf-8');
  const entries = parseCSV(text);

  console.log(`共解析到 ${entries.length} 条数据，开始拆分...`);

  let success = 0;
  for (const entry of entries) {
    if (!entry.id) continue;
    const filePath = path.join(OUTPUT_DIR, `${entry.id}.json`);
    fs.writeFileSync(filePath, JSON.stringify(entry, null, 0), 'utf-8');
    success++;
  }

  console.log(`拆分完成！成功生成 ${success} 个文件，保存在 ${OUTPUT_DIR}/ 目录下`);
  console.log('现在可以把 detail.js 换成新版本了');
}

main();