import { describe, expect, it } from 'vitest';
import { extractIOCs, formatIOC } from '../ioc';

const values = (input: string) => extractIOCs(input).iocs;

describe('IOC extraction', () => {
  it.each([
    ['hxxps[://]example[.]com/a', 'url', 'https://example.com/a'],
    ['hxxps:[//]example.com/a', 'url', 'https://example.com/a'],
    ['example[dot]com', 'domain', 'example.com'],
    ['example(.)com', 'domain', 'example.com'],
    ['example(dot)com', 'domain', 'example.com'],
    ['user[@]host.example.com', 'email', 'user@host.example.com'],
    ['user(at)host.example.com', 'email', 'user@host.example.com'],
    ['hXXp://example[.]com/path', 'url', 'http://example.com/path'],
  ])('extracts and refangs %s', (input, type, cleanValue) => {
    const iocs = values(input);
    expect(iocs).toHaveLength(1);
    expect(iocs[0].type).toBe(type);
    expect(formatIOC(iocs[0].value, iocs[0].type, false)).toBe(cleanValue);
  });

  it('round trips extracted IOCs through defang formatting', () => {
    const input = 'https://example.com/a 192.0.2.7 user@example.com';
    const extracted = values(input);
    const cleanSet = (iocs: ReturnType<typeof values>) =>
      new Set(iocs.map(({ value, type }) => `${type}:${formatIOC(value, type, false).toLowerCase()}`));
    const defanged = extracted.map(({ value, type }) => formatIOC(value, type, true));
    expect(defanged).toEqual([
      'hxxps[://]example[.]com/a',
      'user[at]example[.]com',
      '192[.]0[.]2[.]7',
    ]);
    const extractedAgain = values(defanged.join(' '));

    expect(cleanSet(extractedAgain)).toEqual(cleanSet(extracted));
  });

  it('deduplicates clean and defanged spellings', () => {
    const result = extractIOCs('example.com example[.]com');
    expect(result.iocs.filter(({ type }) => type === 'domain')).toHaveLength(1);
    expect(result.duplicatesRemoved).toBe(1);
  });

  it.each([
    'https://example.com/a hxxps[://]example[.]com/a',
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
    const result = values('c2.bad-site.test and payload.example.com 999.1.1.1 config.js script.py run.sh notes.md data.json');
    expect(result.filter(({ type }) => type === 'domain').map(({ value }) => value)).toEqual([
      'c2.bad-site.test',
      'payload.example.com',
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
    const result = values('2001:db8::1 2001:db8:85a3::8a2e:370:7334 2001:db8::2:1 2001:0db8:0000:0000:0000:ff00:0042:8329 ::ffff:192.0.2.128 ::1');
    expect(result.filter(({ type }) => type === 'ipv6').map(({ value }) => value)).toEqual([
      '2001:db8::1',
      '2001:db8:85a3::8a2e:370:7334',
      '2001:db8::2:1',
      '2001:0db8:0000:0000:0000:ff00:0042:8329',
      '::ffff:192.0.2.128',
      '::1',
    ]);
  });

  it('rejects malformed IPv6 candidates and MAC-like colon groups', () => {
    expect(values('::1foo foo2001:db8::1 std::vector foo::bar 2001::85a3::1 1:2:3:4:5:6:7:8:9 :1:2:3:4:5:6:7:8 1:2:3:4:5:6:7:8: 12:34:56 00:11:22:33:44:55')).toEqual([]);
  });

  it('rejects IPv4-mapped IPv6 addresses with an invalid dotted quad', () => {
    expect(values('::ffff:999.0.2.128')).toEqual([]);
  });

  it('rejects title-case prose that resembles a domain', () => {
    expect(values('Mr.Smith Dr.Jones a.m.Then attack.Then Fig.Then')).toEqual([]);
  });

  it.each([
    ['EVIL.COM', 'EVIL.COM'],
    ['EVIL[.]COM', 'EVIL.COM'],
    ['Evil.Com', 'Evil.Com'],
    ['evil.COM', 'evil.COM'],
  ])('accepts uppercase domain IOC %s', (input, cleanValue) => {
    const iocs = values(input);
    expect(iocs).toHaveLength(1);
    expect(iocs[0].type).toBe('domain');
    expect(formatIOC(iocs[0].value, iocs[0].type, false)).toBe(cleanValue);
  });

  it.each(['a.', 'a[.]', 'a(dot)'])('does not backtrack excessively on a long dotted run %s', (token) => {
    const input = token.repeat(25_000);
    const start = performance.now();
    expect(values(input)).toEqual([]);
    expect(performance.now() - start).toBeLessThan(1_000);
  });

  it('rejects leading-zero IPv4 octets and common file extensions', () => {
    const result = values('01.2.3.4 1.02.3.4 1.2.3.04 package.ts app.tsx view.jsx style.css page.html readme.txt data.csv config.yml config.yaml package.lock app.log icon.png photo.jpg photo.jpeg image.svg archive.zip report.docx tool.exe brief.pdf');
    expect(result.some(({ type }) => type === 'ipv4' || type === 'domain')).toBe(false);
  });
});
