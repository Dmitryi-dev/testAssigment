import type { Claim } from '../model/types'

/** Порядок в массиве — порядок успешного ответа сервиса. */
export const CLAIMS: Claim[] = [
  {
    id: 'BAG-101',
    subject: 'Чемодан не выдан после прилёта',
    status: 'new',
  },
  {
    id: 'BAG-102',
    subject: 'Уточнить адрес доставки найденного багажа',
    status: 'in_progress',
  },
  {
    id: 'BAG-103',
    subject: 'Проверить обращение о повреждении чемодана',
    status: 'in_progress',
  },
]
