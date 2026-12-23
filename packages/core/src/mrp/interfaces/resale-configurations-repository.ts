/** Kept only to clear the unread table until a later release drops it. */
export interface ResaleConfigurationsRepository {
  removeAll(): Promise<void>
}
