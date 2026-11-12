import { mockAccounts, type MockAccount } from './data/users'

/**
 * Fake "server session" for the mock API. The signed-in account id is
 * kept in localStorage so a page refresh keeps you signed in, just like
 * the real session cookie would.
 */
const SESSION_KEY = 'healthup.mock.session'

export const mockSession = {
  current(): MockAccount | undefined {
    const id = Number(localStorage.getItem(SESSION_KEY))
    return mockAccounts.find((account) => account.user.id === id)
  },
  start(account: MockAccount) {
    localStorage.setItem(SESSION_KEY, String(account.user.id))
  },
  end() {
    localStorage.removeItem(SESSION_KEY)
  },
}
