// =============================================
// 🧠 BOT OKX Futures đơn giản – hardcode key
// Không cần .env, chỉ cần sửa cấu hình bên dưới
// =============================================

// ==== CẤU HÌNH CHIẾN LƯỢC (thay ở đây) =========
const TRADE_SYMBOL = "BTC-USDT-SWAP"; // ví dụ: ETH-USDT-SWAP
const TIMEFRAME = "5m"; // "5m", "15m", "30m" ...
const LEVERAGE = 20; // đòn bẩy
const BASE_AMOUNT = 1000; // vốn USDT
const TP_PCT = 0.2; // % take profit
const SL_PCT = 2.0; // % stop loss

// ==== TELEGRAM ================================
const TELE_BOT_TOKEN = "7712134125:AAFCRLzZvPdz-gDY-9RqpQzBnEjTgMm-Hns";
const TELE_CHAT_ID = "5048835598";

// ==== THƯ VIỆN ================================
const express = require("express");
const moment = require("moment-timezone");
const cron = require("node-cron");
const ccxt = require("ccxt");
const axios = require("axios");
const app = express();
const port = 3005;

// ==== GỬI TELEGRAM ============================
async function sendTelegramMessage(text) {
  const url = `https://api.telegram.org/bot${TELE_BOT_TOKEN}/sendMessage`;
  try {
    await axios.post(url, { chat_id: TELE_CHAT_ID, text });
    console.log("✅ Telegram:", text.replace(/\n/g, " | "));
  } catch (err) {
    console.error("❌ Telegram error:", err?.message);
  }
}

// ==== KẾT NỐI OKX =============================
// Dùng key thật của bạn (live trading) → nhớ setSandboxMode(false)
// Nếu key sandbox demo thì đổi lại true
const okx = new ccxt.okx({
  apiKey: "fbff117d-9a5e-4997-b105-74a0e87fd31c", // API KEY của bạn
  secret: "C9D8FE1076D387089DD2DA2DCF030C2C", // SECRET của bạn
  password: "Voduyquang@123.", // PASSPHRASE khi tạo API
  timeout: 60000,
  enableRateLimit: true,
  options: { defaultType: "future" },
});
okx.setSandboxMode(true); // 👉 true = demo trading, false = live

// ==== TIỆN ÍCH ================================
function toUnified(instId) {
  const m = Object.values(okx.markets || {}).find((mk) => mk.id === instId);
  return m ? m.symbol : instId;
}
function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
async function withRetry(fn, { tries = 3, baseDelayMs = 800 } = {}) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      return await fn();
    } catch (e) {
      lastErr = e;
      if (i < tries - 1) {
        await sleep(baseDelayMs * (i + 1));
        continue;
      }
      throw e;
    }
  }
  throw lastErr;
}

// ==== LOAD MARKETS ============================
(async () => {
  try {
    await okx.loadMarkets();
    console.log("📚 OKX markets loaded.");
  } catch (e) {
    console.error("⚠️ loadMarkets error:", e.message);
  }
})();
console.log(`🟢 Bot start: ${TRADE_SYMBOL} ${TIMEFRAME} x${LEVERAGE}`);

// ==== RSI & VOL ===============================
function calculateRSI(closes, length = 14) {
  if (closes.length < length) return null;
  const gains = [],
    losses = [];
  for (let i = 1; i < closes.length; i++) {
    const ch = closes[i] - closes[i - 1];
    gains.push(ch > 0 ? ch : 0);
    losses.push(ch < 0 ? Math.abs(ch) : 0);
  }
  let avgGain = gains.slice(0, length).reduce((a, b) => a + b, 0) / length;
  let avgLoss = losses.slice(0, length).reduce((a, b) => a + b, 0) / length;
  const rsi = [];
  for (let i = length; i < closes.length; i++) {
    const ch = closes[i] - closes[i - 1];
    const gain = ch > 0 ? ch : 0,
      loss = ch < 0 ? Math.abs(ch) : 0;
    avgGain = (avgGain * (length - 1) + gain) / length;
    avgLoss = (avgLoss * (length - 1) + loss) / length;
    const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
    rsi.push(100 - 100 / (1 + rs));
  }
  return rsi;
}
function calculateVolatility(closes) {
  const diffs = closes.map((c, i) =>
    i === 0 ? 0 : Math.abs(c - closes[i - 1])
  );
  return diffs.reduce((a, b) => a + b, 0) / diffs.length;
}
function calcTpSlPrices(entryPrice, tpPct, slPct, positionSide, mkt) {
  const tp =
    positionSide === "LONG"
      ? entryPrice * (1 + tpPct / 100)
      : entryPrice * (1 - tpPct / 100);
  const sl =
    positionSide === "LONG"
      ? entryPrice * (1 - slPct / 100)
      : entryPrice * (1 + slPct / 100);
  const tpPx = okx.priceToPrecision(mkt.symbol, tp);
  const slPx = okx.priceToPrecision(mkt.symbol, sl);
  return { tpPx: String(tpPx), slPx: String(slPx) };
}

// ==== ĐẶT LỆNH THỊ TRƯỜNG =====================
// ==== ĐẶT LỆNH THỊ TRƯỜNG + GẮN TP/SL BẰNG ALGO (OKX) ==========
async function placeMarketOrder(
  instId,
  qty,
  entryPrice,
  tpPct,
  slPct,
  positionSide,
  source = "bot"
) {
  const side = positionSide === "LONG" ? "buy" : "sell";
  try {
    const uSym = toUnified(instId);
    const mkt = okx.market(uSym);

    // Ép min size + precision
    let q = Number(qty);
    const minAmt = mkt.limits?.amount?.min;
    if (minAmt !== undefined) q = Math.max(Number(minAmt), q);
    q = Number(okx.amountToPrecision(uSym, q));

    // 1) VÀO LỆNH THỊ TRƯỜNG (KHÔNG gắn TP/SL ở đây)
    const order = await withRetry(() =>
      okx.createMarketOrder(uSym, side, q, undefined, {
        tdMode: "cross",
        posSide: positionSide.toLowerCase(),
        // KHÔNG truyền tp/sl vào đây, nếu không OKX sẽ báo ordType error
      })
    );

    // 2) TÍNH GIÁ TP/SL
    const { tpPx, slPx } = calcTpSlPrices(
      entryPrice,
      tpPct,
      slPct,
      positionSide,
      mkt
    );

    // 3) GẮN TP/SL BẰNG ALGO ORDER RIÊNG (OKX /trade/order-algo)
    // CCXT cho phép gọi raw endpoint:
    const algoParams = {
      instId: instId, // dùng instId (ETH-USDT-SWAP)
      tdMode: "cross",
      side: positionSide === "LONG" ? "sell" : "buy", // TP/SL là lệnh ngược chiều
      posSide: positionSide.toLowerCase(),
      ordType: "conditional", // bắt buộc để dùng triggerPx
      sz: String(q),
      tpTriggerPx: tpPx, // giá kích hoạt TP
      tpOrdPx: "-1", // -1 = market when triggered
      slTriggerPx: slPx, // giá kích hoạt SL
      slOrdPx: "-1",
    };

    try {
      await withRetry(() => okx.privatePostTradeOrderAlgo(algoParams));
    } catch (e) {
      console.error("⚠️ attach TP/SL algo failed:", e?.message, e?.body);
      await sendTelegramMessage(
        `⚠️ KHÔNG GẮN ĐƯỢC TP/SL (algo) ${instId}: ${e?.message || e}`
      );
    }

    // 4) THÔNG BÁO
    await sendTelegramMessage(
      `✅ ENTRY ${positionSide} ${instId}\n` +
        `Qty:${q}\nEntry:${Number(entryPrice).toFixed(6)}\n` +
        `TP:${tpPx} | SL:${slPx}`
    );

    return order;
  } catch (err) {
    console.error("❌ placeMarketOrder error:", err?.message, err?.body);
    await sendTelegramMessage(
      `❌ LỖI đặt lệnh ${instId}: ${err?.message || err}`
    );
    return null;
  }
}

// ==== ENTRY RSI AUTO ==========================
let isEntryRunning = false;
async function entry() {
  if (isEntryRunning) return;
  isEntryRunning = true;
  console.log("▶️ Check tín hiệu:", moment().format("HH:mm:ss"));
  try {
    const uSym = toUnified(TRADE_SYMBOL);
    const ticker = await withRetry(() => okx.fetchTicker(uSym));
    const price = ticker.last;
    let qty = (BASE_AMOUNT * LEVERAGE) / price;
    qty = Number(okx.amountToPrecision(uSym, qty));
    const ohlcv = await withRetry(() =>
      okx.fetchOHLCV(uSym, TIMEFRAME, undefined, 18)
    );
    const closes = ohlcv.map(([, , , , c]) => c).slice(0, -1);
    if (closes.length < 15) return;
    const rsiArr = [
      calculateRSI(closes.slice(0, 15))?.[0],
      calculateRSI(closes.slice(1, 16))?.[0],
      calculateRSI(closes.slice(2, 17))?.[0],
    ].filter((v) => v != null);
    const avgRsi = rsiArr.reduce((a, b) => a + b, 0) / rsiArr.length;
    const vol = calculateVolatility(closes.slice(-10));
    const thr = vol > 5 ? 45 : 35;
    const decision =
      avgRsi < thr ? "LONG" : avgRsi > 100 - thr ? "SHORT" : "NO-TRADE";
    console.log({
      symbol: TRADE_SYMBOL,
      avgRsi,
      thr,
      vol,
      decision,
      price,
      qty,
    });
    if (decision === "NO-TRADE") return;
    await placeMarketOrder(
      TRADE_SYMBOL,
      qty,
      price,
      TP_PCT,
      SL_PCT,
      decision,
      "entry"
    );
  } catch (e) {
    console.error("❌ entry error:", e?.message);
  } finally {
    isEntryRunning = false;
  }
}

// ==== FORCE ENTRY MANUAL ======================
async function forceEntry(side = "LONG") {
  try {
    const uSym = toUnified(TRADE_SYMBOL);
    const ticker = await withRetry(() => okx.fetchTicker(uSym));
    const price = ticker.last;
    let qty = (BASE_AMOUNT * LEVERAGE) / price;
    qty = Number(okx.amountToPrecision(uSym, qty));
    await placeMarketOrder(
      TRADE_SYMBOL,
      qty,
      price,
      TP_PCT,
      SL_PCT,
      side,
      "forceEntry"
    );
  } catch (e) {
    console.error("❌ forceEntry error:", e?.message);
  }
}

// ==== API ENDPOINTS ===========================
app.get("/entry-now", async (_req, res) => {
  await entry();
  res.send("entry() run");
});
app.get("/force-entry", async (req, res) => {
  const side = (req.query.side || "LONG").toUpperCase();
  await forceEntry(side);
  res.send(`force-entry ${side} run`);
});

// ==== CRON AUTO ===============================
function timeframeToCron(tf) {
  const minutes = parseInt(tf, 10);
  if (isNaN(minutes) || minutes <= 0) return "10 */5 * * * *";
  return `10 */${minutes} * * * *`;
}
cron.schedule(timeframeToCron(TIMEFRAME), async () => {
  await entry();
});

// ==== START SERVER ============================
app.listen(port, () => {
  console.log(`📡 Server chạy tại http://localhost:${port}`);
});
