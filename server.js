const ExcelJS = require('exceljs');
const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
app.use(express.json());
app.use(express.static('public'));
app.use('/mynameissoonjoo0824', express.static('public/mynameissoonjoo0824'));

const COLOR_LIST = ['빨강', '초록', '노랑'];

// 상품 데이터 (초기값)
let products = [
    { category: "머리띠", name: "배시댕기머리띠", price: 15000 },
    { category: "귀걸이", name: "매화 귀걸이(일반)", price: 10000 },
    { category: "귀걸이", name: "매화 귀걸이(금사)", price: 15000 },
    { category: "귀걸이", name: "매화 귀걸이(은사)", price: 15000 },
    { category: "귀걸이", name: "투명 매화 귀걸이 A(기본)", price: 15000 },
    { category: "귀걸이", name: "투명 매화 귀걸이 B(매화2단, 진주1개)", price: 17000 },
    { category: "귀걸이", name: "투명 매화 귀걸이 C(매화2단, 사각 고리)", price: 20000 },
    { category: "귀걸이", name: "투명 매화 귀걸이 D(매화2단, 진주+술)", price: 24000 },
    { category: "핀/브로치", name: "오벌핀(2개)", price: 35000 },
    { category: "핀/브로치", name: "연봉브로치", price: 18000 },
    { category: "팔찌", name: "가락지 실팔찌", price: 13000 },
    { category: "팔찌", name: "매화 실팔찌(고급)", price: 13000 },
    { category: "팔찌", name: "별사탕 가락지 실팔찌", price: 22000 },
    { category: "책갈피", name: "클로버 책갈피", price: 20000 },
    { category: "책갈피", name: "십자가 책갈피", price: 20000 },
    { category: "책갈피", name: "나비 책갈피", price: 20000 },
    { category: "노리개", name: "살랑구름잠자리(단품)", price: 30000 },
    { category: "노리개", name: "살랑바람날개(단품)", price: 38000 },
    { category: "노리개", name: "잠자리 키링", price: 33000 },
    { category: "노리개", name: "나비 키링", price: 42000 },
    { category: "노리개", name: "공당초 노리개", price: 44000 },
    { category: "노리개", name: "술술 노리개", price: 55000 },
    { category: "노리개", name: "미니 잠나옥 노리개", price: 53000 },
    { category: "노리개", name: "3봉 대자옥 노리개", price: 140000 },
    { category: "노리개", name: "5봉 대자옥 노리개", price: 220000 },
    { category: "노리개", name: "안경삼작 노리개", price: 88000 },
    { category: "노리개", name: "사각가락지 노리개", price: 55000 },
    { category: "노리개", name: "가락지삼작 노리개", price: 68000 },
    { category: "노리개", name: "조그만 날개 공당초 노리개", price: 37000 },
    { category: "노리개", name: "태극이(2개)", price: 500000 },
    { category: "술띠", name: "기본생쪽술띠", price: 77000 },
    { category: "술띠", name: "생쪽잠자리 술띠", price: 89000 },
    { category: "술띠", name: "흑백술 술술띠", price: 140000 },
    { category: "술띠", name: "술술 술띠 장식", price: 190000 },
    { category: "가방", name: "색동가방", price: 46000 },
    { category: "세트할인", name: "잠자리노리개 + 머리띠 세트", price: 40000 },
    { category: "세트할인", name: "날개노리개 + 머리띠 세트", price: 47000 },
    { category: "세트할인", name: "매화 귀걸이 + 매화 팔찌 세트", price: 19000 }
];
products = products.map(p => ({
  ...p,
  colors: COLOR_LIST.reduce((acc, color) => {
    acc[color] = { stock: 5, sold: 0 };
    return acc;
  }, {})
}));

function getTodayString() {
  const d = new Date();
  return `${d.getFullYear()}-${(d.getMonth()+1).toString().padStart(2,'0')}-${d.getDate().toString().padStart(2,'0')}`;
}
function getTimeString() {
  const d = new Date();
  return d.toTimeString().slice(0,5);
}
function getLogFilename() {
  return path.join(__dirname, 'sales_' + getTodayString() + '.json');
}

// 판매 처리
app.post('/api/sell', (req, res) => {
  const idx = req.body.index;
  const payMethod = req.body.payMethod || '미지정';
  const color = req.body.color || COLOR_LIST[0];
  if (products[idx].colors[color].stock > 0) {
    products[idx].colors[color].stock -= 1;
    products[idx].colors[color].sold += 1;
    saveSaleLog(products[idx].name, products[idx].price, '판매', payMethod, color);
    res.json({ success: true, products });
  } else {
    res.json({ success: false, message: '해당 색상 재고 부족' });
  }
});

// 판매 취소
app.post('/api/cancel', (req, res) => {
  const idx = req.body.index;
  const color = req.body.color;
  if (products[idx].colors[color].sold > 0) {
    products[idx].colors[color].stock += 1;
    products[idx].colors[color].sold -= 1;
    saveSaleLog(products[idx].name, -products[idx].price, '취소', '취소', color);
    res.json({ success: true, products });
  } else {
    res.json({ success: false, message: '취소할 판매 내역이 없습니다.' });
  }
});

// 판매로그 저장
function saveSaleLog(product, price, type, payMethod, color) {
  const filename = getLogFilename();
  let logs = [];
  if (fs.existsSync(filename)) {
    logs = JSON.parse(fs.readFileSync(filename));
  }
  logs.push({
    time: new Date().toISOString(),
    hour: getTimeString(),
    product,
    price,
    type,
    payMethod,
    color
  });
  fs.writeFileSync(filename, JSON.stringify(logs, null, 2));
}

// 실시간 매출 현황
app.get('/api/summary', (req, res) => {
  let summary = products.map(p => ({
    name: p.name,
    category: p.category,
    price: p.price,
    colors: p.colors
  }));
  let totalSales = 0, totalCount = 0;
  summary.forEach(item => {
    Object.values(item.colors).forEach(colorObj => {
      totalSales += colorObj.sold * item.price;
      totalCount += colorObj.sold;
    });
  });
  res.json({ summary, totalSales, totalCount });
});

// 마감 및 엑셀 저장
app.post('/api/close', async (req, res) => {
  const filename = getLogFilename();
  if (!fs.existsSync(filename)) {
    return res.json({ success: false, message: '오늘 판매 기록이 없습니다.' });
  }
  const logs = JSON.parse(fs.readFileSync(filename));

  // 상품별/색상별 집계
  const summary = {};
  products.forEach((p) => {
    summary[p.name] = { category: p.category, total: 0, sales: 0, colors: {} };
    Object.keys(p.colors).forEach(color => {
      summary[p.name].colors[color] = { sold: p.colors[color].sold };
    });
  });
  logs.forEach(l => {
    if (summary[l.product]) {
      summary[l.product].total += l.type === '판매' ? 1 : -1;
      summary[l.product].sales += l.price;
      if (summary[l.product].colors[l.color]) {
        summary[l.product].colors[l.color].sold += l.type === '판매' ? 1 : -1;
      }
    }
  });

  // 결제수단별 집계
  const payMethodSummary = {};
  logs.forEach(l => {
    if (l.type === '판매') {
      payMethodSummary[l.payMethod] = (payMethodSummary[l.payMethod] || 0) + l.price;
    }
  });

  // 색상별 집계
  const colorSummary = {};
  logs.forEach(l => {
    if (l.type === '판매') {
      colorSummary[l.color] = (colorSummary[l.color] || 0) + l.price;
    }
  });

  // 총매출
  const totalSales = logs.filter(l => l.type === '판매').reduce((sum, l) => sum + l.price, 0);

  // 엑셀 파일 생성
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('정산');
  ws.addRow(['카테고리', '상품명', '색상', '판매수량', '매출액']);
  products.forEach(p => {
    Object.keys(p.colors).forEach(color => {
      ws.addRow([
        p.category,
        p.name,
        color,
        summary[p.name].colors[color].sold,
        summary[p.name].colors[color].sold * p.price
      ]);
    });
  });

  ws.addRow([]);
  ws.addRow(['[결제수단별 매출 집계]']);
  Object.entries(payMethodSummary).forEach(([method, amount]) => {
    ws.addRow([method, '', '', '', amount]);
  });

  ws.addRow([]);
  ws.addRow(['[색상별 매출 집계]']);
  Object.entries(colorSummary).forEach(([color, amount]) => {
    ws.addRow([color, '', '', '', amount]);
  });

  ws.addRow([]);
  ws.addRow(['총매출', '', '', '', totalSales]);

  // 저장
  const xlsxName = path.join(__dirname, `정산_${getTodayString()}.xlsx`);
  await workbook.xlsx.writeFile(xlsxName);

  res.json({ success: true, filename: xlsxName });
});

// 초기화
app.post('/api/reset', (req, res) => {
  const filename = getLogFilename();
  if (fs.existsSync(filename)) fs.unlinkSync(filename);
  products.forEach(p => {
    Object.keys(p.colors).forEach(color => {
      p.colors[color].sold = 0;
      p.colors[color].stock = 5; // 초기 재고
    });
  });
  res.json({ success: true });
});

// 상품리스트/판매내역 제공
app.get('/api/products', (req, res) => res.json(products));

// ** 재고설정에서 상품 데이터 전체 갱신 **
app.post('/api/update-products', (req, res) => {
  try {
    const newProducts = req.body.products;
    if (!Array.isArray(newProducts)) return res.json({success:false, message:'상품 데이터 오류'});
    products = newProducts.map(p => {
      // 색상별 누락 보완
      const baseColors = ['빨강','초록','노랑'];
      const colors = {};
      baseColors.forEach(c => {
        if (!p.colors) p.colors = {};
        if (!p.colors[c]) p.colors[c] = {stock:0,sold:0};
        colors[c] = { stock: Number(p.colors[c].stock)||0, sold: Number(p.colors[c].sold)||0 };
      });
      return {
        category: p.category||'',
        name: p.name||'',
        price: Number(p.price)||0,
        colors
      };
    });
    res.json({success:true});
  } catch(e) {
    res.json({success:false, message:e.message});
  }
});

const PORT = 3000;
app.listen(PORT, () => console.log(`서버 실행중: http://localhost:${PORT}/mynameissoonjoo0824`));
