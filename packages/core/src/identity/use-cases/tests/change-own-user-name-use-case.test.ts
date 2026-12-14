import { mock, type MockProxy } from 'vitest-mock-extended'
import { beforeEach, describe, expect, it } from 'vitest'

import { AccountFaker, UserFaker } from '#identity/domain/entities/fakers/index.ts'
import { UserNameChangeNotAllowedError } from '#identity/domain/errors/user-name-change-not-allowed-error.ts'
import { UserStatus } from '#identity/domain/structures/user-status.ts'
import { EstablishmentTimezone } from '#identity/domain/structures/establishment-timezone.ts'
import type {
  IdentityDatabase,
  IdentityDatabaseRepositories,
  UsersRepository,
  EstablishmentsRepository,
  UserAuditRecordsRepository,
  EstablishmentAuditRecordsRepository,
} from '#identity/interfaces/index.ts'
import type { DatetimeProvider } from '#shared/interfaces/datetime-provider.ts'
import type { EventsRepository } from '#shared/interfaces/events-repository.ts'
import { ChangeOwnUserNameUseCase } from '#identity/use-cases/change-own-user-name-use-case.ts'

describe('Change Own User Name Use Case', () => {
  let database: MockProxy<IdentityDatabase>
  let usersRepository: MockProxy<UsersRepository>
  let establishmentsRepository: MockProxy<EstablishmentsRepository>
  let userAuditRecordsRepository: MockProxy<UserAuditRecordsRepository>
  let establishmentAuditRecordsRepository: MockProxy<EstablishmentAuditRecordsRepository>
  let datetimeProvider: MockProxy<DatetimeProvider>
  let eventsRepository: MockProxy<EventsRepository>
  let scope: IdentityDatabaseRepositories
  let useCase: ChangeOwnUserNameUseCase

  beforeEach(() => {
    database = mock<IdentityDatabase>()
    usersRepository = mock<UsersRepository>()
    establishmentsRepository = mock<EstablishmentsRepository>()
    userAuditRecordsRepository = mock<UserAuditRecordsRepository>()
    establishmentAuditRecordsRepository = mock<EstablishmentAuditRecordsRepository>()
    datetimeProvider = mock<DatetimeProvider>()
    eventsRepository = mock<EventsRepository>()
    scope = {
      usersRepository,
      establishmentsRepository,
      registrationAttemptsRepository: mock(),
      userAuditRecordsRepository,
      establishmentAuditRecordsRepository,
      eventsRepository,
    }
    database.run.mockImplementation((operation) => operation(scope))
    datetimeProvider.now.mockReturnValue(new Date('2026-08-16T14:00:00.000Z'))
    useCase = new ChangeOwnUserNameUseCase(database, datetimeProvider)
  })

  it.each(['manager', 'operator'] as const)(
    'trims and persists the authenticated %s user name with an audit fact',
    async (profile) => {
      const actor = AccountFaker.fake({ profile })
      const user = UserFaker.fake({
        id: actor.id,
        establishmentId: actor.establishmentId,
        name: actor.name,
        profile,
        status: UserStatus.Active,
      })
      const establishment = {
        id: actor.establishmentId,
        name: 'Balcato Centro',
        status: 'active' as const,
        timeZone: EstablishmentTimezone.SaoPaulo,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-08-01T00:00:00.000Z'),
      }
      const updatedUser = { ...user, name: 'Updated Name' }
      usersRepository.findByIdInEstablishment.mockResolvedValue(user)
      usersRepository.replace.mockResolvedValue(updatedUser)
      establishmentsRepository.findById.mockResolvedValue(establishment)

      await expect(useCase.execute({ actor, name: '  Updated Name  ' })).resolves.toEqual(
        {
          id: actor.id,
          establishmentId: actor.establishmentId,
          establishmentName: establishment.name,
          name: 'Updated Name',
          email: user.email,
          profile,
        },
      )

      expect(usersRepository.findByIdInEstablishment).toHaveBeenCalledWith(
        actor.establishmentId,
        actor.id,
      )
      expect(usersRepository.replace).toHaveBeenCalledWith(
        actor.establishmentId,
        actor.id,
        { name: 'Updated Name', updatedAt: new Date('2026-08-16T14:00:00.000Z') },
      )
      expect(userAuditRecordsRepository.add).toHaveBeenCalledWith(
        expect.objectContaining({
          affectedUserId: actor.id,
          affectedUserName: 'Updated Name',
          actorUserId: actor.id,
          previousValue: user.name,
          newValue: 'Updated Name',
        }),
      )
      expect(eventsRepository.add).toHaveBeenCalledTimes(1)
    },
  )

  it('rejects an empty normalized name before opening a transaction', async () => {
    const actor = AccountFaker.fake()

    await expect(useCase.execute({ actor, name: '   ' })).rejects.toBeInstanceOf(
      UserNameChangeNotAllowedError,
    )
    expect(database.run).not.toHaveBeenCalled()
  })

  it('returns the server-authoritative account and does not audit an unchanged name', async () => {
    const actor = AccountFaker.fake({ establishmentName: 'Stale Client Name' })
    const user = UserFaker.fake({
      id: actor.id,
      establishmentId: actor.establishmentId,
      name: 'Current Name',
      status: UserStatus.Active,
    })
    usersRepository.findByIdInEstablishment.mockResolvedValue(user)
    establishmentsRepository.findById.mockResolvedValue({
      id: actor.establishmentId,
      name: 'Current Shop Name',
      status: 'active',
      timeZone: EstablishmentTimezone.SaoPaulo,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-08-01T00:00:00.000Z'),
    })

    await expect(useCase.execute({ actor, name: 'Current Name' })).resolves.toMatchObject(
      {
        name: 'Current Name',
        establishmentName: 'Current Shop Name',
      },
    )
    expect(usersRepository.replace).not.toHaveBeenCalled()
    expect(userAuditRecordsRepository.add).not.toHaveBeenCalled()
    expect(eventsRepository.add).not.toHaveBeenCalled()
  })

  it('rejects an inactive authenticated user without writing', async () => {
    const actor = AccountFaker.fake()
    usersRepository.findByIdInEstablishment.mockResolvedValue(
      UserFaker.fake({
        id: actor.id,
        establishmentId: actor.establishmentId,
        status: UserStatus.Inactive,
      }),
    )

    await expect(useCase.execute({ actor, name: 'New Name' })).rejects.toMatchObject({
      message: 'Conta autenticada não encontrada.',
    })
    expect(usersRepository.replace).not.toHaveBeenCalled()
    expect(userAuditRecordsRepository.add).not.toHaveBeenCalled()
  })

  it('does not publish an event when the audit transaction fails', async () => {
    const actor = AccountFaker.fake()
    const user = UserFaker.fake({
      id: actor.id,
      establishmentId: actor.establishmentId,
      status: UserStatus.Active,
    })
    usersRepository.findByIdInEstablishment.mockResolvedValue(user)
    usersRepository.replace.mockResolvedValue({ ...user, name: 'New Name' })
    establishmentsRepository.findById.mockResolvedValue({
      id: actor.establishmentId,
      name: 'Balcato',
      status: 'active',
      timeZone: EstablishmentTimezone.SaoPaulo,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-08-01T00:00:00.000Z'),
    })
    userAuditRecordsRepository.add.mockRejectedValue(new Error('audit failed'))

    await expect(useCase.execute({ actor, name: 'New Name' })).rejects.toThrow(
      'audit failed',
    )
    expect(eventsRepository.add).not.toHaveBeenCalled()
  })
})
