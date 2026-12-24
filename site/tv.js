// 在隔離的框架裡載入 TradingView 官方嵌入元件；只接受白名單上的元件
(function () {
  var a; try { a = JSON.parse(decodeURIComponent(location.hash.slice(1))); } catch (e) { return; }
  if (['symbol-info', 'ticker-tape'].indexOf(a.w) < 0) return;
  var s = document.createElement('script'); s.async = true; s.src = 'https://s3.tradingview.com/external-embedding/embed-widget-' + a.w + '.js'; s.textContent = JSON.stringify(a.o);
  document.querySelector('.tradingview-widget-container').appendChild(s);
})();
