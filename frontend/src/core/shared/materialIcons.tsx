import type { IconType } from 'react-icons'
import {
  FiBox,
  FiCpu,
  FiDroplet,
  FiFileText,
  FiPackage,
  FiTool,
  FiTrash2,
  FiZap,
} from 'react-icons/fi'
import { GiClothes, GiWaterRecycling } from 'react-icons/gi'

/**
 * Mapa entre a chave `icon` gravada no catalogo de materiais e o componente do
 * react-icons. As diretrizes proibem .svg estatico, entao todo icone vem daqui.
 */
const iconMap: Record<string, IconType> = {
  electronics: FiCpu,
  paper: FiFileText,
  plastic: FiPackage,
  glass: GiWaterRecycling,
  metal: FiTool,
  oil: FiDroplet,
  battery: FiZap,
  organic: FiTrash2,
  textile: GiClothes,
  other: FiBox,
}

export function getMaterialIcon(key: string): IconType {
  return iconMap[key] ?? FiBox
}
