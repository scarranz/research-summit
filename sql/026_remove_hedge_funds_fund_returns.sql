-- Remove Hedge Funds and Return Analysis features.
-- Run in the Supabase SQL Editor (San or Oscar only).

-- Return Analysis
DROP TABLE IF EXISTS benchmark_prices CASCADE;

-- Hedge Funds
DROP TABLE IF EXISTS investor_yearly_returns CASCADE;
DROP TABLE IF EXISTS investor_yearly_holdings CASCADE;
DROP TABLE IF EXISTS investor_letters CASCADE;
DROP TABLE IF EXISTS investor_meta CASCADE;
