import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createBaggageService,
  LIST_ERROR_MESSAGE,
  type BaggageService,
  type Claim,
  type ClaimFilter,
} from '@/entities/claim'
import { ClaimsQueuePage } from './ClaimsQueuePage'

function createDeferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const ALL_CLAIMS: Claim[] = [
  {
    id: 'BAG-101',
    subject: 'Чемодан не выдан после прилёта',
    status: 'new',
  },
  {
    id: 'BAG-102',
    subject: 'Уточнить адрес доставки найденного багажа',
    status: 'in_progress',
  },
  {
    id: 'BAG-103',
    subject: 'Проверить обращение о повреждении чемодана',
    status: 'in_progress',
  },
]

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('ClaimsQueuePage — гонки ответов', () => {
  it('игнорирует запоздавший успех: сценарий Новые → В работе оставляет BAG-102 и BAG-103', async () => {
    const user = userEvent.setup()
    const pending = new Map<ClaimFilter, ReturnType<typeof createDeferred<Claim[]>>>()

    const service: BaggageService = {
      fetchClaims: async (filter) => {
        const deferred = createDeferred<Claim[]>()
        pending.set(filter, deferred)
        return deferred.promise
      },
    }

    render(<ClaimsQueuePage service={service} />)

    await waitFor(() => expect(pending.has('all')).toBe(true))
    await act(async () => {
      pending.get('all')!.resolve(ALL_CLAIMS)
    })
    expect(await screen.findByText('BAG-101')).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'Новые' }))
    await waitFor(() => expect(pending.has('new')).toBe(true))

    await user.click(screen.getByRole('tab', { name: 'В работе' }))
    await waitFor(() => expect(pending.has('in_progress')).toBe(true))

    await act(async () => {
      pending.get('in_progress')!.resolve([ALL_CLAIMS[1], ALL_CLAIMS[2]])
    })

    expect(await screen.findByText('BAG-102')).toBeInTheDocument()
    expect(screen.getByText('BAG-103')).toBeInTheDocument()
    expect(screen.queryByText('BAG-101')).not.toBeInTheDocument()

    await act(async () => {
      pending.get('new')!.resolve([ALL_CLAIMS[0]])
    })

    expect(screen.queryByText('BAG-101')).not.toBeInTheDocument()
    expect(screen.getByText('BAG-102')).toBeInTheDocument()
    expect(screen.getByText('BAG-103')).toBeInTheDocument()
  })

  it('игнорирует запоздавшую ошибку и показывает успех последнего запроса', async () => {
    const user = userEvent.setup()
    const first = createDeferred<Claim[]>()
    const second = createDeferred<Claim[]>()
    let call = 0

    const service: BaggageService = {
      fetchClaims: async () => {
        call += 1
        if (call === 1) {
          return first.promise
        }
        if (call === 2) {
          return second.promise
        }
        return []
      },
    }

    render(<ClaimsQueuePage service={service} />)

    await waitFor(() => expect(call).toBe(1))

    await user.click(screen.getByRole('tab', { name: 'Новые' }))
    await waitFor(() => expect(call).toBe(2))

    await act(async () => {
      second.resolve([ALL_CLAIMS[0]])
    })

    expect(await screen.findByText('BAG-101')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    await act(async () => {
      first.reject(new Error(LIST_ERROR_MESSAGE))
    })

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByText('BAG-101')).toBeInTheDocument()
  })

  it('после ошибки позволяет повторить запрос по текущему фильтру и получить успех', async () => {
    const user = userEvent.setup()
    const service = createBaggageService({
      delays: { all: 0, new: 0, in_progress: 0 },
      getScenario: (filter, attempt) =>
        filter === 'new' && attempt === 1 ? 'error' : 'success',
    })

    render(<ClaimsQueuePage service={service} />)

    expect(await screen.findByText('BAG-101')).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'Новые' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(LIST_ERROR_MESSAGE)
    expect(screen.queryByText('BAG-101')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Повторить запрос' }))

    expect(await screen.findByText('BAG-101')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('очищает детали, если выбранной записи нет в новом успешном ответе', async () => {
    const user = userEvent.setup()
    const service = createBaggageService({
      delays: { all: 0, new: 0, in_progress: 0 },
    })

    render(<ClaimsQueuePage service={service} />)

    expect(await screen.findByText('BAG-101')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /BAG-101/ }))
    const details = screen.getByLabelText('Детали обращения')
    expect(within(details).getByText('BAG-101')).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'В работе' }))

    expect(await screen.findByText('BAG-102')).toBeInTheDocument()
    expect(
      within(details).getByText('Выберите обращение из списка'),
    ).toBeInTheDocument()
    expect(within(details).queryByText('BAG-101')).not.toBeInTheDocument()
  })

  it('показывает пустую выдачу', async () => {
    const service = createBaggageService({
      delays: { all: 0, new: 0, in_progress: 0 },
      getScenario: () => 'empty',
    })

    render(<ClaimsQueuePage service={service} />)

    expect(
      await screen.findByText('Нет обращений по выбранному фильтру'),
    ).toBeInTheDocument()
  })
})

describe('ClaimsQueuePage — клавиатура', () => {
  it('переключает фильтры стрелками и выбирает обращение с клавиатуры', async () => {
    const user = userEvent.setup()
    const service = createBaggageService({
      delays: { all: 0, new: 0, in_progress: 0 },
    })

    render(<ClaimsQueuePage service={service} />)

    expect(await screen.findByText('BAG-101')).toBeInTheDocument()

    const allTab = screen.getByRole('tab', { name: 'Все' })
    allTab.focus()
    await user.keyboard('{ArrowRight}')

    expect(screen.getByRole('tab', { name: 'Новые' })).toHaveFocus()
    expect(await screen.findByText('BAG-101')).toBeInTheDocument()
    expect(screen.queryByText('BAG-102')).not.toBeInTheDocument()

    const card = screen.getByRole('button', { name: /BAG-101/ })
    card.focus()
    await user.keyboard('{Enter}')

    const details = screen.getByLabelText('Детали обращения')
    expect(within(details).getByText('BAG-101')).toBeInTheDocument()
    expect(card).toHaveAttribute('aria-pressed', 'true')

    await user.keyboard('{Escape}')
    expect(within(details).queryByText('BAG-101')).not.toBeInTheDocument()
    expect(card).toHaveAttribute('aria-pressed', 'false')
  })

  it('Home/End переключают на первый и последний фильтр', async () => {
    const user = userEvent.setup()
    const service = createBaggageService({
      delays: { all: 0, new: 0, in_progress: 0 },
    })

    render(<ClaimsQueuePage service={service} />)
    expect(await screen.findByText('BAG-101')).toBeInTheDocument()

    screen.getByRole('tab', { name: 'Все' }).focus()
    await user.keyboard('{End}')
    expect(screen.getByRole('tab', { name: 'В работе' })).toHaveFocus()
    expect(screen.getByRole('tab', { name: 'В работе' })).toHaveAttribute(
      'aria-selected',
      'true',
    )

    await user.keyboard('{Home}')
    expect(screen.getByRole('tab', { name: 'Все' })).toHaveFocus()
  })

  it('после «Повторить запрос» фокус остаётся в панели списка', async () => {
    const user = userEvent.setup()
    const service = createBaggageService({
      delays: { all: 0, new: 0, in_progress: 0 },
      getScenario: (_filter, attempt) => (attempt === 1 ? 'error' : 'success'),
    })

    render(<ClaimsQueuePage service={service} />)

    await user.click(
      await screen.findByRole('button', { name: 'Повторить запрос' }),
    )

    expect(screen.getByRole('heading', { name: 'Список' })).toHaveFocus()
    expect(await screen.findByText('BAG-101')).toBeInTheDocument()
  })
})

describe('ClaimsQueuePage — выбор и детали', () => {
  it('повторное нажатие на карточку и кнопка «Закрыть» снимают выбор', async () => {
    const user = userEvent.setup()
    const service = createBaggageService({
      delays: { all: 0, new: 0, in_progress: 0 },
    })

    render(<ClaimsQueuePage service={service} />)
    const card = await screen.findByRole('button', { name: /BAG-102/ })
    const details = screen.getByLabelText('Детали обращения')

    await user.click(card)
    expect(within(details).getByText('BAG-102')).toBeInTheDocument()

    await user.click(card)
    expect(within(details).queryByText('BAG-102')).not.toBeInTheDocument()

    await user.click(card)
    await user.click(screen.getByRole('button', { name: 'Закрыть детали' }))
    expect(within(details).queryByText('BAG-102')).not.toBeInTheDocument()
  })

  it('во время загрузки детали не показывают запись прошлого ответа, а после ответа восстанавливают её', async () => {
    const user = userEvent.setup()
    const pending: Array<ReturnType<typeof createDeferred<Claim[]>>> = []
    const service: BaggageService = {
      fetchClaims: async () => {
        const deferred = createDeferred<Claim[]>()
        pending.push(deferred)
        return deferred.promise
      },
    }

    render(<ClaimsQueuePage service={service} />)
    await waitFor(() => expect(pending).toHaveLength(1))
    await act(async () => {
      pending[0].resolve(ALL_CLAIMS)
    })

    await user.click(await screen.findByRole('button', { name: /BAG-102/ }))
    const details = screen.getByLabelText('Детали обращения')
    expect(within(details).getByText('BAG-102')).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'В работе' }))
    await waitFor(() => expect(pending).toHaveLength(2))

    expect(screen.getByText('Загрузка…')).toBeInTheDocument()
    expect(within(details).queryByText('BAG-102')).not.toBeInTheDocument()

    await act(async () => {
      pending[1].resolve([ALL_CLAIMS[1], ALL_CLAIMS[2]])
    })

    expect(await within(details).findByText('BAG-102')).toBeInTheDocument()
  })
})
