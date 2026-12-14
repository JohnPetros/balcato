import type { Account } from '@balcato/core/identity/domain/entities'
import type {
  IceCreamShopOnboardingInput,
  EstablishmentSettings,
  UserDetails,
  UserProfile,
  UserStatus,
  UserSummary,
  UsersPage,
  UsersListParams,
  GlobalSearchResults,
} from '@balcato/core/identity/domain/structures'
import type { IdentityService as IdentityRestService } from '@balcato/core/identity/interfaces'
import { RestResponse } from '@balcato/core/shared/responses/rest-response'
import type { RestClient } from '@balcato/core/shared/interfaces'

import {
  EstablishmentSettingsMapper,
  IceCreamShopOnboardingRegistrationMapper,
  PendingOnboardingResponseMapper,
  UserDetailsMapper,
  UserDetailsResponseMapper,
  UsersPageMapper,
  type EstablishmentSettingsJson,
  type IceCreamShopOnboardingRegistrationJson,
  type UsersPageJson,
  type PendingIceCreamShopOnboardingJson,
  type UserDetailsJson,
} from '@/rest/mappers/identity'

export type AcceptUserInvitationInput = {
  confirmationToken: string
  password: string
}

type WebIdentityService = Omit<IdentityRestService, 'acceptUserInvitation'> & {
  acceptUserInvitation(input: AcceptUserInvitationInput): Promise<RestResponse<void>>
}

export const IdentityService = (restClient: RestClient): WebIdentityService => ({
  ...createSessionMethods(restClient),
  ...createEstablishmentSettingsMethods(restClient),
  ...createOnboardingMethods(restClient),
  ...createUserQueryMethods(restClient),
  ...createUserActionMethods(restClient),
})

function createSessionMethods(
  restClient: RestClient,
): Pick<WebIdentityService, 'getAccount' | 'changeOwnUserName'> {
  return {
    getAccount() {
      return restClient.get<Account>('/auth/session')
    },

    changeOwnUserName(name: string) {
      return restClient.patch<Account>('/auth/session/name', { name })
    },
  }
}

function createEstablishmentSettingsMethods(
  restClient: RestClient,
): Pick<
  WebIdentityService,
  'getEstablishmentSettings' | 'changeEstablishmentName' | 'changeEstablishmentTimezone'
> {
  async function getEstablishmentSettings() {
    const response = await restClient.get<EstablishmentSettingsJson>(
      '/establishments/current',
    )
    if (!response.isSuccessful) {
      return response as unknown as RestResponse<EstablishmentSettings>
    }

    return new RestResponse({
      body: EstablishmentSettingsMapper(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  }

  async function changeEstablishmentName(name: string) {
    const response = await restClient.patch<EstablishmentSettingsJson>(
      '/establishments/current/name',
      { name },
    )
    if (!response.isSuccessful) {
      return response as unknown as RestResponse<EstablishmentSettings>
    }

    return new RestResponse({
      body: EstablishmentSettingsMapper(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  }

  async function changeEstablishmentTimezone(timeZone: string) {
    const response = await restClient.patch<EstablishmentSettingsJson>(
      '/establishments/current/timezone',
      { timeZone },
    )
    if (!response.isSuccessful) {
      return response as unknown as RestResponse<EstablishmentSettings>
    }

    return new RestResponse({
      body: EstablishmentSettingsMapper(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  }

  return {
    getEstablishmentSettings,
    changeEstablishmentName,
    changeEstablishmentTimezone,
  }
}

function createOnboardingMethods(
  restClient: RestClient,
): Pick<
  WebIdentityService,
  | 'registerIceCreamShop'
  | 'getIceCreamShopOnboarding'
  | 'resendIceCreamShopConfirmation'
  | 'correctIceCreamShopOnboardingEmail'
  | 'confirmIceCreamShopOnboarding'
  | 'requestPasswordRecovery'
  | 'resetPassword'
  | 'acceptUserInvitation'
> {
  return {
    async registerIceCreamShop(request: IceCreamShopOnboardingInput) {
      const response = await restClient.post<IceCreamShopOnboardingRegistrationJson>(
        '/registration-attempts/onboarding',
        request,
      )

      if (!response.isSuccessful) return response

      return new RestResponse({
        body: IceCreamShopOnboardingRegistrationMapper(response.body),
        statusCode: response.statusCode,
        headers: response.headers,
      })
    },

    async getIceCreamShopOnboarding({ continuationToken }) {
      return PendingOnboardingResponseMapper(
        await restClient.post<PendingIceCreamShopOnboardingJson>(
          '/registration-attempts/onboarding/status',
          { continuationToken },
        ),
      )
    },

    async resendIceCreamShopConfirmation({ continuationToken }) {
      return PendingOnboardingResponseMapper(
        await restClient.post<PendingIceCreamShopOnboardingJson>(
          '/registration-attempts/onboarding/resend',
          { continuationToken },
        ),
      )
    },

    async correctIceCreamShopOnboardingEmail(request) {
      return PendingOnboardingResponseMapper(
        await restClient.patch<PendingIceCreamShopOnboardingJson>(
          '/registration-attempts/onboarding/email',
          request,
        ),
      )
    },

    async confirmIceCreamShopOnboarding({ confirmationToken }) {
      return restClient.post<void>('/registration-attempts/onboarding/confirm', {
        confirmationToken,
      })
    },

    async requestPasswordRecovery(input: { email: string }) {
      return restClient.post<void>('/registration-attempts/password-recovery', input)
    },

    async resetPassword(input: { token: string; password: string }) {
      return restClient.post<void>('/registration-attempts/password-reset', input)
    },

    async acceptUserInvitation(input: AcceptUserInvitationInput) {
      return restClient.post<void>('/registration-attempts/invitation/accept', input)
    },
  }
}

function createUserQueryMethods(
  restClient: RestClient,
): Pick<WebIdentityService, 'listUsers' | 'searchGlobal' | 'getUserDetails'> {
  async function listUsers(input: Omit<UsersListParams, 'establishmentId'>) {
    const params = new URLSearchParams()
    if (input.search) params.set('search', input.search)
    if (input.profile) params.set('profile', input.profile)
    if (input.status) params.set('status', input.status)
    params.set('page', String(input.page))
    params.set('pageSize', String(input.pageSize))

    const response = await restClient.get<UsersPageJson>(`/users?${params.toString()}`)

    if (!response.isSuccessful) {
      return response as unknown as RestResponse<UsersPage<UserSummary>>
    }

    return new RestResponse({
      body: UsersPageMapper(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  }

  async function searchGlobal(query: string) {
    const params = new URLSearchParams({ q: query })
    return restClient.get<GlobalSearchResults>(`/global-search?${params.toString()}`)
  }

  async function getUserDetails(userId: string) {
    const response = await restClient.get<UserDetailsJson>(`/users/${userId}`)
    if (!response.isSuccessful) return response as unknown as RestResponse<UserDetails>

    return new RestResponse({
      body: UserDetailsMapper(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  }

  return { listUsers, searchGlobal, getUserDetails }
}

function createUserActionMethods(
  restClient: RestClient,
): Pick<
  WebIdentityService,
  | 'inviteUser'
  | 'correctUserInvitation'
  | 'resendUserInvitation'
  | 'cancelUserInvitation'
  | 'changeUserProfile'
  | 'changeUserStatus'
  | 'correctUserName'
> {
  return {
    async inviteUser(input: { name: string; email: string; profile: UserProfile }) {
      return UserDetailsResponseMapper(
        await restClient.post<UserDetailsJson>('/users/invitations', input),
      )
    },

    async correctUserInvitation(
      userId: string,
      input: { name: string; email: string; profile: UserProfile },
    ) {
      return UserDetailsResponseMapper(
        await restClient.patch<UserDetailsJson>(`/users/${userId}/invitation`, input),
      )
    },

    async resendUserInvitation(userId: string) {
      return UserDetailsResponseMapper(
        await restClient.post<UserDetailsJson>(`/users/${userId}/invitation/resend`),
      )
    },

    async cancelUserInvitation(userId: string) {
      return restClient.delete<void>(`/users/${userId}/invitation`)
    },

    async changeUserProfile(userId: string, profile: UserProfile) {
      return UserDetailsResponseMapper(
        await restClient.patch<UserDetailsJson>(`/users/${userId}/profile`, { profile }),
      )
    },

    async changeUserStatus(
      userId: string,
      status: Extract<UserStatus, 'active' | 'inactive'>,
    ) {
      return UserDetailsResponseMapper(
        await restClient.patch<UserDetailsJson>(`/users/${userId}/status`, { status }),
      )
    },

    async correctUserName(userId: string, name: string) {
      return UserDetailsResponseMapper(
        await restClient.patch<UserDetailsJson>(`/users/${userId}/name`, { name }),
      )
    },
  }
}
