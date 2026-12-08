export const PLAYER_SERVERS = Array.from({ length: 19 }, (_, index) =>
  index === 0 ? 'VRDFLIX' : `VRDFLIX ${index + 1}`
)

const LEGACY_SERVER_NAMES: Record<string, string> = {
  PEACH: 'VRDFLIX 2',
  VIDMARIO: 'VRDFLIX 2',
  'VRDFLIX 1': 'VRDFLIX 2',
  'VRDFLIX 2': 'VRDFLIX',
  FAST: 'VRDFLIX',
  'MAIN 1': 'VRDFLIX 3',
  'MAIN 2': 'VRDFLIX 4',
  'MAIN 3': 'VRDFLIX 5',
  'MAIN 4': 'VRDFLIX 6',
  'VRDFLIX 5': 'VRDFLIX 7',
  'MAIN 6': 'VRDFLIX 8',
  BACKUP: 'VRDFLIX 9',
  NHD: 'VRDFLIX 10',
  ANYSTREAM: 'VRDFLIX 11',
  MULTILANGUAGE: 'VRDFLIX 12',
  'PREMIUM EMBEDS': 'VRDFLIX 13',
}

export function normalizePlayerServer(saved: string | null, storageKey: string) {
  if (!saved) return 'VRDFLIX'
  const migrationKey = `${storageKey}:renamed-v1`
  const alreadyMigrated = localStorage.getItem(migrationKey) === '1'
  const normalized = alreadyMigrated ? saved : LEGACY_SERVER_NAMES[saved] || saved
  localStorage.setItem(migrationKey, '1')
  return PLAYER_SERVERS.includes(normalized) ? normalized : 'VRDFLIX'
}
