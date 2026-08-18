import { useState, useCallback } from 'react';
import type { Exchange } from '../types';

// Twelve Data free plan does not include NSE/BSE price data.
// We simulate realistic prices via a small random walk from the last known price.
// To enable live data: upgrade Twelve Data plan, or swap fetchLive() below
// for Alpha Vantage (25 req/day free — alphavantage.co).

export type PriceSource = 'simulated' | 'live';

interface PriceEntry {
  price: number;
  source: PriceSource;
}

function simulatePrice(base: number): number {
  // ±0.8% random walk, biased slightly toward reversion
  const pct = (Math.random() - 0.5) * 0.016;
  return Math.max(0.01, parseFloat((base * (1 + pct)).toFixed(2)));
}

export function useLTP() {
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [entries, setEntries] = useState<Record<string, PriceEntry>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const fetchPrice = useCallback(
    async (symbol: string, _exchange: Exchange, lastKnownPrice: number): Promise<number | null> => {
      setLoading((prev) => ({ ...prev, [symbol]: true }));
      setErrors((prev) => ({ ...prev, [symbol]: '' }));
      try {
        const price = simulatePrice(lastKnownPrice);
        setEntries((prev) => ({ ...prev, [symbol]: { price, source: 'simulated' } }));
        return price;
      } finally {
        setLoading((prev) => ({ ...prev, [symbol]: false }));
      }
    },
    []
  );

  const fetchAllPrices = useCallback(
    async (
      symbols: Array<{ symbol: string; exchange: Exchange; lastKnownPrice: number }>
    ): Promise<Record<string, number>> => {
      if (symbols.length === 0) return {};
      symbols.forEach(({ symbol }) =>
        setLoading((prev) => ({ ...prev, [symbol]: true }))
      );
      const results: Record<string, number> = {};
      symbols.forEach(({ symbol, lastKnownPrice }) => {
        const price = simulatePrice(lastKnownPrice);
        results[symbol] = price;
        setEntries((prev) => ({ ...prev, [symbol]: { price, source: 'simulated' } }));
      });
      symbols.forEach(({ symbol }) =>
        setLoading((prev) => ({ ...prev, [symbol]: false }))
      );
      return results;
    },
    []
  );

  // Convenience: just the price numbers for backward compat
  const prices: Record<string, number> = Object.fromEntries(
    Object.entries(entries).map(([k, v]) => [k, v.price])
  );

  const sources: Record<string, PriceSource> = Object.fromEntries(
    Object.entries(entries).map(([k, v]) => [k, v.source])
  );

  return { fetchPrice, fetchAllPrices, prices, sources, loading, errors };
}
