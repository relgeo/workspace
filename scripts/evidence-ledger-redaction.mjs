const credentialPatterns = [
  /-----BEGIN (?:(?:RSA|EC|OPENSSH|DSA) )?PRIVATE KEY-----/,
  /\bgh[pousr]_[A-Za-z0-9]{20,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
  /\bnpm_[A-Za-z0-9]{20,}\b/,
  /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/,
  /\bglpat-[A-Za-z0-9_-]{20,}\b/,
  /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/,
  /\bAIza[A-Za-z0-9_-]{30,}\b/,
  /\bBearer\s+[A-Za-z0-9._~+/-]{20,}={0,2}/i,
  /[?&](?:access_token|api_key|apikey|client_secret|password|private_key|secret|token)=([^&#\s]{8,})/i,
  /:\/\/[^/\s:@]+:[^/\s@]+@/,
];

export function findCredentialLikeText(value, path = "record") {
  if (typeof value === "string" && credentialPatterns.some((pattern) => pattern.test(value))) {
    return path;
  }
  if (Array.isArray(value)) {
    for (const [index, item] of value.entries()) {
      const found = findCredentialLikeText(item, `${path}[${index}]`);
      if (found) return found;
    }
  } else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      const found = findCredentialLikeText(item, `${path}.${key}`);
      if (found) return found;
    }
  }
  return null;
}
