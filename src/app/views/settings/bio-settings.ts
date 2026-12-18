// الحقول اللي ممكن نخليها إجبارية بالـ BIO (تتحكم فيها صفحة الإعدادات)
export interface BioRequiredFields {
  size: boolean;
  brand: boolean;
  platform: boolean;
  category: boolean;
  itemCondition: boolean;
  itemTitle: boolean;
  itemDescr: boolean;
}

export const BIO_SETTINGS_STORAGE_KEY = 'bio_required_fields';

// القيم الافتراضية: category / brand / condition كانت إجبارية من قبل، فبنخليها مفعلة
export const DEFAULT_BIO_REQUIRED_FIELDS: BioRequiredFields = {
  size: false,
  brand: true,
  platform: false,
  category: true,
  itemCondition: true,
  itemTitle: true,
  itemDescr: true,
};

export function getBioRequiredFields(): BioRequiredFields {
  try {
    const saved = JSON.parse(localStorage.getItem(BIO_SETTINGS_STORAGE_KEY) || 'null');
    return { ...DEFAULT_BIO_REQUIRED_FIELDS, ...(saved ?? {}) };
  } catch {
    return { ...DEFAULT_BIO_REQUIRED_FIELDS };
  }
}

export function saveBioRequiredFields(fields: BioRequiredFields): void {
  localStorage.setItem(BIO_SETTINGS_STORAGE_KEY, JSON.stringify(fields));
}
