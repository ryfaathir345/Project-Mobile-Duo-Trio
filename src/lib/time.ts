import type {
  FlashSaleInfo,
  MenuItem,
  OperatingHour,
  Restaurant,
  RestaurantOperationalState,
} from '@/types/marketplace';

/**
 * Utilitas waktu Indonesia (Asia/Jakarta / WIB, UTC+7)
 * Dihitung secara deterministik agar konsisten lintas perangkat & timezone simulator.
 */

export const FLASH_SALE_SLOTS: (8 | 15 | 21)[] = [8, 15, 21];
export const FLASH_SALE_DURATION_MINUTES = 120; // Setiap sesi berlangsung 2 jam

export interface JakartaTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  minutesOfDay: number;
  secondsOfDay: number;
}

export function getJakartaTimeParts(now: Date = new Date()): JakartaTimeParts {
  // Gunakan Intl.DateTimeFormat dengan timeZone Asia/Jakarta, fallback manual UTC+7
  try {
    const formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    const parts = formatter.formatToParts(now);
    const get = (type: string) =>
      parseInt(parts.find((p) => p.type === type)?.value ?? '0', 10);
    const hourRaw = get('hour');
    const hour = hourRaw === 24 ? 0 : hourRaw;
    const minute = get('minute');
    const second = get('second');
    return {
      year: get('year'),
      month: get('month'),
      day: get('day'),
      hour,
      minute,
      second,
      minutesOfDay: hour * 60 + minute,
      secondsOfDay: hour * 3600 + minute * 60 + second,
    };
  } catch {
    // Fallback manual UTC+7
    const wibMs = now.getTime() + 7 * 3600 * 1000;
    const d = new Date(wibMs);
    const hour = d.getUTCHours();
    const minute = d.getUTCMinutes();
    const second = d.getUTCSeconds();
    return {
      year: d.getUTCFullYear(),
      month: d.getUTCMonth() + 1,
      day: d.getUTCDate(),
      hour,
      minute,
      second,
      minutesOfDay: hour * 60 + minute,
      secondsOfDay: hour * 3600 + minute * 60 + second,
    };
  }
}

export function formatJakartaClock(now: Date = new Date()): string {
  const p = getJakartaTimeParts(now);
  return `${String(p.hour).padStart(2, '0')}:${String(p.minute).padStart(2, '0')} WIB`;
}

function parseTimeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = parseInt(hStr ?? '0', 10) || 0;
  const m = parseInt(mStr ?? '0', 10) || 0;
  return h * 60 + m;
}

export interface RestaurantStatusInfo {
  state: RestaurantOperationalState;
  label: string;
  sublabel: string;
  canOrder: boolean;
  hoursLabel: string;
}

export function getRestaurantOperationalStatus(
  hours: OperatingHour,
  isTemporarilyClosed?: boolean,
  now: Date = new Date()
): RestaurantStatusInfo {
  const hoursLabel = `${hours.open.replace(':', '.')}–${hours.close.replace(':', '.')} WIB`;

  if (isTemporarilyClosed) {
    return {
      state: 'temporarily_closed',
      label: 'Tutup sementara',
      sublabel: 'Outlet sedang istirahat operasional',
      canOrder: false,
      hoursLabel,
    };
  }

  const p = getJakartaTimeParts(now);
  const currentMin = p.minutesOfDay;
  const openMin = parseTimeToMinutes(hours.open);
  const closeMin = parseTimeToMinutes(hours.close);

  const isOpen =
    closeMin > openMin
      ? currentMin >= openMin && currentMin < closeMin
      : currentMin >= openMin || currentMin < closeMin;

  if (isOpen) {
    const minutesLeft =
      closeMin > openMin
        ? closeMin - currentMin
        : currentMin < closeMin
        ? closeMin - currentMin
        : 24 * 60 - currentMin + closeMin;
    return {
      state: 'open',
      label: 'Buka',
      sublabel:
        minutesLeft <= 60
          ? `Tutup ${minutesLeft} menit lagi`
          : `Buka hingga ${hours.close.replace(':', '.')} WIB`,
      canOrder: true,
      hoursLabel,
    };
  }

  // Hitung selisih menuju jam buka berikutnya
  let minsUntilOpen = openMin - currentMin;
  if (minsUntilOpen < 0) minsUntilOpen += 24 * 60;

  if (minsUntilOpen <= 60) {
    return {
      state: 'opening_soon',
      label: 'Segera buka',
      sublabel: `Buka ${minsUntilOpen} menit lagi`,
      canOrder: false,
      hoursLabel,
    };
  }

  return {
    state: 'closed',
    label: 'Tutup',
    sublabel: `Buka pukul ${hours.open.replace(':', '.')} WIB`,
    canOrder: false,
    hoursLabel,
  };
}

export function isRestaurantOpen(restaurant: Restaurant, now: Date = new Date()): boolean {
  return getRestaurantOperationalStatus(
    restaurant.operatingHours,
    restaurant.isTemporarilyClosed,
    now
  ).canOrder;
}

export interface FlashSaleScheduleState {
  activeSlot: (8 | 15 | 21) | null;
  nextSlot: 8 | 15 | 21;
  status: 'ongoing' | 'upcoming' | 'ended';
  label: string;
  countdownSeconds: number;
  slots: {
    hour: 8 | 15 | 21;
    timeLabel: string;
    status: 'ongoing' | 'upcoming' | 'ended';
  }[];
}

export function getFlashSaleScheduleState(now: Date = new Date()): FlashSaleScheduleState {
  const p = getJakartaTimeParts(now);
  const currentSec = p.secondsOfDay;
  const durationSec = FLASH_SALE_DURATION_MINUTES * 60;

  let activeSlot: (8 | 15 | 21) | null = null;
  let nextSlot: 8 | 15 | 21 = 8;
  let countdownSeconds = 0;

  const slots = FLASH_SALE_SLOTS.map((hour) => {
    const startSec = hour * 3600;
    const endSec = startSec + durationSec;
    let status: 'ongoing' | 'upcoming' | 'ended';

    if (currentSec >= startSec && currentSec < endSec) {
      status = 'ongoing';
      activeSlot = hour;
      countdownSeconds = endSec - currentSec;
    } else if (currentSec < startSec) {
      status = 'upcoming';
    } else {
      status = 'ended';
    }

    return {
      hour,
      timeLabel: `${String(hour).padStart(2, '0')}.00 WIB`,
      status,
    };
  });

  if (activeSlot !== null) {
    const nextIdx = (FLASH_SALE_SLOTS.indexOf(activeSlot) + 1) % FLASH_SALE_SLOTS.length;
    nextSlot = FLASH_SALE_SLOTS[nextIdx];
    return {
      activeSlot,
      nextSlot,
      status: 'ongoing',
      label: `Sesi ${String(activeSlot).padStart(2, '0')}.00 WIB berlangsung`,
      countdownSeconds,
      slots,
    };
  }

  // Tidak ada sesi berlangsung -> cari sesi berikutnya
  const upcoming = FLASH_SALE_SLOTS.find((h) => h * 3600 > currentSec);
  if (upcoming !== undefined) {
    nextSlot = upcoming;
    countdownSeconds = upcoming * 3600 - currentSec;
  } else {
    nextSlot = 8;
    countdownSeconds = 24 * 3600 - currentSec + 8 * 3600;
  }

  const allEnded = slots.every((s) => s.status === 'ended');
  return {
    activeSlot: null,
    nextSlot,
    status: allEnded ? 'ended' : 'upcoming',
    label: allEnded
      ? `Sesi hari ini berakhir · berikutnya ${String(nextSlot).padStart(2, '0')}.00 WIB`
      : `Sesi berikutnya ${String(nextSlot).padStart(2, '0')}.00 WIB`,
    countdownSeconds,
    slots,
  };
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function isItemFlashSaleActive(
  flashSale: FlashSaleInfo | undefined,
  now: Date = new Date()
): boolean {
  if (!flashSale || flashSale.quotaRemaining <= 0) return false;
  const schedule = getFlashSaleScheduleState(now);
  return schedule.activeSlot === flashSale.slotHour;
}

export function getEffectiveMenuPrice(
  item: MenuItem,
  now: Date = new Date()
): { effectivePrice: number; isFlashSale: boolean; isPromo: boolean; discountPercent: number } {
  if (item.flashSale && isItemFlashSaleActive(item.flashSale, now)) {
    const discountPercent = Math.round(
      ((item.price - item.flashSale.salePrice) / item.price) * 100
    );
    return {
      effectivePrice: Math.round(item.flashSale.salePrice),
      isFlashSale: true,
      isPromo: true,
      discountPercent,
    };
  }

  if (item.promoPrice && item.promoPrice < item.price) {
    const discountPercent = Math.round(((item.price - item.promoPrice) / item.price) * 100);
    return {
      effectivePrice: Math.round(item.promoPrice),
      isFlashSale: false,
      isPromo: true,
      discountPercent,
    };
  }

  return {
    effectivePrice: Math.round(item.price),
    isFlashSale: false,
    isPromo: false,
    discountPercent: 0,
  };
}

export function formatRelativeDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
