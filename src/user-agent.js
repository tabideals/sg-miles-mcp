// User-Agent for upstream requests to tabideals.com, e.g.
//   sg-miles-mcp/0.1.0 claude-code/2.1.0 (+https://tabideals.com)
// The client segment comes from the MCP initialize handshake (clientInfo).
// It is client-supplied, so it is sanitized to a safe token charset and
// truncated before it ever reaches a header. Absent/unusable clientInfo
// yields the package segment only.
const PACKAGE_SEGMENT = "sg-miles-mcp/0.1.0";
const COMMENT = "(+https://tabideals.com)";

export function sanitizeToken(value, maxLength) {
  if (typeof value !== "string") return "";
  return value.replace(/[^A-Za-z0-9._-]/g, "").slice(0, maxLength);
}

export function buildUserAgent(clientInfo) {
  const name = sanitizeToken(clientInfo?.name, 64);
  if (!name) return `${PACKAGE_SEGMENT} ${COMMENT}`;
  const version = sanitizeToken(clientInfo?.version, 32);
  const client = version ? `${name}/${version}` : name;
  return `${PACKAGE_SEGMENT} ${client} ${COMMENT}`;
}
