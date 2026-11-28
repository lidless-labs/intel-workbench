export type IOCType = 'ipv4' | 'ipv6' | 'domain' | 'url' | 'email' | 'md5' | 'sha1' | 'sha256' | 'cve';

export interface ExtractedIOC {
  value: string;
  type: IOCType;
  selected: boolean;
}

const DEFANGED_DOT = /(?:\[\.\]|\[dot\]|\(\.\)|\(dot\))/gi;

export function refang(value: string): string {
  return value
    .replace(/^hxxps?(?::|\[:\]|\[:\/\/\])/i, (scheme) => scheme.toLowerCase().replace('hxxp', 'http'))
    .replace(/\[\s*:\/\/\s*\]/g, '://')
    .replace(/\[:\]/g, ':')
    .replace(/\[\/\]/g, '/')
    .replace(DEFANGED_DOT, '.')
    .replace(/\[@\]|\[at\]|\(at\)/gi, '@');
}

export function defangValue(value: string, type: IOCType): string {
  switch (type) {
    case 'ipv4':
    case 'domain':
      return value.replace(/\./g, '[.]');
    case 'url':
      return value.replace(/^https?/i, (scheme) => scheme.toLowerCase().replace('http', 'hxxp')).replace(/:\/\//, '[://]').replace(/\./g, '[.]');
    case 'email':
      return value.replace(/@/g, '[at]').replace(/\./g, '[.]');
    default:
      return value;
  }
}

export function formatIOC(value: string, type: IOCType, isDefanged: boolean): string {
  const clean = refang(value);
  return isDefanged ? defangValue(clean, type) : clean;
}

const DOT = String.raw`(?:\.|\[\.\]|\[dot\]|\(\.\)|\(dot\))`;
const LABEL = String.raw`[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?`;
const DENIED_TLDS = new Set([
  'js', 'py', 'sh', 'md', 'json', 'ts', 'tsx', 'jsx', 'css', 'html', 'txt', 'csv', 'yml', 'yaml',
  'lock', 'log', 'png', 'jpg', 'jpeg', 'svg', 'zip', 'docx', 'exe', 'pdf',
]);

const PATTERNS: { type: IOCType; regex: RegExp }[] = [
  {
    type: 'url',
    regex: /(?:hxxps?|https?)(?::\/\/|:\[\/\/\]|\[:\/\/\]|\[:\]\/\/)(?:\/|\[\/\])?[^\s<>"']+/gi,
  },
  {
    type: 'email',
    regex: new RegExp(`[a-zA-Z0-9._%+\\-]{1,64}(?:@|\\[@\\]|\\[at\\]|\\(at\\))[a-zA-Z0-9-]+(?:${DOT}[a-zA-Z0-9-]+)*${DOT}[a-zA-Z]{2,24}`, 'gi'),
  },
  { type: 'cve', regex: /\bCVE-\d{4}-\d{4,}\b/gi },
  { type: 'sha256', regex: /\b[a-fA-F0-9]{64}\b/g },
  { type: 'sha1', regex: /\b[a-fA-F0-9]{40}\b/g },
  { type: 'md5', regex: /\b[a-fA-F0-9]{32}\b/g },
  {
    type: 'ipv6',
    regex: /(?:(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|(?:[0-9a-fA-F]{1,4}:){1,7}:|(?:[0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|::(?:[fF]{4}:)?(?:\d{1,3}\.){3}\d{1,3}|::(?:[0-9a-fA-F]{1,4})?)(?![0-9a-fA-F:])/g,
  },
  { type: 'ipv4', regex: /\b\d{1,3}(?:\[\.\]|\[dot\]|\(\.\)|\(dot\)|\.)\d{1,3}(?:\[\.\]|\[dot\]|\(\.\)|\(dot\)|\.)\d{1,3}(?:\[\.\]|\[dot\]|\(\.\)|\(dot\)|\.)\d{1,3}\b/gi },
  { type: 'domain', regex: new RegExp(`(?<![\\w.\\-])(?:${LABEL}${DOT})+([a-zA-Z]{2,24})\\b`, 'gi') },
];

function isValidCandidate(type: IOCType, value: string): boolean {
  const clean = refang(value);
  if (type === 'ipv4') {
    const octets = clean.split('.');
    return octets.length === 4 && octets.every((octet) =>
      Number(octet) >= 0 && Number(octet) <= 255 && !(octet.length > 1 && octet.startsWith('0'))
    );
  }
  if (type === 'domain') {
    const labels = clean.split('.');
    const tld = labels[labels.length - 1] ?? '';
    return tld === tld.toLowerCase() && !DENIED_TLDS.has(tld.toLowerCase());
  }
  return true;
}

export function extractIOCs(input: string): { iocs: ExtractedIOC[]; duplicatesRemoved: number } {
  const seen = new Set<string>();
  const results: ExtractedIOC[] = [];
  let duplicatesRemoved = 0;
  const claimed = new Set<number>();

  for (const { type, regex } of PATTERNS) {
    regex.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(input)) !== null) {
      const start = match.index;
      const end = start + match[0].length;
      let overlaps = false;
      for (let i = start; i < end; i++) {
        if (claimed.has(i)) {
          overlaps = true;
          break;
        }
      }
      if (overlaps) continue;

      let raw = match[0].replace(/[),.;!?]+$/g, '');
      if (!raw) continue;
      const normalized = refang(raw).toLowerCase();
      if (!isValidCandidate(type, raw)) continue;
      for (let i = start; i < start + raw.length; i++) claimed.add(i);
      const key = `${type}:${normalized}`;
      if (seen.has(key)) {
        duplicatesRemoved++;
        continue;
      }
      seen.add(key);
      results.push({ value: raw, type, selected: false });
    }
  }

  return { iocs: results, duplicatesRemoved };
}
