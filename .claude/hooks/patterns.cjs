// Shared guard patterns for the Claude Code hooks (.claude/hooks/guard.cjs) and the git pre-commit hook (.githooks/pre-commit).
// The repo is public and read-only: no secrets, no keypairs, no transaction signing or sending.
// Each pattern is written so that its own source text does not match it.

/** Secret values in any file or commit. */
const SECRETS = [
  [/api[-_]?key=[A-Za-z0-9-]{16,}/i, "an API key in a URL (e.g. an RPC URL with ?api-key=…)"],
  [/sk-ant-[A-Za-z0-9_-]{20,}/, "an Anthropic API key"],
  [/gh[pousr]_[A-Za-z0-9]{30,}/, "a GitHub token"],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "a PEM private key"],
  [/^\s*\[\s*(\d{1,3}\s*,\s*){63}\d{1,3}\s*\]\s*$/m, "a Solana keypair (64-number array)"],
];

/** Transaction signing/sending or key handling, checked in code under src/ only. */
const SIGNING = /\b(sendTransaction|sendRawTransaction|signTransaction|signAllTransactions|sendAndConfirm\w*|signTransactionMessage\w*|partiallySignTransaction\w*|createKeyPairSigner\w*|generateKeyPairSigner|createSignerFromKeypair|fromSecretKey|secretKey)\b|\bKeypair\s*\.\s*(generate|fromSeed|fromSecretKey)\b/;

/** File names that must never be written or committed. */
const FORBIDDEN_FILE = /(^|\/)(\.env(\.(?!example$|sample$|template$)[\w.-]+)?|[^/]*keypair[^/]*\.json|id\.json|[^/]*\.(pem|key))$/i;

/** Returns the first problem found in `text`, or null. */
function findSecret(text) {
  for (const [re, what] of SECRETS) if (re.test(text)) return what;
  return null;
}

module.exports = { SECRETS, SIGNING, FORBIDDEN_FILE, findSecret };
