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
    const iocs = values(input);
    expect(iocs).toHaveLength(1);
    const [ioc] = iocs;
    expect(ioc?.type).toBe(type);
    expect(formatIOC(ioc!.value, ioc!.type, false)).toBe(cleanValue);
  });

  it('round trips extracted IOCs through defang formatting', () => {
    const input = 'https://evil.example.com/a 192.0.2.7 user@example.com';
    const extracted = values(input);
    const cleanSet = (iocs: ReturnType<typeof values>) =>
      new Set(iocs.map(({ value, type }) => `${type}:${formatIOC(value, type, false).toLowerCase()}`));
    const defanged = extracted.map(({ value, type }) => formatIOC(value, type, true));
    expect(defanged).toEqual([
      'hxxps[://]evil[.]example[.]com/a',
      'user[at]example[.]com',
      '192[.]0[.]2[.]7',
    ]);
    const extractedAgain = values(defanged.join(' '));

    expect(cleanSet(extractedAgain)).toEqual(cleanSet(extracted));
  });

  it('deduplicates clean and defanged spellings', () => {
    const result = extractIOCs('evil.example.com evil[.]example[.]com');
    expect(result.iocs.filter(({ type }) => type === 'domain')).toHaveLength(1);
    expect(result.duplicatesRemoved).toBe(1);
  });

  it.each([
    'https://evil.example.com/a hxxps[://]evil[.]example[.]com/a',
    'user@example.com user[@]example.com',
  ])('does not extract lower-priority domains from duplicate %s', (input) => {
    const result = values(input);
    expect(result).toHaveLength(1);
    expect(result[0].type).toMatch(/^(url|email)$/);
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

  it('extracts complete compressed, full, and IPv4-mapped IPv6 addresses', () => {
    const result = values('2001:db8::1 2001:0db8:0000:0000:0000:ff00:0042:8329 ::ffff:192.0.2.128 ::1');
    expect(result.filter(({ type }) => type === 'ipv6').map(({ value }) => value)).toEqual([
      '2001:db8::1',
      '2001:0db8:0000:0000:0000:ff00:0042:8329',
      '::ffff:192.0.2.128',
      '::1',
    ]);
  });

  it('rejects title-case prose that resembles a domain', () => {
    expect(values('Mr.Smith Dr.Jones a.m.Then attack.Then Fig.Then')).toEqual([]);
  });

  it('does not backtrack excessively on a long dotted run', () => {
    const input = 'a.'.repeat(100_000);
    const start = performance.now();
    expect(values(input)).toEqual([]);
    expect(performance.now() - start).toBeLessThan(500);
  });

  it('rejects leading-zero IPv4 octets and common file extensions', () => {
    const result = values('01.2.3.4 1.02.3.4 1.2.3.04 package.ts app.tsx view.jsx style.css page.html readme.txt data.csv config.yml config.yaml package.lock app.log icon.png photo.jpg photo.jpeg image.svg archive.zip report.docx tool.exe brief.pdf');
    expect(result.some(({ type }) => type === 'ipv4' || type === 'domain')).toBe(false);
  });
});
