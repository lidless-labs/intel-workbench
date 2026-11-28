import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { extractIOCs } from '../utils/ioc';
import type { ExtractedIOC, IOCType } from '../utils/ioc';

export type { ExtractedIOC, IOCType } from '../utils/ioc';

interface IOCStore {
  rawInput: string;
  iocs: ExtractedIOC[];
  defanged: boolean;
  duplicatesRemoved: number;

  setRawInput: (input: string) => void;
  extract: () => void;
  toggleDefang: () => void;
  toggleSelect: (index: number) => void;
  selectAll: () => void;
  deselectAll: () => void;
  clear: () => void;
}

const IOC_TYPE_LABELS: Record<IOCType, string> = {
  ipv4: 'IPv4',
  ipv6: 'IPv6',
  domain: 'Domain',
  url: 'URL',
  email: 'Email',
  md5: 'MD5',
  sha1: 'SHA1',
  sha256: 'SHA256',
  cve: 'CVE',
};

export function getIOCTypeLabel(type: IOCType): string {
  return IOC_TYPE_LABELS[type];
}

export { formatIOC } from '../utils/ioc';

export const useIOCStore = create<IOCStore>()(
  persist(
    (set, get) => ({
      rawInput: '',
      iocs: [],
      defanged: false,
      duplicatesRemoved: 0,

      setRawInput: (input: string) => {
        set({ rawInput: input });
      },

      extract: () => {
        const { rawInput } = get();
        const { iocs, duplicatesRemoved } = extractIOCs(rawInput);
        set({ iocs, duplicatesRemoved });
      },

      toggleDefang: () => {
        set((state) => ({ defanged: !state.defanged }));
      },

      toggleSelect: (index: number) => {
        set((state) => ({
          iocs: state.iocs.map((ioc, i) =>
            i === index ? { ...ioc, selected: !ioc.selected } : ioc
          ),
        }));
      },

      selectAll: () => {
        set((state) => ({
          iocs: state.iocs.map((ioc) => ({ ...ioc, selected: true })),
        }));
      },

      deselectAll: () => {
        set((state) => ({
          iocs: state.iocs.map((ioc) => ({ ...ioc, selected: false })),
        }));
      },

      clear: () => {
        set({ rawInput: '', iocs: [], duplicatesRemoved: 0 });
      },
    }),
    {
      name: 'intel-workbench-ioc',
    }
  )
);
