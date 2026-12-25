export type ProductRemovalImpact = {
  productName: string
  removable: {
    brands: number
    balances: number
    ownedRecipe: number
    sizes: number
    salePackagings: number
    ownedAccompanimentLinks: number
    consumingRecipeLinks: number
    inverseAccompanimentLinks: number
  }
  retainedHistory: {
    stockTransactions: number
    productions: number
    orders: number
  }
}
