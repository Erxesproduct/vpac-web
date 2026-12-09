export type DeliveryZoneId = 'ub-standard' | 'store-pickup';

export interface DeliveryZone {
  id: DeliveryZoneId;
  title: string;
  description: string;
  fee: number;
  freeThreshold: number | null;
  eta: string;
}

export type OrderStatusKey =
  | 'pending_payment'
  | 'paid'
  | 'preparing'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export interface OrderStatusDefinition {
  key: OrderStatusKey;
  label: string;
  description: string;
}

export const DELIVERY_ZONES: DeliveryZone[] = [
  {
    id: 'ub-standard',
    title: 'Улаанбаатар — Үндсэн хүргэлт',
    description:
      'Захиалга хийсний маргааш хүргэлтийн ХК-аар хүргэгдэнэ. Өглөөний 09:00 хүртэл баталгаажсан захиалга тухайн өдөртөө гарна.',
    fee: 7500,
    freeThreshold: 60000,
    eta: 'Өглөө 09:00 хүртэл баталгаажвал тухайн өдөртөө, бусад үед маргааш нь',
  },
  {
    id: 'store-pickup',
    title: 'Дэлгүүрээс өөрөө авах',
    description: 'ХУД 18-р хороо Gerlug Vista 58/8 зүүн урд талд.',
    fee: 0,
    freeThreshold: 0,
    eta: 'Даваа–Баасан 10:00–20:00 · Бямба, Ням 10:00–19:00',
  },
];

export const ORDER_STATUSES: OrderStatusDefinition[] = [
  {
    key: 'pending_payment',
    label: 'Төлбөр хүлээгдэж буй',
    description: 'Захиалга үүссэн, QPay эсвэл шилжүүлэг баталгаажихыг хүлээж байна.',
  },
  {
    key: 'paid',
    label: 'Төлбөр баталгаажсан',
    description: '100% төлбөр баталгаажиж, захиалга бэлтгэлд шилжихэд бэлэн болсон.',
  },
  {
    key: 'preparing',
    label: 'Бэлтгэж байна',
    description: 'Агуулахаас барааг савлаж, хүргэлтэд бэлтгэж байна.',
  },
  {
    key: 'out_for_delivery',
    label: 'Хүргэлтэд гарсан',
    description: 'Хүргэлтийн ажилтан захиалгыг хүргэж байна.',
  },
  {
    key: 'delivered',
    label: 'Хүргэгдсэн',
    description: 'Захиалга харилцагчид амжилттай хүлээлгэн өгөгдсөн.',
  },
  {
    key: 'cancelled',
    label: 'Цуцлагдсан',
    description: 'Захиалга цуцлагдсан.',
  },
];

export function calculateDeliveryFee(zoneId: DeliveryZoneId, subtotal: number): number {
  const zone = DELIVERY_ZONES.find((z) => z.id === zoneId) ?? DELIVERY_ZONES[0];
  if (zone.freeThreshold !== null && subtotal >= zone.freeThreshold) {
    return 0;
  }
  return zone.fee;
}
