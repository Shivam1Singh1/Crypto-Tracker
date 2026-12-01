import { createContext } from 'react';

// Context definition and the values shared alongside it.
export const CoinContext = createContext(null);

// Currencies the navbar offers, keyed by CoinGecko's currency code.
export const CURRENCIES = {
  usd: { name: 'usd', symbol: '$', label: 'USD' },
  eur: { name: 'eur', symbol: '€', label: 'EUR' },
  inr: { name: 'inr', symbol: '₹', label: 'INR' },
};

// Currency used when nothing has been stored yet.
export const DEFAULT_CURRENCY = CURRENCIES.usd;
