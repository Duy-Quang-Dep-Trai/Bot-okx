// const express = require("express");
// const Binance = require("binance-api-node").default;
// const moment = require("moment-timezone");
// const cron = require("node-cron");
// const app = express();
// const port = 3005;

// const binance = Binance({
//   apiKey: "MmjaEyPjbA42124d300rYFbIqek8xXzkdiLVd2DJggot7d8HZonwuJjAXpMVQ25v",
//   apiSecret: "VXq9ZdHaYiH42KufAaAX3Dmvipl4KgUYHmnxNISaugbf8RN6kfnYjN0wrsNcPI2w",
// });

// function calculateRSI(closes, length = 14) {
//   if (closes.length < length) return null;

//   let gains = [];
//   let losses = [];

//   // Bước 1: Tính sự thay đổi (gain hoặc loss)
//   for (let i = 1; i < closes.length; i++) {
//     let change = closes[i] - closes[i - 1];
//     gains.push(change > 0 ? change : 0);
//     losses.push(change < 0 ? Math.abs(change) : 0);
//   }

//   // Bước 2: Tính giá trị trung bình của gain và loss
//   let avgGain = gains.slice(0, length).reduce((a, b) => a + b, 0) / length;
//   let avgLoss = losses.slice(0, length).reduce((a, b) => a + b, 0) / length;

//   let RSI = [];

//   // Bước 3: Tính RSI cho các cây nến tiếp theo
//   for (let i = length; i < closes.length; i++) {
//     let change = closes[i] - closes[i - 1];
//     let gain = change > 0 ? change : 0;
//     let loss = change < 0 ? Math.abs(change) : 0;

//     // Tính lại avgGain và avgLoss
//     avgGain = (avgGain * (length - 1) + gain) / length;
//     avgLoss = (avgLoss * (length - 1) + loss) / length;

//     // Tránh chia cho 0 (nếu avgLoss = 0)
//     let RS = avgLoss === 0 ? 100 : avgGain / avgLoss;

//     // Tính RSI
//     RSI.push(100 - 100 / (1 + RS));
//   }

//   return RSI;
// }

// function isMorningStar(candles) {
//   if (candles.length < 3) return false;

//   const firstCandle = candles[0];
//   const secondCandle = candles[1];
//   const thirdCandle = candles[2];

//   // Kiểm tra nếu nến đầu tiên là nến giảm
//   const isFirstBearish = firstCandle.open > firstCandle.close;
//   console.log("Nến đầu tiên là nến giảm:", isFirstBearish);

//   // Kiểm tra nếu nến thứ hai có thân nhỏ (doji hoặc gần doji)
//   const isSecondSmall =
//     Math.abs(secondCandle.open - secondCandle.close) <=
//     (secondCandle.high - secondCandle.low) * 0.2;
//   console.log("Nến thứ hai có thân nhỏ (doji hoặc gần doji):", isSecondSmall);

//   // Kiểm tra nếu nến thứ ba là nến tăng, đóng cửa vượt qua giá mở cửa của nến đầu tiên
//   const isThirdBullish =
//     thirdCandle.open < thirdCandle.close &&
//     thirdCandle.close > firstCandle.open;
//   console.log(
//     "Nến thứ ba là nến tăng, đóng cửa vượt qua giá mở cửa của nến đầu tiên:",
//     isThirdBullish
//   );

//   // Kiểm tra nếu thân nến thứ ba dài
//   const isThirdBodyLong =
//     thirdCandle.close - thirdCandle.open >
//     (thirdCandle.high - thirdCandle.low) / 3;
//   console.log("Thân nến thứ ba dài:", isThirdBodyLong);

//   // Kiểm tra nếu nến thứ ba nằm trong phạm vi giá của nến đầu tiên
//   const isThirdInRange =
//     thirdCandle.low >= firstCandle.low && thirdCandle.high <= firstCandle.high;
//   console.log(
//     "Nến thứ ba nằm trong phạm vi giá của nến đầu tiên:",
//     isThirdInRange
//   );

//   // Kiểm tra nếu thân nến đầu tiên dài (nến giảm mạnh)
//   const isFirstBodyLong =
//     firstCandle.open - firstCandle.close >
//     (firstCandle.high - firstCandle.low) / 3;
//   console.log("Thân nến đầu tiên dài:", isFirstBodyLong);

//   // Kiểm tra nếu thân nến thứ hai rất ngắn (doji hoặc gần doji)
//   const isSecondBodyShort =
//     Math.abs(secondCandle.open - secondCandle.close) <=
//     (secondCandle.high - secondCandle.low) / 3;
//   console.log(
//     "Thân nến thứ hai rất ngắn (doji hoặc gần doji):",
//     isSecondBodyShort
//   );

//   // Tính trung bình volume
//   const averageVolume =
//     (firstCandle.volume + secondCandle.volume + thirdCandle.volume) / 3;
//   console.log("Trung bình volume:", averageVolume);

//   // Kiểm tra volume theo các điều kiện của mô hình Morning Star
//   const isVolumeValid =
//     firstCandle.volume > averageVolume * 1.2 && // Cây nến đầu tiên có volume cao hơn trung bình
//     secondCandle.volume < firstCandle.volume && // Cây nến thứ hai có volume thấp hơn cây nến đầu tiên
//     secondCandle.volume < averageVolume && // Cây nến thứ hai có volume thấp hơn trung bình
//     thirdCandle.volume > firstCandle.volume && // Cây nến thứ ba có volume cao hơn cây nến đầu tiên
//     thirdCandle.volume > averageVolume; // Cây nến thứ ba có volume cao hơn trung bình
//   console.log("Kiểm tra volume hợp lệ:", isVolumeValid);

//   // Điều kiện mô hình Morning Star với volume
//   const result =
//     isFirstBearish &&
//     isSecondSmall &&
//     isThirdBullish &&
//     isThirdBodyLong &&
//     isThirdInRange &&
//     isFirstBodyLong &&
//     isSecondBodyShort &&
//     isVolumeValid;
//   console.log("Kết quả mô hình Morning Star:", result);

//   return result;
// }

// function isEveningStar(candles) {
//   if (candles.length < 3) return false;

//   const firstCandle = candles[0];
//   const secondCandle = candles[1];
//   const thirdCandle = candles[2];

//   // Kiểm tra nếu nến đầu tiên là nến tăng mạnh
//   const isFirstBullish = firstCandle.close > firstCandle.open;
//   console.log("Nến đầu tiên là nến tăng mạnh:", isFirstBullish);

//   // Kiểm tra nếu nến thứ hai có thân nhỏ (doji hoặc gần doji)
//   const isSecondSmall =
//     Math.abs(secondCandle.open - secondCandle.close) <=
//     (secondCandle.high - secondCandle.low) * 0.2;
//   console.log("Nến thứ hai có thân nhỏ (doji hoặc gần doji):", isSecondSmall);

//   // Kiểm tra nếu nến thứ ba là nến giảm mạnh, đóng cửa thấp hơn giá mở cửa của nến đầu tiên
//   const isThirdBearish =
//     thirdCandle.close < thirdCandle.open &&
//     thirdCandle.close < firstCandle.open;
//   console.log(
//     "Nến thứ ba là nến giảm mạnh và đóng cửa thấp hơn nến đầu tiên:",
//     isThirdBearish
//   );

//   // Kiểm tra nếu thân nến thứ ba dài
//   const isThirdBodyLong =
//     thirdCandle.open - thirdCandle.close >
//     (thirdCandle.high - thirdCandle.low) / 3;
//   console.log("Thân nến thứ ba dài:", isThirdBodyLong);

//   // Kiểm tra nếu nến thứ ba nằm trong phạm vi giá của nến đầu tiên
//   const isThirdInRange =
//     thirdCandle.high <= firstCandle.high && thirdCandle.low >= firstCandle.low;
//   console.log(
//     "Nến thứ ba nằm trong phạm vi giá của nến đầu tiên:",
//     isThirdInRange
//   );

//   // Kiểm tra nếu thân nến đầu tiên dài (nến tăng mạnh)
//   const isFirstBodyLong =
//     firstCandle.close - firstCandle.open >
//     (firstCandle.high - firstCandle.low) / 3;
//   console.log("Thân nến đầu tiên dài:", isFirstBodyLong);

//   // Kiểm tra nếu thân nến thứ hai rất ngắn (doji hoặc gần doji)
//   const isSecondBodyShort =
//     Math.abs(secondCandle.open - secondCandle.close) <=
//     (secondCandle.high - secondCandle.low) / 3;
//   console.log(
//     "Thân nến thứ hai rất ngắn (doji hoặc gần doji):",
//     isSecondBodyShort
//   );

//   // Tính trung bình volume
//   const averageVolume =
//     (firstCandle.volume + secondCandle.volume + thirdCandle.volume) / 3;
//   console.log("Trung bình volume:", averageVolume);

//   // Kiểm tra volume theo các điều kiện của mô hình Evening Star
//   const isVolumeValid =
//     firstCandle.volume > averageVolume * 1.2 && // Cây nến đầu tiên có volume cao hơn trung bình
//     secondCandle.volume < firstCandle.volume && // Cây nến thứ hai có volume thấp hơn cây nến đầu tiên
//     secondCandle.volume < averageVolume && // Cây nến thứ hai có volume thấp hơn trung bình
//     thirdCandle.volume > firstCandle.volume && // Cây nến thứ ba có volume cao hơn cây nến đầu tiên
//     thirdCandle.volume > averageVolume; // Cây nến thứ ba có volume cao hơn trung bình
//   console.log("Kiểm tra volume hợp lệ:", isVolumeValid);

//   // Điều kiện mô hình Evening Star với volume
//   const result =
//     isFirstBullish &&
//     isSecondSmall &&
//     isThirdBearish &&
//     isThirdBodyLong &&
//     isThirdInRange &&
//     isFirstBodyLong &&
//     isSecondBodyShort &&
//     isVolumeValid;

//   console.log("Kết quả mô hình Evening Star:", result);

//   return result;
// }

// async function placeMarketOrder(
//   symbol,
//   leverage,
//   quantity,
//   takeProfit,
//   stopLoss,
//   entryPrice,
//   positionSide
// ) {
//   try {
//     const openOrders = await binance.futuresOpenOrders({ symbol });

//     if (openOrders.length > 0) {
//       console.log("❌ Có lệnh đang mở. Không thể vào lệnh mới.");
//       return;
//     }

//     // 2️⃣ Lấy thông tin của cặp giao dịch
//     const exchangeInfo = await binance.futuresExchangeInfo();
//     const symbolInfo = exchangeInfo.symbols.find((s) => s.symbol === symbol);
//     const stepSize = symbolInfo.filters.find(
//       (f) => f.filterType === "LOT_SIZE"
//     ).stepSize;
//     const tickSize = symbolInfo.filters.find(
//       (f) => f.filterType === "PRICE_FILTER"
//     ).tickSize;

//     // 3️⃣ Xác định số chữ số thập phân phù hợp
//     const quantityPrecision = stepSize.indexOf("1") - 2;
//     const pricePrecision = tickSize.indexOf("1") - 2;

//     // 4️⃣ Làm tròn `quantity`
//     const formattedQuantity = parseFloat(quantity.toFixed(quantityPrecision));

//     await binance.futuresLeverage({ symbol, leverage });

//     // 5️⃣ Xác định hướng giao dịch (BUY = Long, SELL = Short)
//     const orderSide = positionSide === "LONG" ? "BUY" : "SELL";
//     const closeSide = positionSide === "LONG" ? "SELL" : "BUY";

//     const order = await binance.futuresOrder({
//       symbol,
//       side: orderSide,
//       type: "MARKET",
//       quantity: formattedQuantity,
//     });

//     console.log(`✅ Lệnh Market ${positionSide} đã đặt:`, order);

//     if (isNaN(entryPrice) || entryPrice <= 0) {
//       throw new Error("Entry Price không hợp lệ!");
//     }

//     // 🔹 Điều chỉnh TP & SL cho Long & Short
//     const takeProfitMultiplier = 1 + (takeProfit * 0.9) / 100; // Điều chỉnh từ 0.85 lên 0.9 để cải thiện lợi nhuận
//     const stopLossMultiplier = 1 - (stopLoss * 1.1) / 100; // Điều chỉnh từ 1.05 lên 1.1 để có vùng dừng lỗ tốt hơn

//     const takeProfitPrice = Number(
//       (positionSide === "LONG"
//         ? entryPrice * takeProfitMultiplier // TP cao hơn Entry (Long)
//         : entryPrice / takeProfitMultiplier
//       ) // TP thấp hơn Entry (Short)
//         .toFixed(pricePrecision)
//     );

//     const stopLossPrice = Number(
//       (positionSide === "LONG"
//         ? entryPrice * stopLossMultiplier // SL thấp hơn Entry (Long)
//         : entryPrice / stopLossMultiplier
//       ) // SL cao hơn Entry (Short)
//         .toFixed(pricePrecision)
//     );

//     if (
//       isNaN(takeProfitPrice) ||
//       takeProfitPrice <= 0 ||
//       isNaN(stopLossPrice) ||
//       stopLossPrice <= 0
//     ) {
//       throw new Error("Giá Take Profit hoặc Stop Loss không hợp lệ!");
//     }

//     // 9️⃣ Đặt Take Profit
//     await binance.futuresOrder({
//       symbol,
//       side: closeSide,
//       type: "TAKE_PROFIT_MARKET",
//       stopPrice: takeProfitPrice,
//       closePosition: true,
//     });
//     console.log(`✅ TP (${positionSide}) đặt tại: ${takeProfitPrice}`);

//     // 🔟 Đặt Stop Loss
//     await binance.futuresOrder({
//       symbol,
//       side: closeSide,
//       type: "STOP_MARKET",
//       stopPrice: stopLossPrice,
//       closePosition: true,
//     });
//     console.log(`⛔ SL (${positionSide}) đặt tại: ${stopLossPrice}`);
//   } catch (error) {
//     console.error("❌ Lỗi khi đặt lệnh:", error);
//   }
// }

// async function entry() {
//   const symbol = "ETHUSDT";
//   const interval = "15m";
//   const limit = 18;
//   const leverage = 20;
//   const amount = 2;
//   const takeProfit = 5;
//   const stopLoss = 3;

//   try {
//     const ethPrice = parseFloat((await binance.futuresPrices()).ETHUSDT);
//     const quantity = (amount * leverage) / ethPrice;

//     const candles = await binance.futuresCandles({ symbol, interval, limit });

//     if (!candles || candles.length < limit) {
//       console.log({ error: "Not enough candlestick data found" });
//       return;
//     }

//     const formattedCandles = candles.map((candle) => ({
//       time: moment
//         .utc(candle.openTime)
//         .tz("Asia/Ho_Chi_Minh")
//         .format("YYYY-MM-DD HH:mm:ss"),
//       open: parseFloat(candle.open),
//       high: parseFloat(candle.high),
//       low: parseFloat(candle.low),
//       close: parseFloat(candle.close),
//       volume: parseFloat(candle.volume),
//     }));

//     const closes = candles
//       .map((candle) => parseFloat(candle.close))
//       .slice(0, -1); // Lấy 17 cây nến (bỏ cây hiện tại)

//     // Kiểm tra đủ dữ liệu RSI trước khi tính toán
//     if (closes.length < 15) {
//       console.log({ error: "Not enough data to calculate RSI" });
//       return;
//     }

//     const arr1 = closes.slice(0, 15);
//     const arr2 = closes.slice(1, 16);
//     const arr3 = closes.slice(2, 17);

//     const rsiArr1 = calculateRSI(arr1)?.[0] ?? null;
//     const rsiArr2 = calculateRSI(arr2)?.[0] ?? null;
//     const rsiArr3 = calculateRSI(arr3)?.[0] ?? null;

//     const lastThreeRSI = [rsiArr1, rsiArr2, rsiArr3].filter(
//       (rsi) => rsi !== null
//     );
//     const isBelow30 = lastThreeRSI.some((rsi) => rsi < 30);
//     const isAbove70 = lastThreeRSI.some((rsi) => rsi > 70);

//     // Loại bỏ cây nến cuối cùng (chưa hình thành)
//     const validCandles = formattedCandles.slice(0, -1);

//     // Lấy 3 cây nến mới nhất
//     const lastThreeCandles = validCandles.slice(-3);

//     // Điều kiện vào lệnh
//     if (isBelow30 && isMorningStar(lastThreeCandles)) {
//       await placeMarketOrder(
//         symbol,
//         leverage,
//         quantity,
//         takeProfit,
//         stopLoss,
//         ethPrice,
//         "LONG"
//       );
//     } else if (isAbove70 && isEveningStar(lastThreeCandles)) {
//       await placeMarketOrder(
//         symbol,
//         leverage,
//         quantity,
//         takeProfit,
//         stopLoss,
//         ethPrice,
//         "SHORT"
//       );
//     } else {
//       console.log({
//         symbol,
//         interval,
//         rsi: lastThreeRSI,
//         entry: "Chưa có lệnh, giữ bình tĩnh, đợi nhé !!!",
//         time: new Date().toLocaleTimeString(),
//       });
//     }
//   } catch (err) {
//     console.log({
//       error: "An error occurred while fetching candlestick data",
//       details: err.message,
//     });
//   }
// }

// cron.schedule("5 0,15,30,45 * * * *", async () => {
//   await entry();
// });

// app.listen(port, () => {});
