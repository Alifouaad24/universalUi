import { PlatformModel } from './PlatformModel';
import { InventoryPlatformTarrif } from '../shared/platform-prices/platform-prices';

export class InventoryModel {
    inventory_id?: number;
    qty?: number;
    publishedQty?: number
    product_name?: string;
    sku?: string;
    size_id?: number;
    item?: any;
    category_id?: number;
    platform?: PlatformModel;
    folderImages?: number;
    notFound?: boolean;
    sitePrice?: string;
    inventoryPlatformTarrifs?: InventoryPlatformTarrif[];
    size?: any;
    platform_id?: number
    category?: any
    product_description?: string
    status?: string
    ebayInvID?: string;
    ebayOfferID?: string;
    ebayListingId?: string;
    Product_name?: string;
    itemCondition?: any;
    itemConditionId?: number
    isProccessedInInventory?: boolean;
    isPublishedOnMarketPlace?: boolean
    constructor(init: Partial<InventoryModel>) {
        Object.assign(this, init);
    }
}        