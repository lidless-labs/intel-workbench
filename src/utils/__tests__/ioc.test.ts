import { describe, expect, it } from 'vitest';
import { extractIOCs, formatIOC } from '../ioc';

const values = (input: string) => extractIOCs(input).iocs;

describe('IOC extraction', () => {
  it.each([
    ['hxxps[://]evil[.]com/a', 'url', 'https://evil.com/a'],
    ['evil[dot]com', 'domain', 'evil.com'],
    ['evil(.)com', 'domain', 'evil.com'],
    ['evil(dot)com', 'domain', 'evil.com'],
    ['user[@]host.example.com', 'email', 'user@host.example.com'],
    ['user(at)host.example.com', 'email', 'user@host.example.com'],
    ['hXXp://evil[.]com/path', 'url', 'http://evil.com/path'],
  ])('extracts and refangs %s', (input, type, cleanValue) => {
    const [ioc] = values(input);
    expect(ioc?.type).toBe(type);
    expect(formatIOC(ioc!.value, ioc!.type, false)).toBe(cleanValue);
  });

  it('round trips extracted IOCs through defang formatting', () => {
    const input = 'https://evil.example.com/a 192.0.2.7 user@example.com';
    const extracted = values(input);
    const cleanSet = (iocs: ReturnType<typeof values>) =>
      new Set(iocs.map(({ value, type }) => `${type}:${formatIOC(value, type, false).toLowerCase()}`));
    const defanged = extracted.map(({ value, type }) => formatIOC(value, type, true));
    const extractedAgain = values(defanged.join(' '));

    expect(cleanSet(extractedAgain)).toEqual(cleanSet(extracted));
  });

  it('deduplicates clean and defanged spellings', () => {
    const result = extractIOCs('evil.example.com evil[.]example[.]com');
    expect(result.iocs.filter(({ type }) => type === 'domain')).toHaveLength(1);
    expect(result.duplicatesRemoved).toBe(1);
  });

  it('prefers longer hashes and extracts CVEs', () => {
    const sha256 = 'a'.repeat(64);
    const result = values(`${sha256} CVE-2024-12345`);
    expect(result).toEqual(expect.arrayContaining([
      expect.objectContaining({ type: 'sha256', value: sha256 }),
      expect.objectContaining({ type: 'cve', value: 'CVE-2024-12345' }),
    ]));
    expect(result.some(({ type }) => type === 'sha1' || type === 'md5')).toBe(false);
  });

  it('accepts generic TLDs and rejects invalid IPv4 and file-extension false positives', () => {
    const result = values('c2.bad-site.su and payload.cloud 999.1.1.1 config.js script.py run.sh notes.md data.json');
    expect(result.filter(({ type }) => type === 'domain').map(({ value }) => value)).toEqual([
      'c2.bad-site.su',
      'payload.cloud',
    ]);
    expect(result.some(({ type }) => type === 'ipv4')).toBe(false);
  });

  it('does not refang hxxp inside a hostname', () => {
    expect(formatIOC('hxxp.example.com', 'domain', false)).toBe('hxxp.example.com');
    expect(values('hxxp.example.com')).toEqual([
      expect.objectContaining({ type: 'domain', value: 'hxxp.example.com' }),
    ]);
  });
});
