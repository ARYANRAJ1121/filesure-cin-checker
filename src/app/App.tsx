import { ROC_CODES_REVIEWED } from '../domain';
import { CheckerPage } from '../features/checker/CheckerPage';
import { SCOPE_NOTE } from '../messages/labels';

export function App() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
          <span className="grid size-8 place-items-center rounded-lg bg-brand-600 text-white" aria-hidden="true">
            <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 10.5l3 3 7-7" />
            </svg>
          </span>
          <span className="text-base font-semibold tracking-tight text-slate-900">CIN Checker</span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        <div className="mb-6 max-w-3xl sm:mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-balance text-slate-900 sm:text-3xl">
            Check CINs and LLPINs in bulk
          </h1>
          <p className="mt-2 text-base text-pretty text-slate-600">
            Paste a list and see what each number means: company or LLP, listed or not, state, year and company type.
            If one is wrong, we show you exactly where.
          </p>
        </div>
        <CheckerPage />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl space-y-1 px-4 py-5 text-xs leading-relaxed text-slate-500 sm:px-6">
          <p>{SCOPE_NOTE} To confirm a company’s status, look it up in MCA records.</p>
          <p>
            State and company-type codes last reviewed {ROC_CODES_REVIEWED}. Codes we don’t recognise are flagged for checking,
            not rejected.
          </p>
        </div>
      </footer>
    </div>
  );
}
