import { installNetworkGuard } from '@/services/net/networkGuard'

// Imported first by index.tsx: no library may send a request before this (GH #1079).
installNetworkGuard()
