import { Module } from '@nestjs/common'

import { SharedDatabaseModule } from '@/shared/database/drizzle/database.module'
import { MRP_REPOSITORIES } from '@/mrp/constants'
import {
  DrizzleBrandsRepository,
  DrizzleAccompanimentTypesRepository,
  DrizzleGlobalAccompanimentsRepository,
  DrizzleMrpDatabase,
  DrizzleProductsRepository,
  DrizzleProductAccompanimentsRepository,
  DrizzleProductSalesConfigurationSourcesRepository,
  DrizzleProductSizesRepository,
  DrizzleProductionIngredientsRepository,
  DrizzleProductionsRepository,
  DrizzleRecipeIngredientsRepository,
  DrizzleRecipesRepository,
  DrizzleResaleConfigurationsRepository,
  DrizzleSalePackagingsRepository,
  DrizzleStockBalancesRepository,
  DrizzleStockTransactionsRepository,
  DrizzleStockAttentionFactsRepository,
} from '@/mrp/database/drizzle/repositories'
import { MRP_STOCK_TRANSACTIONS_REPOSITORY } from '@/mrp/database/mrp-repositories'
import { MrpSeeder } from '@/mrp/database/mrp-seeder'

@Module({
  imports: [SharedDatabaseModule],
  providers: [
    DrizzleAccompanimentTypesRepository,
    DrizzleProductsRepository,
    DrizzleProductAccompanimentsRepository,
    DrizzleProductSalesConfigurationSourcesRepository,
    DrizzleGlobalAccompanimentsRepository,
    DrizzleProductSizesRepository,
    DrizzleBrandsRepository,
    DrizzleStockBalancesRepository,
    DrizzleStockTransactionsRepository,
    DrizzleStockAttentionFactsRepository,
    DrizzleRecipesRepository,
    DrizzleResaleConfigurationsRepository,
    DrizzleSalePackagingsRepository,
    DrizzleRecipeIngredientsRepository,
    DrizzleProductionsRepository,
    DrizzleProductionIngredientsRepository,
    DrizzleMrpDatabase,
    MrpSeeder,
    {
      provide: MRP_REPOSITORIES.accompanimentTypes,
      useExisting: DrizzleAccompanimentTypesRepository,
    },
    {
      provide: MRP_REPOSITORIES.productAccompaniments,
      useExisting: DrizzleProductAccompanimentsRepository,
    },
    {
      provide: MRP_REPOSITORIES.globalAccompaniments,
      useExisting: DrizzleGlobalAccompanimentsRepository,
    },
    {
      provide: MRP_REPOSITORIES.productSalesConfigurationSources,
      useExisting: DrizzleProductSalesConfigurationSourcesRepository,
    },
    { provide: MRP_REPOSITORIES.products, useExisting: DrizzleProductsRepository },
    {
      provide: MRP_REPOSITORIES.productSizes,
      useExisting: DrizzleProductSizesRepository,
    },
    { provide: MRP_REPOSITORIES.brands, useExisting: DrizzleBrandsRepository },
    { provide: MRP_REPOSITORIES.recipes, useExisting: DrizzleRecipesRepository },
    {
      provide: MRP_REPOSITORIES.resaleConfigurations,
      useExisting: DrizzleResaleConfigurationsRepository,
    },
    {
      provide: MRP_REPOSITORIES.salePackagings,
      useExisting: DrizzleSalePackagingsRepository,
    },
    {
      provide: MRP_REPOSITORIES.recipeIngredients,
      useExisting: DrizzleRecipeIngredientsRepository,
    },
    { provide: MRP_REPOSITORIES.productions, useExisting: DrizzleProductionsRepository },
    {
      provide: MRP_REPOSITORIES.productionIngredients,
      useExisting: DrizzleProductionIngredientsRepository,
    },
    {
      provide: MRP_REPOSITORIES.stockBalances,
      useExisting: DrizzleStockBalancesRepository,
    },
    {
      provide: MRP_STOCK_TRANSACTIONS_REPOSITORY,
      useExisting: DrizzleStockTransactionsRepository,
    },
    { provide: MRP_REPOSITORIES.database, useExisting: DrizzleMrpDatabase },
    {
      provide: MRP_REPOSITORIES.stockAttentionFacts,
      useExisting: DrizzleStockAttentionFactsRepository,
    },
  ],
  exports: [
    MRP_REPOSITORIES.accompanimentTypes,
    MRP_REPOSITORIES.productAccompaniments,
    MRP_REPOSITORIES.globalAccompaniments,
    MRP_REPOSITORIES.productSalesConfigurationSources,
    MRP_REPOSITORIES.products,
    MRP_REPOSITORIES.productSizes,
    MRP_REPOSITORIES.brands,
    MRP_REPOSITORIES.recipes,
    MRP_REPOSITORIES.resaleConfigurations,
    MRP_REPOSITORIES.salePackagings,
    MRP_REPOSITORIES.recipeIngredients,
    MRP_REPOSITORIES.productions,
    MRP_REPOSITORIES.productionIngredients,
    MRP_REPOSITORIES.stockBalances,
    MRP_STOCK_TRANSACTIONS_REPOSITORY,
    MRP_REPOSITORIES.database,
    MRP_REPOSITORIES.stockAttentionFacts,
    MrpSeeder,
  ],
})
export class MrpDatabaseModule {}
