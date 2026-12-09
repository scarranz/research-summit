-- Remove Hedge Funds and Return Analysis features.
-- Run in the Supabase SQL Editor (San or Oscar only).

-- Return Analysis (008_fund_returns.sql + 021_return_analysis.sql)
DROP TABLE IF EXISTS fund_daily_returns CASCADE;
DROP TABLE IF EXISTS portfolio_daily_returns CASCADE;
DROP TABLE IF EXISTS portfolios CASCADE;
DROP TABLE IF EXISTS benchmark_prices CASCADE;

-- Hedge Funds (014_investor_profiles.sql + 022_investor_meta.sql)
DROP TABLE IF EXISTS investor_yearly_returns CASCADE;
DROP TABLE IF EXISTS investor_yearly_holdings CASCADE;
DROP TABLE IF EXISTS investor_letters CASCADE;
DROP TABLE IF EXISTS investor_meta CASCADE;
