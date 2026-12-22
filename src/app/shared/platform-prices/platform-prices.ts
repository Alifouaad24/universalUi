/** صف من InventoryPlatformTarrifs الراجع مع المنتج */
export interface InventoryPlatformTarrif {
  inventoryPlatformTarrifId?: number;
  taarefId?: number | null;
  price?: number | null;
  taaref?: any;
}

export interface PlatformPriceRow {
  platformId: number | null;
  label: string;
  price: number;
}

/** أسعار المنتج لكل منصة؛ اسم المنصة يجي من قائمة التعرفات (ShippingTaaref/GetAllTaarefs) */
export function platformPriceRows(
  prices: InventoryPlatformTarrif[] | null | undefined, tariffs: any[]
): PlatformPriceRow[] {
  const rows = (prices ?? [])
    .filter(p => p.price != null)
    // الأحدث أولاً
    .sort((a, b) => (b.inventoryPlatformTarrifId ?? 0) - (a.inventoryPlatformTarrifId ?? 0))
    .map(p => {
      const tariff = tariffs.find(t => t.taarefId === p.taarefId) ?? p.taaref;
      return { tariff, platform: tariff?.platform ?? p.taaref?.platform, taarefId: p.taarefId, price: Number(p.price) };
    });

  return rows.map(r => {
    if (!r.platform) return { platformId: null, label: `Tariff #${r.taarefId}`, price: r.price };
    // نضيف وصف التعرفة إذا كان للمنصة أكثر من سعر
    const shared = rows.filter(x => x.platform?.platform_id === r.platform.platform_id).length > 1;
    const suffix = shared ? ` - ${r.tariff.description || '#' + r.taarefId}` : '';
    return { platformId: r.platform.platform_id, label: r.platform.description + suffix, price: r.price };
  });
}

/** سعر المنتج على منصة معينة (الأحدث إذا كان لها أكثر من سعر) */
export function priceForPlatform(
  prices: InventoryPlatformTarrif[] | null | undefined, tariffs: any[], platformId: number | null
): number | null {
  if (platformId == null) return null;
  return platformPriceRows(prices, tariffs).find(r => r.platformId === platformId)?.price ?? null;
}
