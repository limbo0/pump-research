#!/usr/bin/env bash
# Tests for the guard hook (.claude/hooks/guard.cjs). Run after changing patterns.cjs or guard.cjs:  bash .claude/hooks/test.sh
# Each case pipes a synthetic tool call into the guard and checks allow/deny. Exits 1 if any case fails.
set -u
cd "$(dirname "$0")/../.." || exit 1
export CLAUDE_PROJECT_DIR=$PWD
# A fake keyed RPC URL, assembled at run time so this file itself never contains one (the guard and pre-commit would block it).
FAKE_KEY_URL="https://mainnet.helius-rpc.com/?api""-key=0123456789abcdef0123"
fails=0
t() { local want="$1" payload="$2" got
  got=$( [ -n "$(printf '%s' "$payload" | node .claude/hooks/guard.cjs)" ] && echo deny || echo allow )
  if [ "$got" != "$want" ]; then fails=$((fails + 1)); echo "FAIL want=$want got=$got: $(printf '%s' "$payload" | jq -c .tool_input | cut -c1-120)"; fi; }
b() { t "$1" "$(jq -cn --arg c "$2" '{tool_name:"Bash",tool_input:{command:$c}}')"; }
w() { t "$1" "$(jq -cn --arg f "$PWD/$2" --arg s "$3" '{tool_name:"Edit",tool_input:{file_path:$f,new_string:$s}}')"; }

# Bash: secrets and environment
b deny  'echo $SOLANA_RPC_URL'
b deny  'echo "${SOLANA_WS_URL}"'
b deny  'curl -s "${SOLANA_RPC_URL:-x}"'
b deny  'echo $SOLANA_RPC_URL_2'
b deny  'echo "${SOLANA_RPC_URL_3}"'
b deny  'printenv SOLANA_RPC_URL_2'
b deny  'node -e "console.log(process.env.SOLANA_RPC_URL_2)"'
b allow 'echo "second endpoint: ${SOLANA_RPC_URL_2:+set}"'
b deny  'echo $ALCHEMY_ADMIN_KEY'
b deny  'echo "${HELIUS_PROJECT_ID}"'
b allow 'echo "alchemy admin: ${ALCHEMY_ADMIN_KEY:+set}"'
b allow 'echo "${SOLANA_RPC_URL:+set} ${SOLANA_RPC_URL_2:+set}"'
b allow 'echo "key set: ${ANTHROPIC_API_KEY:+yes}"'
b deny  'printenv'
b deny  'printenv ANTHROPIC_API_KEY'
b allow 'printenv PATH'
b deny  'env | grep KEY'
b allow 'env -u ANTHROPIC_API_KEY npx tsx src/x.ts'
b deny  'set'
b allow 'set -euo pipefail; echo hi'
b deny  'cat .env'
b deny  'source .env.local && npm run collect'
b allow 'cp .env.example /tmp/x'
b allow 'ls ~/.envrc'
b deny  'node -e "console.log(process.env.SOLANA_RPC_URL)"'
b allow 'node -e "console.log(hostOf(rpcUrl()))"'
b deny  "curl \"$FAKE_KEY_URL\""
b allow 'npm run backtest -- data/20261129-0540.json.gz --no-report'
b allow 'git status --short'
# Write/Edit: signing code, secrets, forbidden files
w deny  src/x.ts 'const sig = await conn.sendTransaction(tx);'
w deny  src/x.ts 'const kp = Keypair.generate();'
w allow docs/x.md 'we never call sendTransaction here'
w allow src/x.ts '// Never signs or sends anything.'
w deny  docs/x.md "RPC: $FAKE_KEY_URL"
w allow src/rpc.ts 'not a bare API key (e.g. https://mainnet.helius-rpc.com/?api-key=<key>)'
w deny  wallet-keypair.json '[]'
w deny  .env 'X=1'
w allow .env.example 'SOLANA_RPC_URL='
w deny  notes.txt "[$(seq -s, 1 64)]"
w allow .claude/hooks/patterns.cjs "$(cat .claude/hooks/patterns.cjs)"
w allow .claude/hooks/test.sh "$(cat .claude/hooks/test.sh)"
# The current code must not trip the guard (no false positives)
for f in src/*.ts src/strategies/*.ts; do w allow "$f" "$(cat "$f")"; done
# Bad input never blocks a tool
[ -z "$(printf 'not json' | node .claude/hooks/guard.cjs)" ] || { fails=$((fails + 1)); echo "FAIL malformed input produced output"; }

[ "$fails" -eq 0 ] && echo "guard: all cases pass" || { echo "guard: $fails case(s) failed"; exit 1; }
