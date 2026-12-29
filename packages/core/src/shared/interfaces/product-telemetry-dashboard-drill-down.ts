export type ProductTelemetryDashboardDrillDown =
  | { section: 'product_ranking'; destination: 'product_details' }
  | { section: 'cost_coverage'; destination: 'product_details' }
  | { section: 'stock_attention'; destination: 'product_stock' | 'product_recipe' }
  | { section: 'sales_channels'; destination: 'sales_channels' }
