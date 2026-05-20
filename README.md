# XAUUSD Auto MT5 Bridge V6 — Live Control

This is the cleaned auto-execution version.

## What it does
- Uses your existing Netlify + Supabase bridge.
- Dashboard has Auto ON/OFF control.
- Dashboard has RR selector from 0.5R to 1.1R.
- Test BUY / SELL ideas do not ask for a token/password.
- MT5 EA reads the dashboard setting.
- If Auto is ON, the EA places the trade automatically.
- Entry is based on the live MT5 broker Bid/Ask at the moment of execution.
- SL/TP are recalculated from live MT5 price.
- One active bridge position max by default.
- Fixed lot defaults to 0.01.

## Supabase
Run `supabase/schema.sql` once in Supabase SQL Editor.

## Netlify
Deploy the full ZIP to Netlify.

Required variables:
- SUPABASE_URL
- SUPABASE_ANON_KEY
- SUPABASE_SERVICE_ROLE_KEY
- BRIDGE_API_KEY = 020921
- BRIDGE_API_TOKEN = 020921
- TWELVEDATA_API_KEY
- APP_TIMEZONE = Europe/London

## MT5
Use only:
`mt5/AutoBridgeEA.mq5`

Do not use SemiAutoBridgeEA.

Steps:
1. Copy `AutoBridgeEA.mq5` into MT5 `MQL5/Experts`.
2. Double-click it to open in MetaEditor.
3. Compile.
4. Confirm 0 errors, 0 warnings.
5. Back in MT5, right-click Expert Advisors → Refresh.
6. Drag `AutoBridgeEA` onto XAUUSD chart.
7. Tick Allow Algo Trading.
8. Make sure Algo Trading is green.
9. In MT5 Tools → Options → Expert Advisors, allow WebRequest for:
   `https://xauusdsemiautomt5bridge.netlify.app`

The default EA already contains:
- BridgeBaseUrl = https://xauusdsemiautomt5bridge.netlify.app
- BridgeApiToken = 020921
