import { Module } from '@nestjs/common'

import { MRP_PROVIDERS } from '@/mrp/constants'
import { PdvDatabaseModule } from '@/pdv/database/pdv-database.module'
import { PdvSalePackagingCombosProvider } from '@/shared/provision/mrp-sale-packaging-combos/pdv-sale-packaging-combos-provider'

@Module({
  imports: [PdvDatabaseModule],
  providers: [
    PdvSalePackagingCombosProvider,
    {
      provide: MRP_PROVIDERS.salePackagingCombos,
      useExisting: PdvSalePackagingCombosProvider,
    },
  ],
  exports: [MRP_PROVIDERS.salePackagingCombos],
})
export class MrpSalePackagingCombosProvisionModule {}
