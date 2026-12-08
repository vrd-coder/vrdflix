export const PLAYER_SERVERS = [
  'Scarlet',
  'Aurora',
  'Titan',
  'Orbit',
  'Ember',
  'Flux',
  'Eclipse',
  'Mirage',
  'Comet',
  'Zenith',
  'Phantom',
  'Velvet',
  'Onyx',
  'Solstice',
  'Nebula',
]

const LEGACY_SERVER_NAMES: Record<string, string> = {
  PEACH: 'Titan',
  VIDMARIO: 'Titan',
  'VRDFLIX 1': 'Titan',
  'VRDFLIX 2': 'Aurora',
  FAST: 'Aurora',
  'MAIN 1': 'Orbit',
  'MAIN 2': 'Phantom',
  'MAIN 3': 'Ember',
  'MAIN 4': 'Flux',
  'VRDFLIX 5': 'Aurora',
  'MAIN 6': 'Eclipse',
  BACKUP: 'Mirage',
  NHD: 'Scarlet',
  ANYSTREAM: 'Scarlet',
  MULTILANGUAGE: 'Comet',
  'PREMIUM EMBEDS': 'Zenith',
}

export function normalizePlayerServer(saved: string | null, storageKey: string) {
  if (!saved) return 'Scarlet'
  const migrationKey = `${storageKey}:renamed-v6`
  if (localStorage.getItem(migrationKey) === '1') {
    return PLAYER_SERVERS.includes(saved) ? saved : 'Scarlet'
  }

  const wasRenamedInV4 = localStorage.getItem(`${storageKey}:renamed-v4`) === '1'
  const wasRenamedInV5 = localStorage.getItem(`${storageKey}:renamed-v5`) === '1'
  const wasRenamedInV3 = localStorage.getItem(`${storageKey}:renamed-v3`) === '1'
  const wasRenamedInV1 = localStorage.getItem(`${storageKey}:renamed-v1`) === '1'
  const wasRenamedInV2 = localStorage.getItem(`${storageKey}:renamed-v2`) === '1'
  const v1Renames: Record<string, string> = {
    VRDFLIX: 'Aurora',
    'VRDFLIX 1': 'Aurora',
    'VRDFLIX 2': 'Titan',
    'VRDFLIX 3': 'Orbit',
    'VRDFLIX 4': 'Phantom',
    'VRDFLIX 5': 'Ember',
    'VRDFLIX 6': 'Flux',
    'VRDFLIX 8': 'Eclipse',
    'VRDFLIX 9': 'Mirage',
    'VRDFLIX 12': 'Comet',
    'VRDFLIX 13': 'Zenith',
    'VRDFLIX 14': 'Scarlet',
    'VRDFLIX 15': 'Velvet',
    'VRDFLIX 16': 'Onyx',
    'VRDFLIX 17': 'Solstice',
    'VRDFLIX 18': 'Nebula',
  }
  const v2Renames: Record<string, string> = {
    VRDFLIX: 'Aurora',
    'VRDFLIX 2': 'Scarlet',
    'VRDFLIX 3': 'Orbit',
    'VRDFLIX 4': 'Phantom',
    'VRDFLIX 5': 'Ember',
    'VRDFLIX 6': 'Flux',
    'VRDFLIX 7': 'Eclipse',
    'VRDFLIX 8': 'Mirage',
    'VRDFLIX 9': 'Comet',
    'VRDFLIX 10': 'Zenith',
    'VRDFLIX 11': 'Titan',
    'VRDFLIX 12': 'Velvet',
    'VRDFLIX 13': 'Onyx',
    'VRDFLIX 14': 'Solstice',
    'VRDFLIX 15': 'Nebula',
  }
  const normalized = wasRenamedInV5
    ? saved === 'Scarlet' ? 'Aurora' : saved === 'Aurora' ? 'Scarlet' : saved
    : wasRenamedInV4
      ? saved
      : wasRenamedInV3
        ? saved === 'Scarlet' ? 'Aurora' : saved === 'Aurora' ? 'Scarlet' : saved
        : wasRenamedInV2
          ? v2Renames[saved] || 'Scarlet'
          : wasRenamedInV1
            ? v1Renames[saved] || 'Scarlet'
            : LEGACY_SERVER_NAMES[saved] || 'Scarlet'
  localStorage.setItem(migrationKey, '1')
  return PLAYER_SERVERS.includes(normalized) ? normalized : 'Scarlet'
}
