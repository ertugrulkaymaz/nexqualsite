// Nexqual API Proxy — Cloudflare Worker
// Deploy at: workers.cloudflare.com
// Set these in Worker Settings → Variables & Secrets (or hardcode for quick start):

const FINNHUB_KEY = 'd72laapr01qlfd9nlhugd72laapr01qlfd9nlhv0';
const NEWS_KEY    = '61b3530daeee44ef926f3a49ee68dbce';
const ALP_KEY     = 'PKTZLYQGQNHVFIWDOHLGVKVEMX';
const ALP_SEC     = 'GepT5QwFEnaBky8Egk5BJAwd8CQDL66xQDN1EigqKiFR';

const CORS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json',
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: CORS });
}

function err(msg, status = 500) {
  return new Response(JSON.stringify({ error: msg }), { status, headers: CORS });
}

export default {
  async fetch(request) {
    // Preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS });
    }

    const url      = new URL(request.url);
    const path     = url.pathname.replace(/^\//, ''); // strip leading slash
    const segments = path.split('/');
    const route    = segments[0];

    // ── /stock/SYM ── Alpaca snapshot (price, chg, vol)
    if (route === 'stock' && segments[1]) {
      const sym = segments[1].toUpperCase();
      try {
        const r = await fetch(
          `https://data.alpaca.markets/v2/stocks/${sym}/snapshot`,
          { headers: { 'APCA-API-KEY-ID': ALP_KEY, 'APCA-API-SECRET-KEY': ALP_SEC } }
        );
        if (!r.ok) throw new Error(r.status);
        const d   = await r.json();
        const dp  = d.dailyBar || {};
        const prev = d.prevDailyBar || {};
        const price = d.latestTrade?.p || d.latestQuote?.ap || dp.c || 0;
        const prevClose = prev.c || price;
        return json({
          price,
          chg:  prevClose ? ((price - prevClose) / prevClose * 100) : 0,
          high: dp.h || price,
          low:  dp.l || price,
          open: dp.o || price,
          vol:  dp.v || 0,
        });
      } catch(e) {
        // Alpaca failed — try Finnhub quote as fallback
        try {
          const r2 = await fetch(`https://finnhub.io/api/v1/quote?symbol=${sym}&token=${FINNHUB_KEY}`);
          const d2 = await r2.json();
          return json({ price: d2.c, chg: d2.dp || 0, high: d2.h, low: d2.l, open: d2.o, vol: 0 });
        } catch(e2) { return err('price fetch failed'); }
      }
    }

    // ── /sparkline/SYM ── Yahoo Finance 10-day daily closes
    if (route === 'sparkline' && segments[1]) {
      const sym = segments[1].toUpperCase();
      try {
        const r = await fetch(
          `https://query1.finance.yahoo.com/v8/finance/chart/${sym}?interval=1d&range=14d`,
          { headers: { 'User-Agent': 'Mozilla/5.0' } }
        );
        if (!r.ok) throw new Error(r.status);
        const d      = await r.json();
        const closes = d.chart?.result?.[0]?.indicators?.quote?.[0]?.close || [];
        const valid  = closes.filter(c => c != null).slice(-10);
        return json({ closes: valid, sym });
      } catch(e) { return json({ closes: [], sym }); }
    }

    // ── /snapshots?symbols=A,B,C ── Alpaca batch snapshot
    if (route === 'snapshots') {
      const symbols = url.searchParams.get('symbols') || '';
      try {
        const r = await fetch(
          `https://data.alpaca.markets/v2/stocks/snapshots?symbols=${symbols}`,
          { headers: { 'APCA-API-KEY-ID': ALP_KEY, 'APCA-API-SECRET-KEY': ALP_SEC } }
        );
        if (!r.ok) throw new Error(r.status);
        const data   = await r.json();
        const result = {};
        Object.entries(data).forEach(([sym, snap]) => {
          const dp   = snap.dailyBar || snap.latestTrade || {};
          const prev = snap.prevDailyBar || {};
          const price = snap.latestTrade?.p || snap.latestQuote?.ap || dp.c || 0;
          const prevClose = prev.c || price;
          result[sym] = {
            price,
            chg:  prevClose ? ((price - prevClose) / prevClose * 100) : 0,
            high: dp.h || price,
            low:  dp.l || price,
            open: dp.o || price,
            vol:  dp.v || 0,
          };
        });
        return json(result);
      } catch(e) { return err('snapshots failed'); }
    }

    // ── /crypto ── CoinGecko top crypto prices
    if (route === 'crypto') {
      try {
        const ids = 'bitcoin,ethereum,solana,binancecoin,ripple,dogecoin,cardano,avalanche-2,matic-network,polkadot';
        const r   = await fetch(
          `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`
        );
        const d   = await r.json();
        return json(d);
      } catch(e) { return err('crypto fetch failed'); }
    }

    // ── /news?q=QUERY ── NewsAPI headlines or Finnhub fallback
    if (route === 'news') {
      const q    = url.searchParams.get('q') || 'finance';
      const type = q === 'finance' ? 'top-headlines' : 'everything';
      const param = q === 'finance'
        ? `category=business&language=en&pageSize=6`
        : `q=${encodeURIComponent(q)}&language=en&sortBy=publishedAt&pageSize=15`;
      try {
        const r = await fetch(`https://newsapi.org/v2/${type}?${param}&apiKey=${NEWS_KEY}`);
        const d = await r.json();
        if (d.articles?.length) return json(d.articles);
        throw new Error('no articles');
      } catch(e) {
        // Finnhub news fallback
        try {
          const r2 = await fetch(`https://finnhub.io/api/v1/news?category=general&token=${FINNHUB_KEY}`);
          const d2 = await r2.json();
          return json(d2.slice(0, 15));
        } catch(e2) { return json([]); }
      }
    }

    // ── /symbols ── Finnhub US stock symbol list
    if (route === 'symbols') {
      try {
        const r = await fetch(`https://finnhub.io/api/v1/stock/symbol?exchange=US&token=${FINNHUB_KEY}`);
        const d = await r.json();
        const filtered = d
          .filter(s => s.type === 'Common Stock' || s.type === 'ETP' || s.type === 'ETF' || !s.type)
          .filter(s => s.symbol && !s.symbol.includes('.') && s.symbol.length <= 5)
          .map(s => ({ sym: s.symbol, name: s.description || s.symbol, type: s.type === 'ETP' || s.type === 'ETF' ? 'etf' : 'stock' }));
        return json(filtered);
      } catch(e) { return json([]); }
    }

    // ── /quote/SYM ── Finnhub quote
    if (route === 'quote' && segments[1]) {
      const sym = segments[1].toUpperCase();
      try {
        const r = await fetch(`https://finnhub.io/api/v1/quote?symbol=${sym}&token=${FINNHUB_KEY}`);
        const d = await r.json();
        return json({ price: d.c, chg: d.dp || 0, high: d.h, low: d.l, open: d.o, prevClose: d.pc });
      } catch(e) { return err('quote failed'); }
    }

    // ── /metric/SYM ── Finnhub stock metric
    if (route === 'metric' && segments[1]) {
      const sym = segments[1].toUpperCase();
      try {
        const r = await fetch(`https://finnhub.io/api/v1/stock/metric?symbol=${sym}&metric=all&token=${FINNHUB_KEY}`);
        const d = await r.json();
        return json(d);
      } catch(e) { return err('metric failed'); }
    }

    // ── /earnings/SYM ── Finnhub earnings calendar
    if (route === 'earnings' && segments[1]) {
      const sym  = segments[1].toUpperCase();
      const from = url.searchParams.get('from') || new Date().toISOString().slice(0,10);
      const to   = url.searchParams.get('to')   || new Date(Date.now() + 45*86400000).toISOString().slice(0,10);
      try {
        const r = await fetch(`https://finnhub.io/api/v1/calendar/earnings?symbol=${sym}&from=${from}&to=${to}&token=${FINNHUB_KEY}`);
        const d = await r.json();
        return json(d);
      } catch(e) { return err('earnings failed'); }
    }

    // ── /company-news/SYM ── Finnhub company news
    if (route === 'company-news' && segments[1]) {
      const sym  = segments[1].toUpperCase();
      const from = url.searchParams.get('from') || new Date(Date.now() - 3*86400000).toISOString().slice(0,10);
      const to   = url.searchParams.get('to')   || new Date().toISOString().slice(0,10);
      try {
        const r = await fetch(`https://finnhub.io/api/v1/company-news?symbol=${sym}&from=${from}&to=${to}&token=${FINNHUB_KEY}`);
        const d = await r.json();
        return json(d);
      } catch(e) { return json([]); }
    }

    // ── /price/SYM ── Yahoo Finance real-time quote (replaces Alpaca)
    if (route === 'price' && segments[1]) {
      const sym = segments[1].toUpperCase();
      try {
        const r = await fetch(
          `https://query1.finance.yahoo.com/v8/finance/chart/${sym}?interval=1m&range=1d`,
          { headers: { 'User-Agent': 'Mozilla/5.0' } }
        );
        if (!r.ok) throw new Error(r.status);
        const d      = await r.json();
        const meta   = d.chart?.result?.[0]?.meta;
        if (!meta) throw new Error('no meta');
        const price    = meta.regularMarketPrice || meta.previousClose || 0;
        const prevClose = meta.previousClose || price;
        const chg      = prevClose ? ((price - prevClose) / prevClose * 100) : 0;
        return json({
          price,
          chg,
          high:    meta.regularMarketDayHigh  || price,
          low:     meta.regularMarketDayLow   || price,
          open:    meta.regularMarketOpen     || price,
          vol:     meta.regularMarketVolume   || 0,
          mktcap:  meta.marketCap             || 0,
          prevClose,
          sym,
        });
      } catch(e) {
        // Fallback to Finnhub quote
        try {
          const r2 = await fetch(`https://finnhub.io/api/v1/quote?symbol=${sym}&token=${FINNHUB_KEY}`);
          const d2 = await r2.json();
          return json({ price: d2.c, chg: d2.dp || 0, high: d2.h, low: d2.l, open: d2.o, prevClose: d2.pc, vol: 0, sym });
        } catch(e2) { return err('price fetch failed'); }
      }
    }


    // ── /verify-portfolio ── Read-only broker verification
    if (route === 'verify-portfolio' && request.method === 'POST') {
      try {
        const body = await request.json();
        const { broker, key, secret } = body;
        if (!broker || !key) return err('broker and key required', 400);

        let tickers = [];

        if (broker === 'alpaca') {
          // Try paper API first, then live
          for (const base of ['https://paper-api.alpaca.markets', 'https://api.alpaca.markets']) {
            const r = await fetch(base + '/v2/positions', {
              headers: {
                'APCA-API-KEY-ID': key,
                'APCA-API-SECRET-KEY': secret || '',
              }
            });
            if (r.ok) {
              const positions = await r.json();
              tickers = (positions || []).map(p => p.symbol).filter(Boolean);
              break;
            }
          }
          if (!tickers.length) return err('Invalid Alpaca credentials or no positions', 401);
        } else if (broker === 'manual') {
          return json({ verified: true, broker: 'manual', tickers: [], message: 'Self-reported' });
        } else {
          return err('Unsupported broker. Supported: alpaca, manual', 400);
        }

        return json({
          verified: true,
          broker,
          tickers: [...new Set(tickers)].slice(0, 100),
          count: tickers.length,
        });
      } catch(e) {
        return err('Verification failed: ' + (e.message || 'unknown'), 500);
      }
    }

    // 404
    return err(`Unknown route: ${path}`, 404);
  }
};
// Note: /quote/SYM already handled above via Finnhub
// Yahoo quote is handled via /sparkline which returns closes[] - last value is current price
